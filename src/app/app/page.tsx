import Link from "next/link";
import type { Metadata } from "next";
import { LuArrowRight, LuArrowUpRight, LuGift, LuShoppingBag, LuSparkles, LuUsersRound } from "react-icons/lu";
import styles from "./storefront-home.module.css";

export const metadata: Metadata = {
  title: "Shop, gift, and earn with Bion",
  description: "Explore cashback offers, digital gift cards, and Bion rewards.",
  robots: { index: false, follow: false },
};

export default function WebApp() {
  return (
      <main className={styles.shell}>
        <section className={styles.hero} aria-labelledby="storefront-title">
          <div className={styles.heroCopy}>
            <span className={styles.tag}>The Bion store</span>
            <h1 id="storefront-title">Shop, gift,<br />and earn.</h1>
            <p>Find cashback at stores you love, or pick a digital gift card for someone else.</p>
            <div className={styles.heroActions}>
              <Link className={styles.primary} href="/app/shopping">Explore cashback <LuArrowRight aria-hidden="true" /></Link>
              <Link className={styles.secondary} href="/app/gift-cards">Browse gift cards <LuArrowRight aria-hidden="true" /></Link>
            </div>
          </div>
          <div className={styles.art} aria-hidden="true">
            <div className={styles.sun} />
            <div className={styles.bag}><LuShoppingBag /></div>
            <div className={styles.card}><LuGift /></div>
            <span className={styles.star}>✦</span>
            <span className={styles.cashback}>Cashback</span>
          </div>
        </section>
        <section className={styles.choices} aria-labelledby="choose-title">
          <h2 id="choose-title">What are you looking for?</h2>
          <div className={styles.grid}>
            <Link href="/app/shopping" className={styles.tile} data-tone="yellow">
              <LuShoppingBag aria-hidden="true" /><div><h3>Shopping & cashback</h3><p>Find stores and offers</p></div><LuArrowUpRight aria-hidden="true" />
            </Link>
            <Link href="/app/gift-cards" className={styles.tile} data-tone="mint">
              <LuGift aria-hidden="true" /><div><h3>Gift cards</h3><p>Find a card by brand</p></div><LuArrowUpRight aria-hidden="true" />
            </Link>
            <Link href="/app/account#points" className={styles.tile} data-tone="sky">
              <LuSparkles aria-hidden="true" /><div><h3>Bion Points</h3><p>See your points and ways to earn</p></div><LuArrowUpRight aria-hidden="true" />
            </Link>
            <Link href="/app/account#referrals" className={styles.tile} data-tone="lavender">
              <LuUsersRound aria-hidden="true" /><div><h3>Referrals</h3><p>Find your invite link</p></div><LuArrowUpRight aria-hidden="true" />
            </Link>
          </div>
          <aside className={styles.future}><div><strong>Credit</strong><span>Applications are not open.</span></div><span className={styles.tag}>Coming soon</span></aside>
        </section>
      </main>
  );
}
