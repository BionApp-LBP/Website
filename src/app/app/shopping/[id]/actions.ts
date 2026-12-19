"use server";
import { redirect } from "next/navigation";
import { readCatalogue } from "@/lib/bion-catalogue.mjs";
import { readBionWalletSession } from "@/lib/bion-wallet-session";
import { activateStore } from "@/lib/bion-shop-tracking.mjs";
export async function openTrackedOffer(id:string,page:number,filters:Record<string,unknown>) {
 const session=await readBionWalletSession();
 if(!session || process.env.BION_SHOP_TRACKING_ENABLED!=="true" || typeof id!=="string" || id.length>64 || !Number.isInteger(page) || page<1 || page>20) redirect("/app/shopping");
 const result=await readCatalogue("shopping",page,{filters});
 const store=result.entries?.find((x:{id:string})=>x.id===id);
 const target=await activateStore(store,session,{enabled:process.env.BION_SHOP_TRACKING_ENABLED,key:process.env.BION_SHOP_BROKER_KEY,publicHosts:process.env.BION_SHOP_REDIRECT_HOSTS});
 if(!target) redirect("/app/shopping");
 redirect(target);
}
