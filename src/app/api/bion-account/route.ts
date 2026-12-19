import { cookies } from "next/headers";
import { toAccountSnapshot } from "../../../lib/bion-web-account-core";
import { callBionWalletBroker, getBionWalletConfig, WALLET_SESSION, walletCookie } from "../../../lib/bion-wallet-session";
import { walletToken } from "../../../lib/bion-wallet-proof";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const json = (data:unknown,status=200) => Response.json(data,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
const wrap = (data: unknown,user?: unknown) => ({success:1,error:0,data,user});
export async function GET(req: Request) {
  const cfg = getBionWalletConfig();
  if (!cfg) return json({ok:false},404);
  const origin = req.headers.get("origin");
  if ((origin && origin !== cfg.siteOrigin) || req.headers.get("sec-fetch-site") === "cross-site") return json({ok:false},403);
  const jar = await cookies();
  const token = jar.get(WALLET_SESSION)?.value;
  if (!walletToken(token)) return json({ok:false},401);
  const result = await callBionWalletBroker("account",{token});
  if (!result.data) {
    if ([401,403].includes(result.status)) {
      jar.set(WALLET_SESSION,"",{...walletCookie,maxAge:0});
      return json({ok:false},401);
    }
    return json({ok:false},502);
  }
  const referral = result.data.referrals as {total?:unknown;code?:unknown}|undefined;
  const account = toAccountSnapshot(wrap({points:result.data.points}),wrap(result.data.tasks),
    referral ? wrap({total:referral.total},{referral_code:referral.code}) : null);
  return json({ok:true,...account});
}
