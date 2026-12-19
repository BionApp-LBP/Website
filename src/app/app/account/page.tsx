import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Bion Points and Referrals", robots: { index: false, follow: false } };

export default function WebAccountPage() {
  return <main className="min-h-screen bg-[#fcf9ff] px-5 py-10 text-[#241739]">
    <section className="mx-auto max-w-2xl">
      <Link href="/app" className="font-semibold underline underline-offset-4">Back to Bion App</Link>
      <h1 className="mt-7 text-4xl font-bold">Points &amp; referrals</h1>
      <p className="mb-6 mt-3 text-base text-[#594867]">Wallet sign-in is coming soon. You can browse shopping and gift card options without signing in.</p>
      <div className="space-y-4">
        <section id="points" className="rounded-2xl border border-[#ded5e7] bg-white p-6"><h2 className="text-xl font-semibold">Bion Points</h2><p className="mt-2">Points are earned, not purchased. Web access to your balance and activities is coming soon.</p></section>
        <section id="referrals" className="rounded-2xl border border-[#ded5e7] bg-white p-6"><h2 className="text-xl font-semibold">Referrals</h2><p className="mt-2">Web access to your referral details is coming soon.</p></section>
      </div>
    </section>
  </main>;
}
