import { cookies } from "next/headers";
import { readBoundedBody } from "../../../lib/bion-web-account-core";
import { isAllowedChain, linkCode, readChallenge, siweChallenge, verifyWalletProof, walletAddress, walletToken } from "../../../lib/bion-wallet-proof";
import { callBionWalletBroker, getBionWalletConfig, WALLET_CHALLENGE, WALLET_SESSION, walletCookie } from "../../../lib/bion-wallet-session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const json = (data: unknown, status = 200) => Response.json(data, {status, headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
const failure = (status: number) => json({ok:false}, [400,401,403,404,409,429].includes(status) ? status : 502);

export async function POST(req: Request) {
  const config = getBionWalletConfig();
  if (!config) return failure(404);
  if (req.headers.get("origin") !== config.siteOrigin || req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return failure(403);
  let body: Record<string, unknown>;
  const input = await readBoundedBody(req);
  try { body = JSON.parse(input ?? ""); } catch { return failure(400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return failure(400);
  const jar = await cookies();
  const existingToken = jar.get(WALLET_SESSION)?.value;
  if (body.action === "logout") {
    const revoke = walletToken(existingToken) ? await callBionWalletBroker("revoke", {token:existingToken}) : null;
    if (revoke && !revoke.data) return failure(revoke.status);
    jar.set(WALLET_SESSION, "", {...walletCookie,maxAge:0});
    jar.set(WALLET_CHALLENGE, "", {...walletCookie,maxAge:0});
    return json({ok:true});
  }
  if (body.action === "challenge") {
    if (!walletAddress(body.address) || !isAllowedChain(body.chainId, config.chainIds)) return failure(400);
    const result = await callBionWalletBroker("begin", {address:body.address.toLowerCase(),chainId:body.chainId});
    if (!result.data || !walletToken(result.data.browser)) return failure(result.status);
    const challenge = readChallenge(result.data, config.chainIds);
    if (!challenge) return failure(502);
    const message = siweChallenge(challenge, config.siteOrigin).prepareMessage();
    jar.set(WALLET_CHALLENGE, result.data.browser, {...walletCookie,maxAge:8 * 60});
    return json({message});
  }
  const browser = jar.get(WALLET_CHALLENGE)?.value;
  if (!walletToken(browser)) return failure(401);
  if (body.action !== "verify" && body.action !== "poll") return failure(400);
  if (body.action === "verify") {
    const stored = await callBionWalletBroker("challenge", {browser});
    if (!stored.data) return failure(stored.status);
    const challenge = readChallenge(stored.data, config.chainIds);
    if (!challenge || !await verifyWalletProof(challenge,config.siteOrigin,body.signature)) return failure(401);
  }
  const result = await callBionWalletBroker(body.action === "verify" ? "prove" : "poll", {browser});
  if (!result.data) return failure(result.status);
  if (result.data.state === "signed_in" && walletToken(result.data.session)) {
    if (walletToken(existingToken) && existingToken !== result.data.session) await callBionWalletBroker("revoke", {token:existingToken});
    jar.set(WALLET_SESSION, result.data.session, {...walletCookie,maxAge:30 * 60});
    jar.set(WALLET_CHALLENGE, "", {...walletCookie,maxAge:0});
    return json({state:"signed_in"});
  }
  if (result.data.state === "link_required" && linkCode(result.data.link)) {
    return json({state:"link_required", url:"https://t.me/" + config.botPath + "?startapp=wallet_link_" + result.data.link});
  }
  if (result.data.state === "awaiting_link") return json({state:"awaiting_link"});
  return failure(502);
}
