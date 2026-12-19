"use client";
import { useRef, useState } from "react";
import Script from "next/script";
import styles from "../catalogue.module.css";
const buyerReturn = "/app/account?returnTo=%2Fapp%2Fgift-cards";
const pendingGiftKey = "bion:pending-gift-intent";
function pendingGift() {
  try {
    const raw = sessionStorage.getItem(pendingGiftKey);
    if (!raw) return null;
    sessionStorage.removeItem(pendingGiftKey);
    const value = JSON.parse(raw);
    if (typeof value.code !== "string" || !value.code || value.code.length > 100 ||
      typeof value.amount !== "string" || !/^\d{1,9}(\.\d{1,2})?$/.test(value.amount) ||
      Number(value.amount) <= 0 || Date.now() > value.expires) return null;
    return { code: value.code, amount: value.amount };
  } catch { return null; }
}
export default function GiftCards({ markets }: {markets: {code: string; name: string}[]}) {
  const host = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");
  const [gift, setGift] = useState<{ code: string; amount: string } | null>(null);
  const [signed, setSigned] = useState<boolean | null>(null);
  const [brands, setBrands] = useState<any[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(1);
  const browse = useRef<HTMLFormElement>(null);
  const [history, setHistory] = useState<any[] | null>(null);
  const [receipt, setReceipt] = useState<any>(null);
  const [hasMore, setHasMore] = useState(false);
  const [filters, setFilters] = useState({ country: "", search: "" });
  const [active, setActive] = useState(false);
  const dispose = useRef<() => void>(() => {});
  async function request(body: object) {
    const r = await fetch("/api/app/gift-cards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!r.ok) {
      if (r.status === 401) {
        setSigned(false);
        setBrands(null);
        host.current?.replaceChildren();
      }
      setError(
        r.status === 401
          ? "Sign in to Bion to continue."
          : r.status === 503 ? "Web gift cards are temporarily unavailable." : "Payment unavailable. Check your order before retrying.",
      );
      throw Error();
    }
    setError("");
    return r.json();
  }
  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } catch {
      setError((current) => current || "Could not complete that request. Check your details and try again.");
    } finally {
      setBusy(false);
    }
  }
  async function init() {
    await run(async () => {
      const status = await fetch("/api/app/gift-cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "status" }),
      });
      if (status.status === 401) {
        setSigned(false);
        setError("");
        await catalogue(1, false);
        return;
      }
      if (!status.ok) { await catalogue(1, false); return; }
      const { order } = await status.json();
      setActive(
        !!order && !["completed", "cancelled"].includes(order.fulfilment),
      );
      setSigned(true);
      if (order && !["completed", "cancelled"].includes(order.fulfilment)) {
        void run(() => mount({ id: order.id }));
      } else {
        const intent = pendingGift();
        if (intent) setGift(intent);
        else await catalogue(1, true);
      }
    });
  }
  async function catalogue(n: number, authenticated = signed === true) {
    await run(async () => {
      const fields = browse.current ? new FormData(browse.current) : null;
      const country = String(fields?.get("country") ?? filters.country).toUpperCase();
      const search = String(fields?.get("search") ?? filters.search);
      if (!country) return;
      if (!markets.some((market) => market.code === country)) { setError("Choose a redemption country from the list."); return; }
      setFilters({ country, search });
      const query = new URLSearchParams({ country, search, page: String(n) });
      const publicList = await fetch("/api/app/gift-cards?" + query, { cache: "no-store" });
      const publicData = publicList.ok ? await publicList.json() : null;
      const live = authenticated ? await request({ action: "catalogue", page:n, country, search }) : null;
      if (!live && !publicData) { setError("Gift cards aren’t loading right now. Please try again."); return; }
      const publicBrands = publicData?.brands ?? [];
      const logos = new Map(publicBrands.map((brand: any) => [brand.code, brand.image]));
      const rows = live?.brands ?? publicBrands;
      setBrands(rows.map((brand: any) => ({ ...brand, image: logos.get(brand.code) || brand.image })));
      setHasMore(live ? rows.length === 24 : publicData?.hasMore === true);
      setError("");
      setPage(n);
    });
  }
  function brandImage(value: unknown) {
    if (typeof value !== "string") return null;
    try {
      const url = new URL(value, "https://api.bionapp.com");
      return url.protocol === "https:" && ["api.bionapp.com","shop.bionapp.com","bionapp.com","webapp.bionapp.com"].includes(url.hostname) ? url.href : null;
    } catch { return null; }
  }
  function safeRedemptionUrl(value: unknown) {
    if (typeof value !== "string") return null;
    try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password ? url.href : null; }
    catch { return null; }
  }
  function start(email: string) {
    if (!gift) return;
    const product = { product: "gift", product_code: gift.code, amount: gift.amount, qty: 1,
      gift_card_email: email, is_gift: false, attempt: crypto.randomUUID() };
    setGift(null);
    setActive(true);
    void run(() => mount(product));
  }
  async function mount(product: any) {
    dispose.current();
    dispose.current = await (window as any).bionPayments(
      host.current,
      request,
      product,
    );
    host.current?.scrollIntoView({ block: "start" });
  }
  return (
    <main className={styles.catalogue}>
      <div className={styles.shell} style={{ maxWidth: 1100 }}>
        <a href="/app" className={styles.back}>← Bion app</a>
        <header>
          <p className={styles.label}>Digital gift cards</p>
          <h1>Gift cards</h1>
          <p className={styles.intro}>Choose a brand, pay by stablecoin and find your receipt here.</p>
        </header>
      <style>{`
        .pay-box{border:2px solid #24153d;padding:16px;border-radius:18px;background:#fff7e6;margin:16px 0;box-shadow:3px 4px #24153d}
        .pay-box input,.pay-box select,.pay-box button{font:inherit;border-radius:12px;padding:10px;border:2px solid #24153d;width:100%;background:white;margin:5px 0 12px}
        .pay-box button{background:#75ccff;font-weight:750;cursor:pointer}
        .pay-box button:disabled{opacity:.55}
        .gift-filter{background:#a7f3ca;display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:12px;align-items:end}
        .gift-filter label{font-weight:800}.gift-filter input{min-height:44px}.gift-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px}
        .gift-grid .pay-box{margin:0}.gift-card-art{display:grid;place-items:center;height:120px;background:#75ccff;border:2px solid #24153d;border-radius:14px;margin-bottom:12px;font-size:30px;font-weight:900;overflow:hidden}
        .gift-card-art img{width:100%;height:100%;object-fit:contain;background:#fff7e6}
        .gift-grid article:nth-child(3n+2) .gift-card-art{background:#ff7357}.gift-grid article:nth-child(3n) .gift-card-art{background:#a7f3ca}
      `}</style>
      {signed && (
        <div className="pay-box">
          <a className={styles.button} href="/app/gift-cards">Browse gift cards</a>{" "}
          <button disabled={busy} onClick={() => run(async () => {
            setReceipt(null);
            const data = await request({ action: "history" });
            const rows = Array.isArray(data.orders) ? data.orders : data.data;
            if (!Array.isArray(rows)) throw Error("Invalid order response");
            setHistory(rows);
          })}>My orders</button>
          {history?.length === 0 && <p>No gift-card orders yet.</p>}
          {history?.map((order) => (
            <div key={order.order_id}>
              <strong>Order {order.order_id}</strong> · {order.status}
              <button disabled={busy} onClick={() => run(async () => {
                const data = await request({ action: "receipt", id: order.order_id });
                setReceipt(data.order ?? data.data?.order ?? null);
              })}>View receipt</button>
            </div>
          ))}
          {receipt && <section aria-label="Gift card receipt">
            <h2>Receipt · {receipt.order_id}</h2>
            <p>Status: {receipt.status}</p>
            <p>{receipt.qty} × {receipt.card_value} · Billed {receipt.billed_amount} {receipt.billing_currency}</p>
            {Array.isArray(receipt.cards) && receipt.cards.map((card: any, index: number) => (
              <p key={index}>{card.activation_code && <>Card code: <code>{card.activation_code}</code></>}{card.pin && <> · PIN: <code>{card.pin}</code></>}{safeRedemptionUrl(card.activation_url) && <> · <a href={safeRedemptionUrl(card.activation_url) ?? undefined} target="_blank" rel="noreferrer">Redeem card</a></>}</p>
            ))}
          </section>}
        </div>
      )}
      {signed && gift && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            start(String(new FormData(event.currentTarget).get("email")));
          }}
        >
          <label>
            Gift card delivery email
            <input
              name="email"
              required
              type="email"
              autoComplete="email"
              style={{
                display: "block",
                width: "100%",
                padding: 12,
                border: "2px solid",
                borderRadius: 12,
              }}
            />
          </label>
          <button type="button" onClick={() => setGift(null)}>Back to gift cards</button>
          <button
            style={{
              background: "#ffda50",
              padding: 12,
              borderRadius: 12,
              marginTop: 12,
            }}
          >
            Choose network
          </button>
        </form>
      )}
      <p role="alert">{error}</p>
      {busy && <p role="status">Loading…</p>}
      <div ref={host} hidden={!signed} />
      {!gift && !active && (
        <>
          <form
            ref={browse}
            className="pay-box gift-filter"
            onSubmit={(e) => {
              e.preventDefault();
              void catalogue(1);
            }}
          >
            <h2 style={{ fontWeight: 900 }}>Find a gift card</h2>
            <label>
              Where will the gift card be used?
              <select name="country" defaultValue={filters.country} required disabled={!markets.length}>
                <option value="" disabled>Choose a country</option>
                {markets.map((market) => <option key={market.code} value={market.code}>{market.name}</option>)}
              </select>
            </label>
            <label>
              Brand
              <input name="search" maxLength={80} defaultValue={filters.search} placeholder="Search by brand" />
            </label>
            <button disabled={busy || !markets.length}>Find gift cards</button>
            {!markets.length && <p role="status">Redemption countries couldn’t load. Please refresh and try again.</p>}
          </form>
          {brands?.length === 0 && (
            <p>No gift cards found for this selection.</p>
          )}
          <div className="gift-grid">
          {brands?.map((b) => (
            <article key={b.code} className="pay-box">
              <div className="gift-card-art">{brandImage(b.image) ? <img src={brandImage(b.image)!} alt="" referrerPolicy="no-referrer" loading="lazy" /> : <span aria-hidden="true">{String(b.name).slice(0,2).toUpperCase()}</span>}</div>
              <strong>{b.name}</strong>
              <form onSubmit={(event) => {
                event.preventDefault();
                if (!signed) return;
                const amount = new FormData(event.currentTarget).get("amount");
                if (typeof amount === "string" && Number(amount) > 0) {
                  setGift({code: b.code, amount}); window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}>
                <label>Value{b.currency ? " · " + b.currency : ""}
                {Array.isArray(b.fixed) && b.fixed.length ? (
                  <select name="amount" required>{b.fixed.map((v: string) => <option key={v} value={v}>{v}</option>)}</select>
                ) : b.limits?.lower && b.limits?.upper ? (
                  <input name="amount" type="number" required min={b.limits.lower} max={b.limits.upper} step="0.01" />
                ) : <p>Available values shown after sign-in.</p>}
                </label>
                {signed ? <button>Choose gift card</button> : <a className={styles.button} href={buyerReturn} onClick={(event) => {
                  const form = event.currentTarget.closest("form");
                  if (!form?.reportValidity()) { event.preventDefault(); return; }
                  const amount = new FormData(form).get("amount");
                  if (typeof amount === "string" && /^\d{1,9}(\.\d{1,2})?$/.test(amount) && Number(amount) > 0) {
                    try { sessionStorage.setItem(pendingGiftKey, JSON.stringify({ code: b.code, amount, expires: Date.now() + 15 * 60_000 })); } catch { /* continue without remembered preference */ }
                  }
                }}>Connect wallet to buy</a>}
              </form>
            </article>
          ))}
          </div>
          {page > 1 && (
            <button disabled={busy} onClick={() => catalogue(page - 1)}>
              ← Previous
            </button>
          )}
          {hasMore && (
            <button disabled={busy} onClick={() => catalogue(page + 1)}>
              More brands →
            </button>
          )}
        </>
      )}
      <Script src="/bion-web-gift-checkout.js" onReady={init} onError={() => setError("Checkout couldn’t load. Refresh and try again.")} />
      </div>
    </main>
  );
}
