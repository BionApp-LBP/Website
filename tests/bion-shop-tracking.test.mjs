import test from "node:test";
import assert from "node:assert/strict";
import {activateStore,allowedShoppingDestination} from "../src/lib/bion-shop-tracking.mjs";
import {publicStoreFilters,publicStoreLogo,readCatalogue} from "../src/lib/bion-catalogue.mjs";
const store={id:"123",cashback:"Up to 4%"}, session={apiOrigin:"https://api.bionapp.com",backendToken:"opaque-fixture-token"};
const opts={enabled:"true",key:"fixture-gateway-header-never-live-key",publicHosts:"merchant.example"};
test("broker receives only existing session token and server-approved store ID",async()=>{
 let calls=0;
 const fake=async (url,req)=>{calls++; assert.equal(url,"https://api.bionapp.com/internal/bion-wallet/broker");assert.equal(req.method,"POST");assert.equal(req.headers["X-Bion-Wallet-Gateway"],opts.key);assert.deepEqual(JSON.parse(req.body),{action:"activate_store",token:session.backendToken,store_id:"123"});return Response.json({ok:true,destination:"https://merchant.example/path"});};
 assert.equal(await activateStore(store,session,opts,fake),"https://merchant.example/path");
 assert.equal(await activateStore(store,null,opts,fake),null);
 assert.equal(await activateStore(store,session,{...opts,enabled:"false"},fake),null);
 assert.equal(await activateStore({...store,id:"../123"},session,opts,fake),null);
 assert.equal(calls,1);
});
test("merchant destination rejects unknown hosts, userinfo, port, and http",()=>{
 for(const value of ["https://merchant.example.evil.test","https://merchant.example@evil.test","http://merchant.example","https://merchant.example:9443","javascript:alert(1)"]) assert.equal(allowedShoppingDestination(value,"merchant.example"),null);
});
test("public catalogue filters use the actual Bion server search contracts",async()=>{
 const filters=publicStoreFilters({q:"Lenovo",category:"93",sort:"name",cashback:"all"});
 await readCatalogue("shopping",2,{filters,fetchImpl:async url=>{assert.equal(url.searchParams.get("search"),"Lenovo");assert.equal(url.searchParams.get("cat_id"),"93");assert.equal(url.searchParams.get("sort"),"name");assert.equal(url.searchParams.get("is_cashback"),null);return Response.json({data:{data:[]}});}});
 assert.equal(publicStoreLogo("https://api.bionapp.com/img/lenovo.png"),"https://api.bionapp.com/img/lenovo.png");
 assert.equal(publicStoreLogo("https://evil.example/img/lenovo.png"),"");
});
