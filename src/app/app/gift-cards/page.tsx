import type { Metadata } from "next";
import Link from "next/link";
import styles from "../catalogue.module.css";

export const metadata: Metadata = { title: "Gift cards | Bion" };

export default function GiftCardsPage() {
  return (
    <main className={styles.catalogue}>
      <div className={styles.shell}>
        <Link href="/app" className={styles.back}>← Bion app</Link>
        <header>
          <p className={styles.label}>Digital gift cards</p>
          <h1>Gift cards</h1>
          <p className={styles.intro}>Browse and buy gift cards in the existing Bion Telegram Mini App. Web checkout isn’t available yet.</p>
        </header>
        <section className={styles.empty} aria-label="Gift card checkout status">
          <h2>Gift cards on Telegram</h2>
          <p>Continue in Telegram to see available brands and checkout options for your market.</p>
          <a href="https://t.me/bionapp_bot" rel="noopener noreferrer" target="_blank" className={styles.button}>Open Bion on Telegram ↗</a>
        </section>
      </div>
    </main>
  );
}
