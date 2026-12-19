import Link from "next/link";
import { notFound } from "next/navigation";
import { publicCataloguePage, publicStoreFilters, readCatalogue } from "@/lib/bion-catalogue.mjs";
import { readBionWalletSession } from "@/lib/bion-wallet-session";
import { canActivateStore } from "@/lib/bion-shop-tracking.mjs";
import { openTrackedOffer } from "./actions";
import StoreMark from "../StoreMark";
import styles from "../shop.module.css";
export default async function ShopOffer({params,searchParams}: {params:Promise<{id:string}>;searchParams:Promise<{page?:string|string[];q?:string;category?:string;sort?:string;cashback?:string}>}) {
 const {id}=await params;
 const input=await searchParams;
 const page=publicCataloguePage(input.page);
 const filters=publicStoreFilters(input);
 const query=new URLSearchParams({page:String(page),...(filters.search?{q:filters.search}:{}),...(filters.cat_id?{category:filters.cat_id}:{}),...(filters.sort?{sort:filters.sort}:{}),...(filters.cashbackOnly?{}:{cashback:"all"})});
 const back="/app/shopping?"+query;
 const returnTo="/app/shopping/"+encodeURIComponent(id)+"?"+query;
 if (!id || id.length>64) notFound();
 const result=await readCatalogue("shopping",page,{filters});
 const store=result.entries?.find((x:{id:string})=>x.id===id);
 if(result.state==="unavailable") return <main className={styles.shop}><div className={styles.wrap}><p>This offer couldn’t be loaded.</p><Link href={back}>← All stores</Link></div></main>;
 if(!store) notFound();
 const account=await readBionWalletSession();
 const tracking={enabled:process.env.BION_SHOP_TRACKING_ENABLED,key:process.env.BION_SHOP_BROKER_KEY,publicHosts:process.env.BION_SHOP_REDIRECT_HOSTS};
 const canTrack=canActivateStore(store,account,tracking);
 const walletPrompt=!account && process.env.BION_SHOP_WALLET_ENTRY_ENABLED==="true" && tracking.enabled==="true" &&
   Boolean(tracking.key && tracking.key.length>=32 && tracking.publicHosts?.trim()) && /^[1-9][0-9]{0,17}$/.test(store.id) && Boolean(store.cashback.trim());
 return <main className={styles.shop}><div className={styles.wrap}><Link href={back}>← All stores</Link><div className={styles.hero}><p className={styles.kicker}>STORE OFFER</p><StoreMark logo={store.logo} name={store.name}/><h1>{store.name}</h1><p>{store.cashback || "Cashback rate not listed."}</p></div>
 <section className={styles.detail}><h2>How cashback works</h2><p>Start with a tracked Bion trip and complete your purchase with the merchant. The store’s terms and exclusions apply. Cashback is not guaranteed until the merchant confirms it.</p>
 {canTrack?<form action={openTrackedOffer.bind(null,store.id,page,filters)}><button>Activate cashback and open store ↗</button></form>:walletPrompt?<p><Link href={"/app/account?"+new URLSearchParams({returnTo})}>Connect wallet to activate cashback →</Link></p>:<p role="status">Cashback activation isn’t available for this session. A store visit from this page won’t earn tracked cashback.</p>}</section></div></main>;
}
