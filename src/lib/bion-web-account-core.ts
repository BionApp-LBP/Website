type RecordValue = Record<string, unknown>;
const record = (value: unknown): RecordValue | null =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? value as RecordValue : null;
const finite = (value: unknown): number | null => {
  if (typeof value !== "number" && !(typeof value === "string" && /^-?\d+(?:\.\d+)?$/.test(value))) return null;
  const n = Number(value);
  return Number.isFinite(n) && Math.abs(n) <= Number.MAX_SAFE_INTEGER ? n : null;
};
export const API_ORIGIN = "https://api.bionapp.com";
export function canonicalHttpsOrigin(value?: string): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && value === url.origin ? url.origin : null;
  } catch { return null; }
}
export function successfulEnvelope(value: unknown): RecordValue | null {
  const row = record(value);
  return row && (row.success === 1 || row.success === true) && (row.error === 0 || row.error === false) ? row : null;
}
export function readToken(value: unknown): string | null {
  const token = successfulEnvelope(value)?.data;
  return typeof token === "string" && /^\d{1,30}\|[A-Za-z0-9]{30,160}$/.test(token) ? token : null;
}
export const validSessionToken = (token?: string) => readToken({success: 1, error: 0, data: token});
export async function readBoundedBody(req: Request, limit = 4096): Promise<string | null> {
  const length = req.headers.get("content-length");
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > limit)) return null;
  const reader = req.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0, output = "";
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) return output + decoder.decode();
      bytes += part.value.byteLength;
      if (bytes > limit) {
        void reader.cancel().catch(() => {});
        return null;
      }
      output += decoder.decode(part.value, { stream: true });
    }
  } catch { return null; }
  finally { reader.releaseLock(); }
}
export function parseCredentials(body: unknown) {
  const row = record(body);
  if (!row || typeof row.email !== "string" || typeof row.password !== "string") return null;
  const email = row.email.trim(), password = row.password;
  return email.length <= 255 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
    password.length > 0 && password.length <= 255 ? { email, password } : null;
}
const possibleTasks = {
  gift_card_purchase: "Buy an eligible gift card",
  gift_brand_explore: "Explore eligible gift-card brands",
  referral: "Refer a friend",
  refer: "Refer a friend",
  shop_earn: "Shop at an eligible brand",
} as const;

export function toAccountSnapshot(points: unknown, tasks: unknown, referrals: unknown) {
  const p = successfulEnvelope(points);
  const t = successfulEnvelope(tasks);
  const r = successfulEnvelope(referrals);
  const pointValue = record(p?.data)?.points;
  const referralValue = record(r?.data)?.total;
  const code = record(r?.user)?.referral_code;
  const seen = new Set<string>();
  const opportunities = Array.isArray(t?.data) ? t.data.flatMap(item => {
    const entry = record(item);
    if (!entry || typeof entry.code !== "string" || !Object.hasOwn(possibleTasks, entry.code)) return [];
    const name = possibleTasks[entry.code as keyof typeof possibleTasks];
    if (!["all", "webapp"].includes(String(entry.task_for)) || entry.enabled === false || entry.enabled === 0 || entry.enabled === "0" || seen.has(name)) return [];
    seen.add(name);
    const amount = finite(entry.amount);
    return [{ code: entry.code, name, reward: amount !== null && amount > 0 ? amount : null }];
  }).slice(0, 5) : null;

  return {
    balance: finite(record(pointValue)?.total ?? pointValue),
    opportunities,
    referrals: r ? {
      count: /^\d+$/.test(String(referralValue ?? "")) ? finite(referralValue) : null,
      code: typeof code === "string" && /^[a-zA-Z0-9_-]{1,64}$/.test(code) ? code : null,
    } : null,
  };
}
