import { lt } from "drizzle-orm";
import { db } from "@/lib/db";
import { share } from "@/lib/db/schema";
import { parseDoc, VERSION } from "@/lib/design/doc";
import { SHARE_TTL } from "@/lib/design/share";
import { clientIp, hasRedis, underLimit } from "@/lib/redis";

const MAX_BYTES = 1_000_000;

// stores a shared site under a short id; the studio falls back to a long link when this says no
export async function POST(request: Request) {
  try {
    if (hasRedis() && !(await underLimit(`rate:share:${clientIp(request)}`, 30, 3600))) {
      return Response.json({ error: "too many links, try again later" }, { status: 429 });
    }
    const text = await request.text();
    if (text.length > MAX_BYTES) return Response.json({ error: "site too big" }, { status: 413 });
    const raw = JSON.parse(text) as { root?: unknown };
    // stored only as the sanitizer rebuilt it, never as sent
    const doc = parseDoc({ version: VERSION, root: raw.root });
    const id = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
    const now = Date.now();
    await db.insert(share).values({ id, doc, expiresAt: new Date(now + SHARE_TTL * 1000) });
    // expired shares go as new ones arrive, so the table needs no scheduled cleanup
    await db.delete(share).where(lt(share.expiresAt, new Date(now)));
    return Response.json({ id });
  } catch (error) {
    console.error("share not stored", error);
    return Response.json({ error: "share failed" }, { status: 500 });
  }
}
