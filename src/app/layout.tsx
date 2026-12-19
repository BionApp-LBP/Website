import "@/styles/globals.css";
import "@/styles/people.css";
import "@/styles/globe.css";
import "@/styles/hero-world.css";
import Script from "next/script";

export const metadata = {
  metadataBase: new URL("https://bionapp.com"),
  title: "Bion | Your everyday super app",
  description: "Explore digital gift cards, shopping cashback, Bion Points, and referrals in the Bion web app.",
  openGraph: {
    title: "Bion | Your everyday super app",
    description: "Find gift cards, shopping cashback, Bion Points, and referrals in one place.",
    url: "https://bionapp.com",
    siteName: "BION",
    images: [
      {
        url: "/logo_bion.png",
        width: 1200,
        height: 630,
        alt: "Bion",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Bion | Your everyday super app",
    description: "Explore gift cards, shopping cashback, Bion Points, and referrals.",
    images: ["/logo_bion.png"],
  },
  icons: {
    icon: "/bion-favicon.png",
    shortcut: "/bion-favicon.png",
    apple: "/bion-favicon.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        {/* Google Analytics */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-E85HBG72VH"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-E85HBG72VH');
          `}
        </Script>
      </head>
      <body className="relative" suppressHydrationWarning>{children}</body>
    </html>
  );
}
