import Link from "next/link";
import type { ReactNode } from "react";
import { LuWallet } from "react-icons/lu";
import styles from "./storefront-home.module.css";

export default function BionAppLayout({ children }: {children: ReactNode}) {
  return (
    <div className={styles.site}>
      <a className={styles.skip} href="#bion-app-content">Skip to content</a>
      <header className={styles.header}>
        <div className={styles.shell}>
          <Link href="/app" className={styles.wordmark} aria-label="Bion app home">bion<span>.</span></Link>
          <nav aria-label="Bion app navigation">
            <Link href="/app/shopping">Shop</Link>
            <Link href="/app/gift-cards">Gift cards</Link>
            <Link href="/app/account#points">Rewards</Link>
          </nav>
          <Link className={styles.account} href="/app/account"><LuWallet aria-hidden="true" /> Account</Link>
        </div>
      </header>
      <div id="bion-app-content" tabIndex={-1}>{children}</div>
      <footer className={styles.footer}>
        <div className={styles.shell}>
          <Link href="/" className={styles.wordmark} aria-label="Bion website">bion<span>.</span></Link>
          <nav aria-label="Help and legal">
            <a href="mailto:connect@bionapp.com">Help</a>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
