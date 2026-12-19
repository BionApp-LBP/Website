import type { Metadata } from "next";
import Link from "next/link";
import { publicCataloguePage, publicStoreFilters, readCatalogue, readStoreCategories } from "@/lib/bion-catalogue.mjs";
import StoreMark from "./StoreMark";
import styles from "./shop.module.css";
export const metadata: Metadata = { title: "Shopping with cashback | Bion" };
type Params = { page?: string | string[]; q?: string | string[];category?: string; sort?:string; cashback?:string };
export default async function ShoppingPage({ searchParams }: { searchParams: Promise<Params> }) {
 const input = await searchParams;
 const page = publicCataloguePage(input.page);
 const filters = publicStoreFilters(input);
 const [result,categories]=await Promise.all([readCatalogue("shopping",page,{filters}),readStoreCategories()]);
 const shops = result.entries ?? [];
 const params=(n:number)=>new URLSearchParams({page:String(n),...(filters.search?{q:filters.search}:{}),...(filters.cat_id?{category:filters.cat_id}:{}),...(filters.sort?{sort:filters.sort}:{}),...(filters.cashbackOnly?{}:{cashback:"all"})});
 const pageHref=(n:number)=>"/app/shopping?"+params(n);
 return <main className={styles.shop}><div className={styles.wrap}>
  <Link href="/app">← Bion app</Link>
  <div className={styles.hero}><p className={styles.kicker}>BION SHOP</p><h1>Shop &amp; earn cashback.</h1><p>Explore stores, compare offers and open a store to see its current rate.</p></div>
  <form className={styles.search} action="/app/shopping" method="get"><div><label>Search stores<input name="q" defaultValue={filters.search} maxLength={80} placeholder="Search by store name"/></label><label>Category<select name="category" defaultValue={filters.cat_id}><option value="">All categories</option>{categories.map((x:{id:string;name:string})=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><label>Sort<select name="sort" defaultValue={filters.sort}><option value="">Default</option><option value="popular">Popular</option><option value="cashback">Cashback</option><option value="name">Name</option><option value="latest">Latest</option></select></label><label>Offers<select name="cashback" defaultValue={filters.cashbackOnly?"cashback":"all"}><option value="cashback">Cashback only</option><option value="all">All stores</option></select></label><button>Search</button><Link href="/app/shopping">Clear</Link></div></form>
  <h2>Cashback stores</h2>
  {result.state === "unavailable" ? <p role="status">Stores couldn’t be loaded. <Link href={pageHref(page)}>Try again</Link>.</p> : shops.length === 0 ? <p role="status">No stores match these filters.</p> :
   <ul className={styles.grid}>{shops.map((item: {id:string;name:string;cashback:string;logo?:string}) => <li key={item.id}><Link className={styles.card} href={"/app/shopping/"+encodeURIComponent(item.id)+"?"+params(page)}><StoreMark key={item.logo || item.id} logo={item.logo} name={item.name}/><h3>{item.name}</h3><p>{item.cashback || "Rate not listed"}</p><span className={styles.more}>View offer →</span></Link></li>)}</ul>}
  {(page>1 || result.hasNext) && <nav className={styles.pager} aria-label="Store pages">{page>1 && <Link href={pageHref(page-1)}>← Previous</Link>}<span>Page {page}</span>{result.hasNext && <Link href={pageHref(page+1)}>Next →</Link>}</nav>}
 </div></main>;
}
