import { and, count, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { site } from "@/lib/db/schema";
import { parseSites } from "@/lib/design/sites";
import { hasRedis, underLimit } from "@/lib/redis";

const MAX_BYTES = 1_000_000;
const MAX_SITES = 50;

async function owner() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user.id ?? null;
}

export async function GET() {
  try {
    const userId = await owner();
    if (!userId) return Response.json({ error: "sign in to save to your account" }, { status: 401 });
    const rows = await db.select({ doc: site.doc }).from(site).where(eq(site.userId, userId));
    // read back through the sanitizer, which drops an unreadable entry rather than the whole list
    const sites = parseSites(JSON.stringify(rows.map((r) => r.doc)));
    return Response.json({ sites }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    console.error("sites not read", error);
    return Response.json({ error: "cloud save failed" }, { status: 500 });
  }
}

// a site with no pages left on it is removed, so clearing a site deletes it from the account too
export async function PUT(request: Request) {
  try {
    const userId = await owner();
    if (!userId) return Response.json({ error: "sign in to save to your account" }, { status: 401 });
    if (hasRedis() && !(await underLimit(`rate:sites:${userId}`, 1000, 3600))) return Response.json({ error: "saving too often" }, { status: 429 });
    const text = await request.text();
    if (text.length > MAX_BYTES) return Response.json({ error: "site too big" }, { status: 413 });
    const [parsed] = parseSites(`[${JSON.stringify(JSON.parse(text))}]`);
    if (!parsed) return Response.json({ error: "not a site" }, { status: 400 });
    const mine = and(eq(site.userId, userId), eq(site.id, parsed.root.id));
    const empty = (parsed.root.slots.pages ?? []).every((p) => Object.values(p.slots).every((kids) => !kids.length));
    if (empty) {
      await db.delete(site).where(mine);
      return Response.json({ ok: true });
    }
    const [known] = await db.select({ id: site.id }).from(site).where(mine);
    if (!known) {
      const [{ total }] = await db.select({ total: count() }).from(site).where(eq(site.userId, userId));
      if (total >= MAX_SITES) return Response.json({ error: `your account holds ${MAX_SITES} sites at most` }, { status: 409 });
    }
    await db
      .insert(site)
      .values({ userId, id: parsed.root.id, doc: parsed })
      .onConflictDoUpdate({ target: [site.userId, site.id], set: { doc: parsed, updatedAt: new Date() } });
    return Response.json({ ok: true });
  } catch (error) {
    console.error("site not saved", error);
    return Response.json({ error: "cloud save failed" }, { status: 500 });
  }
}

export const POST = PUT;
