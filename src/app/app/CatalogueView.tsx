import Link from "next/link";
import styles from "./catalogue.module.css";

type Entry = { id: string; name: string; cashback: string };
type View = { state?: string; entries?: Entry[]; hasNext?: boolean };
type Props = { kind: "gift-cards" | "shopping"; page: number; result: View };

const telegram = "https://t.me/bionapp_bot";

export default function CatalogueView({ kind, page, result }: Props) {
  const gifts = kind === "gift-cards";
  const route = gifts ? "/app/gift-cards" : "/app/shopping";
  const signIn = result.state === "sign-in";
  const accountUnavailable = result.state === "account-unavailable";
  const entries = result.entries ?? [];
  return (
    <main className={styles.catalogue}>
      <div className={styles.shell}>
        <Link href="/app" className={styles.back}>← Bion app</Link>
        <header>
          <p className={styles.label}>{gifts ? "Digital gift cards" : "Shopping with cashback"}</p>
          <h1>{gifts ? "Gift cards" : "Find a store"}</h1>
          <p className={styles.intro}>{gifts
            ? "Browse the gift-card brands available to your Bion account."
            : "Explore the stores in Bion’s cashback catalogue. Merchant checkout and cashback tracking aren't available on this page."}</p>
        </header>
        {result.state === "ready" ? (
          <ul className={styles.grid} aria-label={gifts ? "Gift-card brands" : "Cashback stores"}>
            {entries.map((item) => (
              <li key={item.id} className={styles.card}>
                <span aria-hidden="true" className={styles.initial}>{Array.from(item.name)[0]}</span>
                <div><h2>{item.name}</h2>{!gifts && item.cashback && <p>{item.cashback}</p>}</div>
              </li>
            ))}
          </ul>
        ) : (
          <section className={styles.empty} aria-label="Catalogue status">
            <h2>{accountUnavailable ? "Web gift cards are not available yet" : signIn ? "Sign in to browse gift cards" : result.state === "empty" ? "No results on this page" : "Catalogue temporarily unavailable"}</h2>
            <p>{accountUnavailable ? "Web account access isn’t enabled for gift cards." : signIn ? "The gift-card catalogue is available only to signed-in Bion users." : result.state === "empty" ? "Try a previous page or check again later." : "We couldn’t load the catalogue. Please try again later."}</p>
            {signIn && <Link href="/app/account" className={styles.button}>Sign in to Bion</Link>}
            {!signIn && !accountUnavailable && result.state !== "empty" && <Link href={page === 1 ? route : route + "?page=" + page} className={styles.button}>Try again</Link>}
          </section>
        )}
        {(page > 1 || result.hasNext) && !signIn && !accountUnavailable && (
          <nav className={styles.pages} aria-label="Catalogue pages">
            {page > 1 && <Link href={page === 2 ? route : route + "?page=" + (page - 1)}>← Previous</Link>}
            <span>Page {page}</span>
            {result.hasNext && <Link href={route + "?page=" + (page + 1)}>Next →</Link>}
          </nav>
        )}
        <aside className={styles.note}>
          <p>{gifts ? "Web checkout isn’t enabled on this page. To purchase a gift card, use the existing Telegram Mini App." : "Cashback depends on a tracked Bion shopping trip and each store’s terms."}</p>
          <a href={gifts ? telegram : "https://webapp.bionapp.com/all-stores"} rel="noopener noreferrer" target="_blank">{gifts ? "Open the Bion Telegram Mini App ↗" : "Open existing Bion shopping ↗"}</a>
        </aside>
      </div>
    </main>
  );
}
