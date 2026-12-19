import type { Metadata } from "next";
import { readAccountConfig, readBionWebSession } from "@/lib/bion-web-session";
import { publicCataloguePage, readCatalogue } from "@/lib/bion-catalogue.mjs";
import CatalogueView from "../CatalogueView";

export const metadata: Metadata = { title: "Gift cards | Bion", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function GiftCardsPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = publicCataloguePage((await searchParams).page);
  if (!readAccountConfig()) return <CatalogueView kind="gift-cards" page={page} result={{ state: "account-unavailable" }} />;
  const result = await readCatalogue("gift-cards", page, { session: await readBionWebSession() });
  return <CatalogueView kind="gift-cards" page={page} result={result} />;
}
