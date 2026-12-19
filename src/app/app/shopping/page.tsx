import type { Metadata } from "next";
import { publicCataloguePage, readCatalogue } from "@/lib/bion-catalogue.mjs";
import CatalogueView from "../CatalogueView";

export const metadata: Metadata = { title: "Shopping with cashback | Bion" };

export default async function ShoppingPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = publicCataloguePage((await searchParams).page);
  const result = await readCatalogue("shopping", page);
  return <CatalogueView kind="shopping" page={page} result={result} />;
}
