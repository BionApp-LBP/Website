import type { Metadata } from "next";
import Link from "next/link";
import AccountPanel from "./panel";
import { readAccountConfig } from "../../../lib/bion-web-session";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Bion Points and Referrals", robots: { index: false, follow: false } };
export default function WebAccountPage() {
  return <main className="min-h-screen bg-[#fcf9ff] px-5 py-10 text-[#241739]">
    <section className="mx-auto max-w-2xl">
      <Link href="/app" className="font-semibold underline underline-offset-4">Back to Bion App</Link>
      <h1 className="mt-7 text-4xl font-bold">Points &amp; referrals</h1>
      <p className="mb-6 mt-3 text-base text-[#594867]">See your Bion Points balance and eligible ways to earn. Points aren’t sold here.</p>
      {readAccountConfig() ? <AccountPanel /> : <div className="space-y-4">
        <section id="points" className="rounded-2xl border border-[#ded5e7] bg-white p-6"><h2 className="text-xl font-semibold">Bion Points</h2><p className="mt-2">Web access to Bion Points isn’t available yet.</p></section>
        <section id="referrals" className="rounded-2xl border border-[#ded5e7] bg-white p-6"><h2 className="text-xl font-semibold">Referrals</h2><p className="mt-2">Web access to personal referral details isn’t available yet.</p></section>
      </div>}
    </section>
  </main>;
}
