import { hasRedis, redis } from "@/lib/redis";
import { SHARE_ID } from "@/lib/design/share";

export async function GET(_request: Request, ctx: RouteContext<"/api/share/[id]">) {
  const { id } = await ctx.params;
  if (!hasRedis() || !SHARE_ID.test(id)) return Response.json({ error: "not found" }, { status: 404 });
  try {
    const doc = await redis<string | null>("GET", `share:${id}`);
    if (!doc) return Response.json({ error: "not found" }, { status: 404 });
    // a share never changes once made
    return new Response(doc, { headers: { "content-type": "application/json", "cache-control": "public, max-age=86400, immutable" } });
  } catch (error) {
    console.error("share not read", error);
    return Response.json({ error: "share failed" }, { status: 500 });
  }
}
