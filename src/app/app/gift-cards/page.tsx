import type { Metadata } from "next";
import GiftCardsClient from "./GiftCardsClient";

export const metadata: Metadata = { title: "Digital gift cards | Bion" };
export const dynamic = "force-dynamic";
type Market = { code: string; name: string };

async function readMarkets(): Promise<Market[]> {
  try {
    const response = await fetch("https://api.bionapp.com/public/giftcard-filter", {
      headers: { Accept: "application/json" },
      next: { revalidate: 3600 },
      redirect: "error",
      signal: AbortSignal.timeout(5500),
    });
    if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) return [];
    const result = await response.json();
    if (!Array.isArray(result?.data?.countries)) return [];
    const values = new Map<string, string>();
    for (const row of result.data.countries.slice(0, 250)) {
      if (typeof row?.code === "string" && /^[A-Z]{2}$/.test(row.code) &&
        typeof row.name === "string" && row.name.trim()) values.set(row.code, row.name.trim().slice(0, 100));
    }
    return Array.from(values, ([code, name]) => ({ code, name })).sort((a, b) => a.name.localeCompare(b.name, "en"));
  } catch { return []; }
}

export default async function GiftCardsPage() {
  return <GiftCardsClient markets={await readMarkets()} />;
}
