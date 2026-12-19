import type { Metadata } from "next";
import Link from "next/link";
import AccountPanel from "./panel";
import { getBionWalletConfig } from "../../../lib/bion-wallet-session";
import { safeWalletReturn } from "../../../lib/bion-wallet-proof";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Bion Points and Referrals", robots: { index:false, follow:false } };
export default async function AccountPage({searchParams}:{searchParams:Promise<{returnTo?:string|string[]}>}) {
  const returnTo = safeWalletReturn((await searchParams).returnTo);
  return <main className="min-h-screen bg-[#fcf9ff] px-5 py-10 text-[#241739]"><section className="mx-auto max-w-2xl">
    <Link href="/app" className="font-semibold underline underline-offset-4">Back to Bion App</Link>
    <h1 className="mt-7 text-4xl font-bold">Points &amp; referrals</h1>
    <p className="mb-6 mt-3 text-base text-[#594867]">See your Bion Points balance and eligible ways to earn.</p>
    {getBionWalletConfig() ? <AccountPanel returnTo={returnTo} /> : <p className="rounded-2xl border border-[#ded5e7] bg-white p-6">Wallet sign-in isn’t available on the website yet.</p>}
  </section></main>;
}
