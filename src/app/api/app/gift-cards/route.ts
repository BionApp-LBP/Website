import { readBoundedBody } from "@/lib/bion-web-account-core";
import { readBionWalletSession } from "@/lib/bion-wallet-session";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };
const response = (status: number) => new Response(null, { status, headers });
const orderId = (v: unknown) => typeof v === "string" && /^[A-Za-z0-9_-]{1,100}$/.test(v);
const text = (v: unknown, max: number) => typeof v === "string" && v.length > 0 && v.length <= max;

function giftOperation(raw: Record<string, unknown>): Record<string, unknown> | null {
  switch (raw.action) {
    case "catalogue":
      if (typeof raw.country !== "string" || !/^[A-Z]{2}$/.test(raw.country) ||
          !Number.isInteger(raw.page) || Number(raw.page) < 1 || Number(raw.page) > 1000 ||
          (raw.search !== undefined && (typeof raw.search !== "string" || raw.search.length > 80))) return null;
      return { action: raw.action, country: raw.country, page: raw.page, search: raw.search };
    case "options": return { action: raw.action, product: "gift" };
    case "history": return { action: raw.action };
    case "status":
      if (raw.id === undefined) return { action: raw.action };
      // fall through
    case "receipt": case "verify": case "cancel":
      return orderId(raw.id) ? { action: raw.action, id: raw.id } : null;
    case "create":
      if (raw.product !== "gift" || raw.qty !== 1 || raw.is_gift !== false ||
          !text(raw.product_code, 100) || !text(raw.gift_card_email, 254) ||
          typeof raw.amount !== "string" || !/^\d{1,9}(\.\d{1,2})?$/.test(raw.amount) || Number(raw.amount) <= 0 ||
          !(typeof raw.chain === "number" && Number.isSafeInteger(raw.chain) && raw.chain > 0) ||
          !["USDC", "USDT"].includes(String(raw.token)) ||
          typeof raw.attempt !== "string" || !/^[\da-f-]{36}$/i.test(raw.attempt)) return null;
      return { action: raw.action, product: "gift", qty: 1, is_gift: false, product_code: raw.product_code,
        gift_card_email: raw.gift_card_email, amount: raw.amount, chain: raw.chain, token: raw.token, attempt: raw.attempt };
    default: return null;
  }
}

export async function POST(request: Request) {
  const origin = process.env.BION_WALLET_GIFT_APP_ORIGIN;
  const broker = process.env.BION_WALLET_GIFT_BROKER_URL;
  const key = process.env.BION_WALLET_GIFT_BROKER_KEY;
  if (!origin || !broker || !key || key.length < 32) return response(503);
  if (request.headers.get("origin") !== origin || !request.headers.get("content-type")?.startsWith("application/json")) return response(403);
  let url: URL;
  try { url = new URL(broker); } catch { return response(503); }
  if (url.protocol !== "https:" || url.username || url.password) return response(503);
  let body: Record<string, unknown>;
  try {
    const input = await readBoundedBody(request, 8192);
    if (input === null) return response(413);
    body = JSON.parse(input);
  } catch { return response(400); }
  const operation = body && giftOperation(body);
  if (!operation) return response(400);
  const session = await readBionWalletSession();
  if (!session) return response(401);
  try {
    const upstream = await fetch(url, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${session.backendToken}`, "X-Bion-Gift-Gateway": key },
      body: JSON.stringify(operation),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(12000),
    });
    if (!upstream.ok) return response(upstream.status >= 500 ? 503 : upstream.status);
    if (!upstream.headers.get("content-type")?.startsWith("application/json")) return response(502);
    return Response.json(await upstream.json(), { headers });
  } catch { return response(503); }
}

export async function GET(request: Request) {
  const broker = process.env.BION_WALLET_GIFT_BROKER_URL;
  const key = process.env.BION_WALLET_GIFT_BROKER_KEY;
  if (!broker || !key || key.length < 32) return response(503);
  try {
    const url = new URL(broker);
    if (url.protocol !== "https:" || url.username || url.password) return response(503);
    const query = new URL(request.url).searchParams;
    const operation = giftOperation({ action: "catalogue", country: query.get("country"),
      search: query.get("search") ?? "", page: Number(query.get("page") ?? 1) });
    if (!operation) return response(400);
    url.search = new URLSearchParams({ country:String(operation.country), search:String(operation.search), page:String(operation.page) }).toString();
    const upstream = await fetch(url, { headers:{Accept:"application/json","X-Bion-Gift-Gateway":key}, redirect:"error", cache:"no-store", signal:AbortSignal.timeout(12000) });
    if (!upstream.ok) return response(upstream.status >= 500 ? 503 : upstream.status);
    const data = await upstream.json();
    if (!Array.isArray(data.brands)) return response(502);
    return Response.json({ brands: data.brands.map((b: any) => ({
      name: b.name, code: b.code, image: b.image, currency: b.currency, fixed: b.fixed, limits: b.limits,
    })), hasMore: data.hasMore === true }, { headers });
  } catch { return response(503); }
}
