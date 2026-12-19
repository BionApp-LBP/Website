import { cookies } from "next/headers";
import { API_ORIGIN, canonicalHttpsOrigin, validSessionToken } from "./bion-web-account-core";
export const ACCOUNT_COOKIE = "__Host-bion-web-account";
export const accountCookieOptions = { httpOnly: true, secure: true, sameSite: "strict", path: "/", maxAge: 1800 } as const;
export function readAccountConfig() {
  const siteOrigin = canonicalHttpsOrigin(process.env.BION_WEB_ACCOUNT_ORIGIN);
  const gatewayKey = process.env.BION_WEB_ACCOUNT_GATEWAY;
  return process.env.BION_WEB_ACCOUNT_ENABLED === "true" && siteOrigin && gatewayKey && gatewayKey.length >= 32
    ? { siteOrigin, apiOrigin: API_ORIGIN, gatewayKey }
    : null;
}
export async function readBionWebSession(): Promise<{token: string; apiOrigin: string} | null> {
  const config = readAccountConfig();
  if (!config) return null;
  const token = validSessionToken((await cookies()).get(ACCOUNT_COOKIE)?.value);
  return token ? { token, apiOrigin: config.apiOrigin } : null;
}
