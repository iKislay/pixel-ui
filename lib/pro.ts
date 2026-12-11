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

// pass only an email the sign in provider has verified: whoever holds the email gets the purchase
export async function hasPro(email: string, now = Date.now()) {
  const address = email.trim().toLowerCase();
  const id = `email:${address}`;
  const hit = await cached(id, now);
  if (hit !== undefined) return hit;

  const query = new URLSearchParams({ email: address });
  if (process.env.POLAR_ORGANIZATION_ID) query.set("organization_id", process.env.POLAR_ORGANIZATION_ID);
  const { items } = (await polar(`/v1/customers/?${query}`)) as { items: { id: string; email: string }[] };

  let valid = false;
  for (const customer of items.filter((c) => c.email.toLowerCase() === address)) {
    const state = (await polar(`/v1/customers/${encodeURIComponent(customer.id)}/state`)) as { granted_benefits: { benefit_id: string }[] };
    valid = state.granted_benefits.some((g) => g.benefit_id === process.env.POLAR_PRO_BENEFIT_ID);
    if (valid) break;
  }

  await remember(id, valid, now);
  return valid;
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

// who owns a key, asked fresh each time: only called when someone links a key, which is rate limited
export async function keyOwner(key: string) {
  const res = await fetch(`${POLAR_API}/v1/license-keys/validate`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.POLAR_ACCESS_TOKEN}` },
    body: JSON.stringify({ key, organization_id: process.env.POLAR_ORGANIZATION_ID, benefit_id: process.env.POLAR_PRO_BENEFIT_ID }),
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (res.status !== 200) throw new Error(`polar validate failed: ${res.status}`);
  const body = (await res.json()) as { id: string; customer_id: string; status: string };
  return body.status === "granted" ? { id: body.id, customerId: body.customer_id } : null;
}

// a linked key is checked by polar's id for it, so the key itself is never stored; revoking, disabling or refunding it ends pro
export async function isKeyGranted(id: string, now = Date.now()) {
  const cacheId = `key-id:${id}`;
  const hit = await cached(cacheId, now);
  if (hit !== undefined) return hit;

  const res = await fetch(`${POLAR_API}/v1/license-keys/${encodeURIComponent(id)}`, {
    headers: { authorization: `Bearer ${process.env.POLAR_ACCESS_TOKEN}` },
    cache: "no-store",
  });
  if (res.status !== 200 && res.status !== 404) throw new Error(`polar license key failed: ${res.status}`);
  const key = res.status === 200 ? ((await res.json()) as { status: string; benefit_id: string; expires_at: string | null }) : null;
  const valid =
    !!key && key.status === "granted" && key.benefit_id === process.env.POLAR_PRO_BENEFIT_ID && (!key.expires_at || Date.parse(key.expires_at) > now);

  await remember(cacheId, valid, now);
  return valid;
}
