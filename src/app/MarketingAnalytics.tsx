"use client";
import { usePathname } from "next/navigation";
import Script from "next/script";

export default function MarketingAnalytics() {
  const pathname = usePathname();
  if (!pathname || pathname === "/app" || pathname.startsWith("/app/")) return null;
  return (
    <>
      <Script
        src="https://www.googletagmanager.com/gtag/js?id=G-E85HBG72VH"
        strategy="afterInteractive"
      />
      <Script id="google-analytics" strategy="afterInteractive">{`
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', 'G-E85HBG72VH');
      `}</Script>
    </>
  );
}
