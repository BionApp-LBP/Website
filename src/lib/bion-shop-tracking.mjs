const broker = "https://api.bionapp.com/internal/bion-wallet/broker";
export function canActivateStore(store,session,{enabled,key,publicHosts}){
 return enabled==="true" && typeof key==="string" && key.length>=32 && typeof publicHosts==="string" && publicHosts.trim()!=="" &&
 session?.apiOrigin==="https://api.bionapp.com" && typeof session.backendToken==="string" && session.backendToken.length>0 &&
 typeof store?.id==="string" && /^[1-9][0-9]{0,17}$/.test(store.id) && typeof store.cashback==="string" && store.cashback.trim()!=="";
}
export function allowedShoppingDestination(value,publicHosts) {
 if(typeof value!=="string"||value.length>2048||typeof publicHosts!=="string")return null;
 try{
  const u=new URL(value), hosts=publicHosts.split(",").map(x=>x.trim().toLowerCase()).filter(x=>/^[a-z0-9][a-z0-9.-]+\.[a-z]{2,}$/.test(x));
  return u.protocol==="https:" && !u.port && !u.username && !u.password && hosts.includes(u.hostname) ? u.href : null;
 }catch{return null;}
}
export async function activateStore(store,session,opts,fetchImpl=fetch){
 if(!canActivateStore(store,session,opts))return null;
 try{
  const r=await fetchImpl(broker,{method:"POST",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(7500),
   headers:{"Content-Type":"application/json","Accept":"application/json","X-Bion-Wallet-Gateway":opts.key},
   body:JSON.stringify({action:"activate_store",token:session.backendToken,store_id:store.id})});
  if(!r.ok || !r.headers.get("content-type")?.includes("application/json"))return null;
  const body=await r.json();
  if(body?.ok!==true)return null;
  return allowedShoppingDestination(body.destination,opts.publicHosts);
 }catch{return null;}
}
