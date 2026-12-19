import { cookies } from "next/headers";
import { canonicalHttpsOrigin } from "./bion-web-account-core";
import { walletToken } from "./bion-wallet-proof";
const apiOrigin = "https://api.bionapp.com";
const endpoint = apiOrigin + "/internal/bion-wallet/broker";
export const WALLET_SESSION = "__Host-bion-wallet-session";
export const WALLET_CHALLENGE = "__Host-bion-wallet-challenge";
export const walletCookie = { httpOnly:true, sameSite:"strict", secure:true, path:"/" } as const;
type BrokerAction = "begin" | "challenge" | "prove" | "poll" | "inspect" | "link" | "session" | "account" | "revoke" | "activate_store";
export function getBionWalletConfig() {
  const siteOrigin = canonicalHttpsOrigin(process.env.BION_WALLET_WEB_ORIGIN);
  const gateway = process.env.BION_WALLET_API_GATEWAY;
  const botPath = process.env.BION_WALLET_BOT_PATH;
  const chainIds = (process.env.BION_WALLET_CHAIN_IDS ?? "").split(",").filter(x => /^\d+$/.test(x)).map(Number).filter(x => Number.isSafeInteger(x) && x > 0 && x <= 2147483647);
  return process.env.BION_WALLET_WEB_ENABLED === "true" && siteOrigin && gateway && gateway.length >= 32 &&
    botPath && /^[a-zA-Z0-9_]{5,32}(?:\/[a-zA-Z0-9_]{1,64})?$/.test(botPath) && chainIds.length
    ? { apiOrigin, siteOrigin, gateway, botPath, chainIds }
    : null;
}
export async function callBionWalletBroker(action: BrokerAction, values: Record<string, unknown>) {
  const config = getBionWalletConfig();
  if (!config) return { status: 404, data: null };
  try {
    const result = await fetch(endpoint, {
      method:"POST", redirect:"error", cache:"no-store", signal:AbortSignal.timeout(8_000),
      headers: { Accept:"application/json", "Content-Type":"application/json", "X-Bion-Wallet-Gateway":config.gateway },
      body: JSON.stringify({ ...values, action }),
    });
    if (!result.ok) return { status:result.status, data:null };
    const data: unknown = await result.json();
    if (!data || typeof data !== "object" || Array.isArray(data)) return { status:502, data:null };
    return { status:result.status, data:data as Record<string, unknown> };
  } catch { return { status:502, data:null }; }
}
export async function readBionWalletSession(): Promise<{ accountId:string; trackingUserId:string; backendToken:string; apiOrigin:string } | null> {
  const config = getBionWalletConfig();
  if (!config) return null;
  const backendToken = (await cookies()).get(WALLET_SESSION)?.value;
  if (!walletToken(backendToken)) return null;
  const { data } = await callBionWalletBroker("session", { token:backendToken });
  const accountId = data?.accountId;
  return typeof accountId === "string" && /^[1-9]\d{0,19}$/.test(accountId)
    ? { accountId, trackingUserId:accountId, backendToken, apiOrigin:config.apiOrigin } : null;
}
