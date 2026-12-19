import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { LuArrowLeft, LuArrowRight, LuArrowLeftRight, LuCreditCard, LuGift, LuShoppingBag, LuSparkles, LuUsers, LuWalletCards } from "react-icons/lu";
import styles from "../home.module.css";

export const metadata: Metadata = {
  title: "Bion web app",
  description: "Gift cards, shopping cashback, points, and referrals in one place.",
  robots: { index: false, follow: false },
};

const products = [
  { name: "Shopping & cashback", description: "Discover stores and see their cashback offers.", icon: LuShoppingBag, tone: "shopping", href: "/app/shopping" },
  { name: "Gift cards", description: "See gift card options and open the existing Bion Telegram Mini App to purchase.", icon: LuGift, tone: "gift", href: "/app/gift-cards" },
  { name: "Bion Points", description: "Earn-only points. Web balance access is coming soon.", icon: LuSparkles, tone: "points", href: "/app/account#points" },
  { name: "Referrals", description: "Web referral details are coming soon.", icon: LuUsers, tone: "referrals", href: "/app/account#referrals" },
] as const;
const future = [
  { name: "Credit", description: "Credit applications are not available on the web yet.", icon: LuWalletCards },
  { name: "On/off-ramp", description: "Move between local money and stablecoins when supported.", icon: LuArrowLeftRight },
  { name: "Virtual cards", description: "Virtual cards aren’t available on the website yet.", icon: LuCreditCard },
] as const;

export default function WebApp() {
  return (
    <div className={styles.site}>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.logo} aria-label="Bion home">
            <Image src="/bion_logo_1.png" alt="Bion" width={112} height={44} priority />
          </Link>
          <nav aria-label="Web app navigation" className={styles.nav}>
            <span className={styles.status}>Wallet sign-in coming soon</span>
            <Link className={styles.secondary} href="/"><LuArrowLeft aria-hidden="true" /> Back to site</Link>
          </nav>
        </div>
      </header>
      <main>
        <section className={styles.appIntro} aria-labelledby="app-title">
          <div className={styles.wrap}>
            <span className={styles.eyebrow}>BION WEB APP</span>
            <h1 id="app-title">Your everyday <em>super app.</em></h1>
            <p>Browse cashback stores and find Bion products.</p>
          </div>
        </section>
        <section className={styles.products} aria-labelledby="products-title">
          <div className={styles.wrap}>
            <span className={styles.eyebrow}>CHOOSE A PRODUCT</span>
            <h2 id="products-title">What would you like to do?</h2>
            <div className={styles.productGrid}>
              {products.map(({ name, description, icon: Icon, tone, href }) => (
                <article className={styles.product} key={name}>
                  <Link className={styles.productInner} href={href}>
                    <span className={styles.icon} data-tone={tone}><Icon aria-hidden="true" /></span>
                    <h3>{name}<LuArrowRight aria-hidden="true" /></h3>
                    <p>{description}</p>
                  </Link>
                </article>
              ))}
            </div>
            <div className={styles.future} aria-label="Coming soon">
              {future.map(({ name, description, icon: Icon }) => (
                <article className={styles.credit} key={name}>
                  <span className={styles.icon} data-tone="credit"><Icon aria-hidden="true" /></span>
                  <div><h3>{name}</h3><p>{description}</p></div>
                  <span className={styles.status}>Coming soon</span>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>
      <footer className={styles.footer}>
        <div className={styles.wrap}>
          <Link href="/" aria-label="Bion home"><Image src="/bion_logo_1.png" alt="Bion" width={86} height={35} /></Link>
          <a className={styles.navText} href="mailto:connect@bionapp.com">Contact support</a>
          <nav aria-label="Legal"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></nav>
        </div>
      </footer>
    </div>
  );
}
