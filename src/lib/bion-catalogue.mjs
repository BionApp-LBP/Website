const API_ORIGIN = "https://api.bionapp.com";
const PAGE_SIZE = 24;
export const MAX_CATALOGUE_PAGE = 20;

const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const textValue = (value, max) => typeof value === "string" ? value.trim().slice(0, max) : "";

export function publicStoreFilters(input = {}) {
 const one = (x) => typeof x === "string" ? x : "";
 const search = one(input.q ?? input.search).trim().slice(0,80);
 const cat = one(input.category ?? input.cat_id);
 const sort = one(input.sort);
 return { search, cat_id:/^[1-9]\d{0,11}$/.test(cat)?cat:"", sort:["popular","cashback","name","latest"].includes(sort)?sort:"", cashbackOnly:input.cashbackOnly === false || input.cashback === "all" ? false : true };
}
export function publicStoreLogo(value) {
 if (typeof value !== "string" || value.length>256) return "";
 try { const u=new URL(value,"https://api.bionapp.com");return u.origin==="https://api.bionapp.com" && !u.username && !u.password && !u.search && !u.hash && /^\/img\/[a-z0-9._/-]+\.(png|jpe?g|webp|gif)$/i.test(u.pathname) ? u.href : ""; } catch { return ""; }
}
export async function readStoreCategories(fetchImpl=fetch) {
 try {
  const r=await fetchImpl("https://api.bionapp.com/public/categories/store",{redirect:"error",signal:AbortSignal.timeout(6000),next:{revalidate:600}});
  if(!r.ok || !r.headers.get("content-type")?.includes("application/json"))return [];
  const j=await r.json();
  if(!Array.isArray(j.data)) return [];
  return j.data.slice(0,250).flatMap(x => /^[1-9]\d{0,11}$/.test(String(x?.id)) && typeof x.name==="string" && x.name.trim() ? [{id:String(x.id),name:x.name.trim().slice(0,70)}] : []);
 } catch { return []; }
}
export function publicCataloguePage(value) {
  if (typeof value !== "string" || !/^[1-9][0-9]?$/.test(value)) return 1;
  return Math.min(MAX_CATALOGUE_PAGE, Number(value));
}

export function normalizeCatalogue(payload, kind, page) {
  if (!object(payload) || payload.success === false || payload.status === false || payload.status === "error") return { state: "unavailable" };
  const envelope = payload.data;
  const candidates = [envelope, envelope?.data, envelope?.items, envelope?.records, envelope?.data?.data];
  const rows = candidates.find(Array.isArray);
  if (!rows || rows.length > PAGE_SIZE * 4) return { state: "unavailable" };
  const seen = new Set();
  const entries = rows.flatMap((entry) => {
    if (!object(entry)) return [];
    const id = textValue(typeof entry.id === "number" && Number.isSafeInteger(entry.id) ? String(entry.id) : entry.id, 64);
    const name = textValue(entry.name ?? entry.title, 96);
    if (!id || !name || seen.has(id)) return [];
    seen.add(id);
    const hasZeroRate = entry.cashback_amount != null && /^\d+(?:\.\d+)?$/.test(String(entry.cashback_amount)) && Number(entry.cashback_amount) === 0;
    const cashback = kind === "shopping" && !hasZeroRate && ![false, 0, "0"].includes(entry.cashback_enabled)
      ? textValue(entry.cashback_string, 120) : "";
    const logo = kind === "shopping" ? publicStoreLogo(entry.logo) : "";
    return [{ id, name, cashback, ...(logo ? { logo } : {}) }];
  });
  if (rows.length && !entries.length) return { state: "unavailable" };
  const lastPage = Number(envelope?.last_page ?? envelope?.pagination?.last_page ?? envelope?.meta?.last_page ?? envelope?.data?.last_page);
  const nextAvailable = Number.isInteger(lastPage) && lastPage > 0 ? page < lastPage : rows.length >= PAGE_SIZE;
  return { state: entries.length ? "ready" : "empty", entries, hasNext: page < MAX_CATALOGUE_PAGE && nextAvailable };
}

export async function readCatalogue(kind, page, { session = null, fetchImpl = fetch, filters = {} } = {}) {
  const giftCards = kind === "gift-cards";
  if (!giftCards && kind !== "shopping") return { state: "unavailable" };
  if (giftCards && !session) return { state: "sign-in" };
  if (giftCards && (session.apiOrigin !== API_ORIGIN || typeof session.token !== "string" || session.token.length > 8192 || !session.token.trim() || [...session.token].some((char) => char.charCodeAt(0) < 32))) return { state: "sign-in" };
  const safePage = publicCataloguePage(String(page));
  const url = new URL(giftCards ? "/public/giftcards" : "/public/storeList", API_ORIGIN);
  url.searchParams.set("page", String(safePage));
  if (giftCards) {
    url.searchParams.set("limit", String(PAGE_SIZE));
  } else {
    url.searchParams.set("perPage", String(PAGE_SIZE));
    const selected=publicStoreFilters(filters);
    if(selected.cashbackOnly) url.searchParams.set("is_cashback","1");
    for(const k of ["search","cat_id","sort"]) if(selected[k]) url.searchParams.set(k,selected[k]);
  }
  const headers = { Accept: "application/json" };
  if (giftCards) headers.Authorization = "Bearer " + session.token;
  try {
    const response = await fetchImpl(url, {
      headers, method: "GET", redirect: "error", signal: AbortSignal.timeout(6000),
      ...(giftCards ? { cache: "no-store" } : { next: { revalidate: 120 } }),
    });
    if (giftCards && [401, 403, 419].includes(response.status)) return { state: "sign-in" };
    if (!response.ok || !response.headers.get("content-type")?.toLowerCase().includes("application/json")) return { state: "unavailable" };
    const result = normalizeCatalogue(await response.json(), kind, safePage);
    return !giftCards && publicStoreFilters(filters).cashbackOnly && result.entries
      ? { ...result, entries: result.entries.filter((entry) => Boolean(entry.cashback)) }
      : result;
  } catch {
    return { state: "unavailable" };
  }
}
