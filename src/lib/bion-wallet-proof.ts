import { SiweMessage } from "siwe";
import { getAddress } from "ethers";
export const walletToken = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
export const linkCode = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{48}$/.test(value);
export const walletAddress = (value: unknown): value is string => typeof value === "string" && /^0x[a-fA-F0-9]{40}$/.test(value);
export function isAllowedChain(value: unknown, allowed: number[]): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 && allowed.includes(value);
}
export type WalletChallenge = { address: string; chainId: number; nonce: string; issuedAt: string; expiresAt: string };
export function readChallenge(row: Record<string, unknown>, allowed: number[]): WalletChallenge | null {
  if (!walletAddress(row.address) || !isAllowedChain(row.chainId, allowed) ||
      typeof row.nonce !== "string" || !/^[a-zA-Z0-9]{8,32}$/.test(row.nonce) ||
      typeof row.issuedAt !== "string" || typeof row.expiresAt !== "string") return null;
  const issued = Date.parse(row.issuedAt), expires = Date.parse(row.expiresAt);
  if (!Number.isFinite(issued) || !Number.isFinite(expires) || expires <= issued ||
      expires - issued > 8 * 60_000 || issued > Date.now() + 15_000 || expires <= Date.now()) return null;
  return { address: row.address, chainId: row.chainId, nonce: row.nonce, issuedAt: row.issuedAt, expiresAt: row.expiresAt };
}
export function siweChallenge(challenge: WalletChallenge, siteOrigin: string) {
  const origin = new URL(siteOrigin);
  return new SiweMessage({
    domain: origin.host, address: getAddress(challenge.address), scheme: "https",
    statement: "Sign in to Bion. This signature does not approve a transaction or move funds.",
    uri: origin.origin + "/app/account", version: "1", chainId: challenge.chainId,
    nonce: challenge.nonce, issuedAt: challenge.issuedAt, expirationTime: challenge.expiresAt,
  });
}
export async function verifyWalletProof(challenge: WalletChallenge, siteOrigin: string, signature: unknown) {
  if (typeof signature !== "string" || !/^0x[a-fA-F0-9]{130}$/.test(signature)) return false;
  try {
    const message = siweChallenge(challenge, siteOrigin);
    return (await message.verify({
      signature, nonce: challenge.nonce, domain: new URL(siteOrigin).host, scheme: "https",
    }, { suppressExceptions: true })).success === true;
  } catch { return false; }
}
export function safeWalletReturn(value: unknown): string | null {
  if (value === "/app/gift-cards") return value;
  if (typeof value !== "string" || value.length > 512 ||
      !/^\/app\/shopping\/[1-9][0-9]{0,11}(?:\?[^#]*)?$/.test(value)) return null;
  const url = new URL(value,"https://bionapp.com");
  const seen = new Set<string>();
  for (const [key,val] of url.searchParams) {
    if (seen.has(key)) return null;
    seen.add(key);
    if (key === "page" && /^(?:[1-9]|1[0-9]|20)$/.test(val)) continue;
    if (key === "category" && /^[1-9][0-9]{0,11}$/.test(val)) continue;
    if (key === "sort" && ["popular","cashback","name","latest"].includes(val)) continue;
    if (key === "cashback" && val === "all") continue;
    if (key === "q" && val.trim() && val.length <= 80 && !/[\x00-\x1f\x7f]/.test(val)) continue;
    return null;
  }
  return url.pathname + url.search;
}
