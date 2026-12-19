"use client";
import { useEffect, useState } from "react";
import { hexlify, toUtf8Bytes } from "ethers";
type Account = {
  balance:number|null;
  opportunities:{code:string;name:string;reward:number|null}[]|null;
  referrals:{count:number|null;code:string|null}|null;
};
type Provider = { request(args:{method:string;params?:unknown[]}):Promise<unknown> };
const box = "rounded-2xl border border-[#ded5e7] bg-white p-6";
const button = "inline-block rounded-full bg-[#241739] px-5 py-2.5 font-semibold text-white focus-visible:outline focus-visible:outline-offset-4 disabled:opacity-60";
const format = (value:number) => new Intl.NumberFormat("en",{maximumFractionDigits:8}).format(value);
const walletCall = (body:object) => fetch("/api/bion-wallet",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),credentials:"same-origin",cache:"no-store"});
export default function AccountPanel({returnTo}:{returnTo:string|null}) {
  const [state,setState] = useState<"loading"|"guest"|"unavailable"|"signed-in">("loading");
  const [account,setAccount] = useState<Account|null>(null);
  const [note,setNote] = useState("");
  const [busy,setBusy] = useState(false);
  const [link,setLink] = useState("");
  async function refresh(signal?:AbortSignal) {
    try {
      const res = await fetch("/api/bion-account",{credentials:"same-origin",cache:"no-store",signal});
      if (res.status === 401) { setAccount(null); setState("guest"); return; }
      if (!res.ok) { setAccount(null); setState("unavailable"); return; }
      const data:Account = await res.json();
      setAccount(data); setState("signed-in");
    } catch { if (!signal?.aborted) { setAccount(null); setState("unavailable"); } }
  }
  useEffect(() => {
    const controller = new AbortController();
    void refresh(controller.signal);
    return () => controller.abort();
  },[]);
  useEffect(() => {
    if (state !== "signed-in") return;
    const section = window.location.hash.slice(1);
    if (section === "points" || section === "referrals") document.getElementById(section)?.scrollIntoView();
  },[state]);
  async function begin() {
    const wallet = (window as Window & {ethereum?:Provider}).ethereum;
    if (!wallet) { setNote("Open this page in a browser with an EVM wallet. Mobile wallet connection isn’t available here yet."); return; }
    setBusy(true); setNote(""); setLink("");
    try {
      const [accounts,chain] = await Promise.all([wallet.request({method:"eth_requestAccounts"}),wallet.request({method:"eth_chainId"})]);
      const address = Array.isArray(accounts) ? accounts[0] : null;
      const chainId = typeof chain === "string" && /^0x[a-f0-9]+$/i.test(chain) ? Number.parseInt(chain,16) : null;
      if (typeof address !== "string" || !/^0x[0-9a-f]{40}$/i.test(address) || !Number.isSafeInteger(chainId)) throw new Error("wallet");
      const req = await walletCall({action:"challenge",address,chainId});
      if (req.status === 400) { setNote("That network isn’t enabled for Bion sign-in."); return; }
      if (!req.ok) throw new Error("challenge");
      const {message} = await req.json();
      if (typeof message !== "string") throw new Error("challenge");
      const signature = await wallet.request({method:"personal_sign",params:[hexlify(toUtf8Bytes(message)),address]});
      const proof = await walletCall({action:"verify",signature});
      if (!proof.ok) throw new Error("proof");
      const result = await proof.json();
      if (result.state === "signed_in") { if (returnTo) window.location.assign(returnTo); else await refresh(); }
      else if (result.state === "link_required" && typeof result.url === "string" && /^https:\/\/t\.me\/[a-zA-Z0-9_/]+\?startapp=wallet_link_[a-f0-9]{48}$/.test(result.url)) setLink(result.url);
      else throw new Error("proof");
    } catch { setNote("Wallet sign-in didn’t complete. Check what your wallet is showing, then try again."); }
    finally { setBusy(false); }
  }
  async function finishLink() {
    setBusy(true); setNote("");
    try {
      const res = await walletCall({action:"poll"});
      if (res.status === 401) { setLink(""); setNote("This link expired. Start wallet sign-in again."); return; }
      if (!res.ok) throw new Error("poll");
      const state = (await res.json()).state;
      if (state === "signed_in") { setLink(""); if (returnTo) window.location.assign(returnTo); else await refresh(); }
      else setNote("Waiting for you to confirm this wallet in the Bion Mini App.");
    } catch { setNote("Couldn’t check your link. Try again in a moment."); }
    finally { setBusy(false); }
  }
  async function signOut() {
    setBusy(true); setNote("");
    try {
      const res = await walletCall({action:"logout"});
      if (!res.ok) throw new Error("logout");
      setAccount(null); setState("guest"); setLink("");
    } catch { setNote("Couldn’t verify sign-out. Please try again."); }
    finally {setBusy(false);}
  }
  if (state === "loading") return <p role="status">Checking your session…</p>;
  return <div className="space-y-4">
    {note && <p role="status">{note}</p>}
    {state === "guest" && <section className={box}>
      <h2 className="text-xl font-semibold">Sign in with your wallet</h2>
      <p className="my-3">Your signature proves that this wallet is yours. It does not approve a payment.</p>
      {link ? <>
        <p className="my-3">Already use Bion in Telegram? Link your wallet to recover your existing Bion account. Only approve the link if you recognize the full wallet address.</p>
        <a href={link} target="_blank" rel="noopener noreferrer" className={button}>Confirm in Bion Mini App</a>
        <button type="button" disabled={busy} className={button + " ml-2"} onClick={() => void finishLink()}>I’ve confirmed</button>
        <p className="mt-4">New to Bion? Creating an account on the web isn’t available yet.</p>
      </> : <button type="button" disabled={busy} className={button} onClick={() => void begin()}>{busy ? "Waiting for wallet…" : "Connect wallet"}</button>}
    </section>}
    {state === "unavailable" && <section className={box}><p className="mb-3">Your account data is temporarily unavailable.</p><button type="button" className={button} onClick={() => void refresh()}>Try again</button></section>}
    {state === "signed-in" && account && <>
      {returnTo && <a href={returnTo} className={button}>Return to shopping</a>}
      <section id="points" className={box}><h2 className="text-xl font-semibold">Bion Points balance</h2><p className="mt-2 text-3xl font-bold">{account.balance === null ? "Unavailable" : `${format(account.balance)} points`}</p></section>
      <section className={box}><h2 className="text-xl font-semibold">Ways to earn</h2>
        {account.opportunities === null ? <p className="mt-2">Earning activities are temporarily unavailable.</p> :
         account.opportunities.length ? <ul className="mt-3 list-disc space-y-2 pl-5">{account.opportunities.map(task => <li key={task.code}>{task.name}{task.reward === null ? "" : ` · ${format(task.reward)} points`}</li>)}</ul> :
         <p className="mt-2">There are no web earning activities to display right now.</p>}
      </section>
      <section id="referrals" className={box}><h2 className="text-xl font-semibold">Referrals</h2>
        <p className="mt-2">Referred accounts: {account.referrals?.count == null ? "Unavailable" : format(account.referrals.count)}</p>
        {account.referrals?.code && <p className="mt-2">Your referral code: <code>{account.referrals.code}</code></p>}
      </section>
      <button type="button" className={button} disabled={busy} onClick={() => void signOut()}>Sign out</button>
    </>}
  </div>;
}
