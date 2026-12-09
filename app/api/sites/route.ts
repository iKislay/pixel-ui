import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { parseSites } from "@/lib/design/sites";
import { hasRedis, redis, underLimit } from "@/lib/redis";

const MAX_BYTES = 1_000_000;
const MAX_SITES = 50;

// keyed by the verified email: sessions live in a cookie, so the user id is not stable across sign ins
async function owner() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user.emailVerified ? `sites:${session.user.email.trim().toLowerCase()}` : null;
}

export async function GET() {
  if (!hasRedis()) return Response.json({ error: "cloud save is off" }, { status: 503 });
  try {
    const key = await owner();
    if (!key) return Response.json({ error: "sign in to save to your account" }, { status: 401 });
    const flat = (await redis<string[]>("HGETALL", key)) ?? [];
    // one unreadable entry is dropped, never the whole list
    const values = flat.filter((_, i) => i % 2).map((v) => {
      try {
        return JSON.parse(v);
      } catch {
        return null;
      }
    });
    const sites = parseSites(JSON.stringify(values));
    return Response.json({ sites }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    console.error("sites not read", error);
    return Response.json({ error: "cloud save failed" }, { status: 500 });
  }
}

// a site with no pages left on it is removed, so clearing a site deletes it from the account too
export async function PUT(request: Request) {
  if (!hasRedis()) return Response.json({ error: "cloud save is off" }, { status: 503 });
  try {
    const key = await owner();
    if (!key) return Response.json({ error: "sign in to save to your account" }, { status: 401 });
    if (!(await underLimit(`rate:${key}`, 1000, 3600))) return Response.json({ error: "saving too often" }, { status: 429 });
    const text = await request.text();
    if (text.length > MAX_BYTES) return Response.json({ error: "site too big" }, { status: 413 });
    const [site] = parseSites(`[${JSON.stringify(JSON.parse(text))}]`);
    if (!site) return Response.json({ error: "not a site" }, { status: 400 });
    const empty = (site.root.slots.pages ?? []).every((p) => Object.values(p.slots).every((kids) => !kids.length));
    if (empty) {
      await redis("HDEL", key, site.root.id);
      return Response.json({ ok: true });
    }
    const known = await redis<number>("HEXISTS", key, site.root.id);
    if (!known && (await redis<number>("HLEN", key)) >= MAX_SITES) {
      return Response.json({ error: `your account holds ${MAX_SITES} sites at most` }, { status: 409 });
    }
    await redis("HSET", key, site.root.id, JSON.stringify(site));
    return Response.json({ ok: true });
  } catch (error) {
    console.error("site not saved", error);
    return Response.json({ error: "cloud save failed" }, { status: 500 });
  }
}

export const POST = PUT;
