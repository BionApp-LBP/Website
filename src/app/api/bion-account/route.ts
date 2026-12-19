import { cookies } from "next/headers";
import { parseCredentials, readBoundedBody, readToken, toAccountSnapshot, validSessionToken } from "../../../lib/bion-web-account-core";
import { ACCOUNT_COOKIE, accountCookieOptions, readAccountConfig } from "../../../lib/bion-web-session";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const privateHeaders = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const json = (value: unknown, status = 200) => Response.json(value, { status, headers: privateHeaders });
const fail = (status: number) => json({ ok: false }, status);
const requestOptions: RequestInit = { redirect: "error", cache: "no-store" };
const withTimeout = () => AbortSignal.timeout(7500);
type CookieJar = Awaited<ReturnType<typeof cookies>>;
const clear = (jar: CookieJar) => jar.set(ACCOUNT_COOKIE, "", { ...accountCookieOptions, maxAge: 0 });
const protectedPaths = ["/user/points", "/user/task/list?is_web=1", "/user/referral/list?perPage=1"] as const;
const headersFor = (token: string) => ({ "Authorization": "Bearer " + token, "Accept": "application/json" });

export async function GET(req: Request) {
  const cfg = readAccountConfig();
  if (!cfg) return fail(404);
  const origin = req.headers.get("origin");
  if ((origin && origin !== cfg.siteOrigin) || req.headers.get("sec-fetch-site") === "cross-site") return fail(403);
  const jar = await cookies(), token = validSessionToken(jar.get(ACCOUNT_COOKIE)?.value);
  if (!token) return fail(401);
  try {
    const upstream = await Promise.all(protectedPaths.map(path => fetch(cfg.apiOrigin + path, {
      ...requestOptions, headers: headersFor(token), signal: withTimeout(),
    })));
    if (upstream.some(response => [401, 403, 419].includes(response.status))) {
      clear(jar);
      return fail(401);
    }
    if (upstream.every(response => !response.ok)) return fail(502);
    const values = await Promise.all(upstream.map(response => response.ok ? response.json().catch(() => null) : null));
    const snapshot = toAccountSnapshot(values[0], values[1], values[2]);
    if (snapshot.balance === null && snapshot.opportunities === null && snapshot.referrals === null) return fail(502);
    return json({ ok: true, ...snapshot });
  } catch { return fail(502); }
}

export async function POST(req: Request) {
  const cfg = readAccountConfig();
  if (!cfg) return fail(404);
  if (req.headers.get("origin") !== cfg.siteOrigin ||
      req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return fail(403);
  const input = await readBoundedBody(req);
  if (!input) return fail(400);
  let body;
  try { body = JSON.parse(input); } catch { return fail(400); }
  if (typeof body !== "object" || body === null || Array.isArray(body)) return fail(400);
  const jar = await cookies(), token = validSessionToken(jar.get(ACCOUNT_COOKIE)?.value);
  if (body.action === "logout") {
    clear(jar);
    if (!token) return json({ ok: true });
    try {
      const response = await fetch(cfg.apiOrigin + "/user/logout", { ...requestOptions, method: "POST", headers: headersFor(token), signal: withTimeout() });
      return [200, 204, 401].includes(response.status) ? json({ ok: true }) : fail(502);
    } catch { return fail(502); }
  }
  if (body.action !== "login") return fail(400);
  if (token) return fail(409);
  const inputCredentials = parseCredentials(body);
  if (!inputCredentials) return fail(400);
  try {
    // Dedicated endpoint calls Laravel AuthController login and applies throttle:10,1.
    const response = await fetch(cfg.apiOrigin + "/auth/evm-login", {
      ...requestOptions, method: "POST", signal: withTimeout(),
      headers: { "Content-Type": "application/json", "Accept": "application/json", "X-Bion-Gateway": cfg.gatewayKey },
      body: JSON.stringify(inputCredentials),
    });
    if (response.status === 429) return fail(429);
    if ([401, 422].includes(response.status)) return fail(401);
    if (!response.ok) return fail(502);
    const freshToken = readToken(await response.json());
    if (!freshToken) return fail(401);
    jar.set(ACCOUNT_COOKIE, freshToken, accountCookieOptions);
    return json({ ok: true });
  } catch { return fail(502); }
}
