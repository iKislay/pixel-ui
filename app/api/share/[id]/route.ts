import { and, eq, gt } from "drizzle-orm";
import { db } from "@/lib/db";
import { share } from "@/lib/db/schema";
import { SHARE_ID } from "@/lib/design/share";

export async function GET(_request: Request, ctx: RouteContext<"/api/share/[id]">) {
  const { id } = await ctx.params;
  if (!SHARE_ID.test(id)) return Response.json({ error: "not found" }, { status: 404 });
  try {
    const [row] = await db.select({ doc: share.doc }).from(share).where(and(eq(share.id, id), gt(share.expiresAt, new Date())));
    if (!row) return Response.json({ error: "not found" }, { status: 404 });
    // a share never changes once made
    return Response.json(row.doc, { headers: { "cache-control": "public, max-age=86400, immutable" } });
  } catch (error) {
    console.error("share not read", error);
    return Response.json({ error: "share failed" }, { status: 500 });
  }
}
