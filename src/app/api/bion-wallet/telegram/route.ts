import { parse, validate } from "@tma.js/init-data-node";
import { timingSafeEqual } from "node:crypto";
import { readBoundedBody } from "../../../../lib/bion-web-account-core";
import { callBionWalletBroker, getBionWalletConfig } from "../../../../lib/bion-wallet-session";
import { linkCode, walletAddress } from "../../../../lib/bion-wallet-proof";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const json = (data:unknown,status=200) => Response.json(data,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
const fail = (status:number) => json({ok:false},status);
const safeEqual = (expected:string, given:string) => {
  const a = Buffer.from(expected), b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a,b);
};
export async function POST(req: Request) {
  const gateway = process.env.BION_WALLET_MINI_GATEWAY, bot = process.env.BION_WALLET_TELEGRAM_BOT_TOKEN;
  if (!getBionWalletConfig() || !gateway || gateway.length < 32 || !bot) return fail(404);
  if (!safeEqual(gateway,req.headers.get("x-bion-mini-gateway") ?? "") ||
      req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return fail(403);
  const miniToken = req.headers.get("authorization")?.match(/^Bearer (\d{1,30}\|[a-zA-Z0-9]{30,160})$/)?.[1];
  if (!miniToken) return fail(401);
  let input: Record<string, unknown>;
  try { input = JSON.parse(await readBoundedBody(req,12_000) ?? ""); } catch { return fail(400); }
  if (!input || typeof input !== "object" || (input.action !== "inspect" && input.action !== "link") || typeof input.initData !== "string") return fail(400);
  let telegramId:string, link:string;
  try {
    validate(input.initData,bot,{expiresIn:480});
    const verified = parse(input.initData);
    if (!verified.user || !Number.isSafeInteger(verified.user.id) || verified.user.id <= 0 || verified.auth_date.getTime() > Date.now() + 15_000) return fail(401);
    telegramId = String(verified.user.id);
    link = verified.start_param?.match(/^wallet_link_([a-f0-9]{48})$/)?.[1] ?? "";
    if (!linkCode(link)) return fail(400);
  } catch { return fail(401); }
  const result = await callBionWalletBroker(input.action,{link,telegramId,miniToken});
  if (!result.data) return fail([400,401,403,404,409,429].includes(result.status) ? result.status : 502);
  if (input.action === "inspect" && walletAddress(result.data.address)) return json({address:result.data.address});
  if (input.action === "link" && result.data.state === "linked") return json({state:"linked"});
  return fail(502);
}
