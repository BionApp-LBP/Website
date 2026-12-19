"use client";
import { useEffect, useState, type FormEvent } from "react";
type Account = {
  balance: number | null;
  opportunities: { code: string; name: string; reward: number | null }[] | null;
  referrals: { count: number | null; code: string | null } | null;
};
const path = "/api/bion-account";
const box = "rounded-2xl border border-[#ded5e7] bg-white p-6";
const button = "rounded-full bg-[#241739] px-5 py-2.5 font-semibold text-white focus-visible:outline focus-visible:outline-offset-4";
const field = "mt-2 w-full rounded-xl border border-[#9885a4] px-3 py-2";
const format = (n: number) => new Intl.NumberFormat("en", { maximumFractionDigits: 8 }).format(n);

export default function AccountPanel() {
  const [state, setState] = useState<"loading" | "guest" | "unavailable" | "signed-in">("loading");
  const [account, setAccount] = useState<Account | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  async function refresh(signal?: AbortSignal) {
    try {
      const response = await fetch(path, { cache: "no-store", credentials: "same-origin", signal });
      if (response.status === 401) { setAccount(null); setState("guest"); return; }
      if (!response.ok) { setAccount(null); setState("unavailable"); return; }
      setAccount(await response.json());
      setState("signed-in");
    } catch { if (!signal?.aborted) { setAccount(null); setState("unavailable"); } }
  }
  useEffect(() => {
    const controller = new AbortController();
    void refresh(controller.signal);
    return () => controller.abort();
  }, []);
  async function authenticate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, values = new FormData(form);
    const body = JSON.stringify({ action: "login", email: values.get("email"), password: values.get("password") });
    setBusy(true); setNote("");
    try {
      const result = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body, credentials: "same-origin" });
      form.reset();
      if (result.ok || result.status === 409) await refresh();
      else setNote(result.status === 429 ? "Too many attempts. Please wait a moment before trying again." : result.status === 401 ? "Sign-in didn’t work. Check your email and password." : "Sign-in is temporarily unavailable.");
    } catch { form.reset(); setNote("Sign-in is temporarily unavailable."); }
    finally { setBusy(false); }
  }
  async function signOut() {
    setBusy(true); setNote(""); setAccount(null);
    try {
      const result = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: '{"action":"logout"}', credentials: "same-origin" });
      if (result.ok) setState("guest");
      else { setState("unavailable"); setNote("Couldn’t confirm sign-out. Try again before leaving this device."); }
    } catch { setState("unavailable"); setNote("Couldn’t confirm sign-out. Try again before leaving this device."); }
    finally { setBusy(false); }
  }
  useEffect(() => {
    if (state !== "signed-in") return;
    const section = window.location.hash.slice(1);
    if (section === "points" || section === "referrals") document.getElementById(section)?.scrollIntoView();
  }, [state]);
  if (state === "loading") return <p role="status">Checking your session…</p>;
  return <div className="space-y-4">
    {note && <p role="status">{note}</p>}
    {state === "unavailable" && <section className={box}>
      <p className="mb-4">Account data is temporarily unavailable.</p>
      <div className="flex gap-3"><button type="button" onClick={() => { setNote(""); void refresh(); }} className={button}>Try again</button>
      <button type="button" onClick={() => void signOut()} className={button} disabled={busy}>Sign out</button></div>
    </section>}
    {state === "guest" && <form onSubmit={authenticate} className={box}>
      <h2 className="text-xl font-semibold">Sign in to Bion</h2>
      <p className="mb-4 mt-2">Use the email and password for your existing Bion web account.</p>
      <label className="mb-4 block">Email<input name="email" type="email" autoComplete="username" required maxLength={255} className={field} /></label>
      <label className="mb-4 block">Password<input name="password" type="password" autoComplete="current-password" required maxLength={255} className={field} /></label>
      <button type="submit" disabled={busy} className={button}>{busy ? "Signing in…" : "Sign in"}</button>
    </form>}
    {state === "signed-in" && account && <>
      <section id="points" className={box}><h2 className="text-xl font-semibold">Bion Points balance</h2>
        <p className="mt-2 text-3xl font-bold">{account.balance === null ? "Unavailable" : `${format(account.balance)} points`}</p>
      </section>
      <section className={box}><h2 className="text-xl font-semibold">Ways to earn</h2>
        {account.opportunities === null ? <p className="mt-2">Earning activities are temporarily unavailable.</p> :
         account.opportunities.length ? <ul className="mt-3 list-disc space-y-2 pl-5">{account.opportunities.map(task => <li key={task.code}>{task.name}{task.reward === null ? "" : ` · ${format(task.reward)} points`}</li>)}</ul> :
         <p className="mt-2">There are no web earning activities to display right now.</p>}
      </section>
      <section id="referrals" className={box}><h2 className="text-xl font-semibold">Referrals</h2>
        <p className="mt-2">Referred accounts: {account.referrals?.count == null ? "Unavailable" : format(account.referrals.count)}</p>
        {account.referrals?.code && <p className="mt-2">Your referral code: <code>{account.referrals.code}</code></p>}
      </section>
      <button type="button" onClick={() => void signOut()} className={button} disabled={busy}>Sign out</button>
    </>}
  </div>;
}
