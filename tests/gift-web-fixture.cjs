const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require(process.env.BION_TYPESCRIPT || "typescript");
let session = null, upstream = [], ownedOrder = null;
const source = fs.readFileSync(require("node:path").join(__dirname,"../src/app/api/app/gift-cards/route.ts"),"utf8");
const code = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}, reportDiagnostics:true});
assert.equal(code.diagnostics.length, 0);
const ctx = { exports: {}, Request, Response, AbortSignal, URL, URLSearchParams, process:{env:{
  BION_WALLET_GIFT_BROKER_KEY:"gift-fixture-01234567890123456789012", BION_WALLET_GIFT_BROKER_URL:"https://gift-broker.example/checkout", BION_WALLET_GIFT_APP_ORIGIN:"https://bion.example"
}},require:(name)=> {
  if (name === "@/lib/bion-web-account-core") return require("../src/lib/bion-web-account-core.ts");
  assert.equal(name,"@/lib/bion-wallet-session");
  return {readBionWalletSession:async()=>session};
},fetch:async(url,opts)=>{
  assert.equal(url.origin + url.pathname,"https://gift-broker.example/checkout");
  assert.equal(opts.redirect,"error");
  if (!opts.method) {
    assert.equal(opts.headers.Authorization, undefined);
    assert.equal(url.searchParams.get("country"),"PH");
    return Response.json({brands:[{code:"FIXTURE1",name:"Fixture card",image:"/fixture.png",fixed:[12],currency:"USD",secret:"not public"}],hasMore:false});
  }
  assert.equal(opts.headers.Authorization,"Bearer opaque-wallet-session");
  const op = JSON.parse(opts.body); upstream.push(op);
  if (op.action==="catalogue") return Response.json({brands:[{code:"FIXTURE1",name:"Fixture card"}]});
  if (op.action==="options") return Response.json({methods:[{chain:8453,token:"USDC"}]});
  if (op.action==="create") {ownedOrder={id:"gift-1",payment:"pending",fulfilment:"queued"}; return Response.json({order:ownedOrder});}
  if (op.action==="status") return Response.json({order:ownedOrder});
  if (op.action==="verify") {ownedOrder={...ownedOrder,payment:"confirmed",fulfilment:"completed"};return Response.json({order:ownedOrder});}
  if (op.action==="history") return Response.json({data:[{order_id:"gift-1",status:"completed"}]});
  if (op.action==="receipt") return op.id==="gift-1"?Response.json({data:{order:{order_id:op.id,cards:[{activation_code:"TEST-ONLY"}]}}}):new Response(null,{status:404});
  throw Error("Unexpected operation");
}};
vm.runInNewContext(code.outputText,ctx);
const post=(body,origin="https://bion.example")=>ctx.exports.POST(new Request("https://bion.example/api/app/gift-cards",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify(body)}));
(async()=>{
  const publicCatalogue = await ctx.exports.GET(new Request("https://bion.example/api/app/gift-cards?country=PH&page=1"));
  const brand = (await publicCatalogue.json()).brands[0];
  assert.equal(brand.name,"Fixture card");
  assert.equal(brand.fixed[0],12);
  assert.equal(Object.hasOwn(brand,"secret"),false);
  assert.equal((await ctx.exports.GET(new Request("https://bion.example/api/app/gift-cards?country=bad"))).status,400);
  assert.equal((await post({action:"status"})).status,401);
  assert.equal(upstream.length,0);
  session={accountId:"user-1",backendToken:"opaque-wallet-session",apiOrigin:"https://account-broker.example"};
  assert.equal((await post({action:"status"},"https://other.example")).status,403);
  assert.equal((await post({action:"merchant",qr:"fixture"})).status,400);
  assert.equal((await post({action:"create",product:"scan"})).status,400);
  assert.equal((await post({action:"catalogue",country:"PH",page:1})).status,200);
  assert.equal((await (await post({action:"options"})).json()).methods[0].chain,8453);
  assert.equal((await (await post({action:"create",product:"gift",qty:1,is_gift:false,product_code:"FIXTURE1",gift_card_email:"fixture@example.com",amount:"12.00",chain:8453,token:"USDC",attempt:"87455b9f-134b-4549-8afd-4701e7c55902",user:"untrusted"})).json()).order.payment,"pending");
  assert.equal(Object.hasOwn(upstream.at(-1),"user"), false);
  assert.equal((await (await post({action:"verify",id:"gift-1"})).json()).order.fulfilment,"completed");
  assert.equal((await (await post({action:"history"})).json()).data[0].order_id,"gift-1");
  const receipt=await post({action:"receipt",id:"gift-1"});
  assert.equal(receipt.headers.get("cache-control"),"private, no-store");
  assert.equal((await receipt.json()).data.order.cards[0].activation_code,"TEST-ONLY");
  assert.equal((await post({action:"receipt",id:"other-user"})).status,404);
  console.log("Gift API fixtures passed: guest and cross-origin denied; scan blocked; browse, quote options, create, verify, history, receipt, ownership.");
})().catch(e=>{console.error(e);process.exit(1);});
