import { hasRedis, redis } from "@/lib/redis";
import { SITE_URL } from "@/lib/site";

export const PRO_PRICE = 99;

// matches the polar discount's ends_at (jan 1 2027 in india); later, checkout would send an expired discount
const SALE_ENDS = Date.parse("2026-12-31T18:30:00Z");
export const PRO_SALE_PRICE = 69;
export const PRO_SALE_DISCOUNT_ID = "9f95dea9-380f-418e-ae18-fd857fdd71b0";
export const onSale = () => Date.now() < SALE_ENDS;
export const proPrice = () => (onSale() ? PRO_SALE_PRICE : PRO_PRICE);
export const saleDaysLeft = (now = Date.now()) => Math.max(1, Math.ceil((SALE_ENDS - now) / 86_400_000));

// affiliate links set this cookie; checkout copies it onto the polar order as metadata.ref
export const REF_COOKIE = "pixelui_ref";
export const cleanRef = (value?: string | null) => {
  const ref = value?.trim().toLowerCase();
  return ref && /^[a-z0-9_-]{1,32}$/.test(ref) ? ref : null;
};

export const PRO_REGISTRY = "@pixel-ui-pro";

export const PRO_KEY_ENV = "PIXEL_UI_PRO_KEY";

export const PRO_REGISTRY_URL = `${SITE_URL}/r/pro/{name}`;

export const PRO_COMPONENTS_JSON = `{
  "registries": {
    "${PRO_REGISTRY}": {
      "url": "${PRO_REGISTRY_URL}",
      "headers": { "Authorization": "Bearer \${${PRO_KEY_ENV}}" }
    }
  }
}`;

export const PRO_ENV = `${PRO_KEY_ENV}=your_license_key`;

export const PRO_PRODUCT_ID =
  process.env.POLAR_PRO_PRODUCT_ID ?? "eed65490-f302-4b17-b709-2b36972d95c0";

export const POLAR_API = process.env.POLAR_API_URL ?? "https://api.polar.sh";

// the caller checks for pro first: this answers with the paid source
export const fetchProItem = (name: string) =>
  fetch(
    `https://api.github.com/repos/${process.env.PRO_REGISTRY_REPO}/contents/public/r/${name}.json`,
    {
      headers: {
        accept: "application/vnd.github.raw+json",
        authorization: `Bearer ${process.env.PRO_GITHUB_TOKEN}`,
      },
      cache: "no-store",
    },
  );

const VALID_TTL = 5 * 60_000;

const INVALID_TTL = 60_000;

const MAX_CACHED = 10_000;

const cache = new Map<string, { valid: boolean; until: number }>();

const digest = async (id: string) =>
  Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(id))).toString("hex");

// memory first, then redis so every server instance shares one answer; keys and emails are hashed before they reach redis
async function cached(id: string, now: number) {
  const hit = cache.get(id);
  if (hit && hit.until > now) return hit.valid;
  if (!hasRedis()) return undefined;
  try {
    const stored = await redis<string | null>("GET", `pro:${await digest(id)}`);
    return stored === null ? undefined : stored === "1";
  } catch {
    return undefined;
  }
}

async function remember(id: string, valid: boolean, now: number) {
  const ttl = valid ? VALID_TTL : INVALID_TTL;
  if (cache.size >= MAX_CACHED) cache.clear();
  cache.set(id, { valid, until: now + ttl });
  if (!hasRedis()) return;
  try {
    await redis("SET", `pro:${await digest(id)}`, valid ? "1" : "0", "PX", ttl);
  } catch {
    // the memory cache still holds it
  }
}

export async function isLicensed(key: string, now = Date.now()) {
  const hit = await cached(key, now);
  if (hit !== undefined) return hit;

  const res = await fetch(`${POLAR_API}/v1/license-keys/validate`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${process.env.POLAR_ACCESS_TOKEN}`,
    },
    body: JSON.stringify({
      key,
      organization_id: process.env.POLAR_ORGANIZATION_ID,
      benefit_id: process.env.POLAR_PRO_BENEFIT_ID,
    }),
    cache: "no-store",
  });

  // polar answers 404 for unknown, revoked, disabled, expired or other-benefit keys
  if (res.status !== 200 && res.status !== 404) {
    throw new Error(`polar validate failed: ${res.status}`);
  }
  const valid =
    res.status === 200 && (await res.json()).status === "granted";

  await remember(key, valid, now);
  return valid;
}

async function polar(path: string) {
  const res = await fetch(`${POLAR_API}${path}`, {
    headers: { authorization: `Bearer ${process.env.POLAR_ACCESS_TOKEN}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`polar ${path.split("?")[0]} failed: ${res.status}`);
  return res.json();
}

export type ProAccount = { id: string; email: string; emailVerified: boolean };

type Grant = { benefit_id: string; properties: { license_key_id?: string } };

// a customer's state lists only active grants, so a refund or revoke ends pro here too
async function proGrant(customerPath: string) {
  const res = await fetch(`${POLAR_API}${customerPath}/state`, {
    headers: { authorization: `Bearer ${process.env.POLAR_ACCESS_TOKEN}` },
    cache: "no-store",
  });
  if (res.status === 404) return undefined;
  if (!res.ok) throw new Error(`polar customer state failed: ${res.status}`);
  const { granted_benefits } = (await res.json()) as { granted_benefits: Grant[] };
  return granted_benefits.find((g) => g.benefit_id === process.env.POLAR_PRO_BENEFIT_ID);
}

// checkout ties the order to the account id; the email covers a purchase made on polar without signing in, and must be one google verified
async function findProGrant(account: ProAccount) {
  const own = await proGrant(`/v1/customers/external/${encodeURIComponent(account.id)}`);
  if (own || !account.emailVerified) return own;

  const address = account.email.trim().toLowerCase();
  const query = new URLSearchParams({ email: address });
  if (process.env.POLAR_ORGANIZATION_ID) query.set("organization_id", process.env.POLAR_ORGANIZATION_ID);
  const { items } = (await polar(`/v1/customers/?${query}`)) as { items: { id: string; email: string }[] };
  for (const customer of items.filter((c) => c.email.toLowerCase() === address)) {
    const grant = await proGrant(`/v1/customers/${encodeURIComponent(customer.id)}`);
    if (grant) return grant;
  }
}

export async function hasProAccount(account: ProAccount, now = Date.now()) {
  const id = `user:${account.id}`;
  const hit = await cached(id, now);
  if (hit !== undefined) return hit;
  const valid = !!(await findProGrant(account));
  await remember(id, valid, now);
  return valid;
}

// called when checkout opens, so a "no" cached before paying does not hide the purchase afterwards
export async function forgetPro(userId: string) {
  const id = `user:${userId}`;
  cache.delete(id);
  if (!hasRedis()) return;
  try {
    await redis("DEL", `pro:${await digest(id)}`);
  } catch {
    // the cached answer runs out on its own within a minute
  }
}

// the full key for the cli, asked fresh: only fetched when the owner asks to copy it
export async function proKey(account: ProAccount) {
  const keyId = (await findProGrant(account))?.properties.license_key_id;
  if (!keyId) return null;
  return ((await polar(`/v1/license-keys/${encodeURIComponent(keyId)}`)) as { key: string }).key;
}

const FAILURE_WINDOW = 10 * 60_000;

const MAX_FAILURES = 20;

const failures = new Map<string, { count: number; until: number }>();

export function isBlocked(ip: string, now = Date.now()) {
  const entry = failures.get(ip);
  return Boolean(entry && entry.until > now && entry.count >= MAX_FAILURES);
}

export function recordFailure(ip: string, now = Date.now()) {
  const entry = failures.get(ip);
  if (failures.size >= MAX_CACHED) failures.clear();
  failures.set(
    ip,
    entry && entry.until > now
      ? { count: entry.count + 1, until: entry.until }
      : { count: 1, until: now + FAILURE_WINDOW },
  );
}

export function retryAfter(ip: string, now = Date.now()) {
  const entry = failures.get(ip);
  return entry ? Math.max(1, Math.ceil((entry.until - now) / 1000)) : 1;
}
