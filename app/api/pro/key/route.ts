import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { proKey } from "@/lib/pro";
import { hasRedis, underLimit } from "@/lib/redis";

const PRIVATE = { "cache-control": "private, no-store" };

export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return Response.json({ error: "Sign in first." }, { status: 401, headers: PRIVATE });
    // every call asks polar fresh, so one account cannot spend the store's rate limit
    if (hasRedis() && !(await underLimit(`rate:key:${session.user.id}`, 30, 3600))) {
      return Response.json({ error: "Too many tries. Wait an hour." }, { status: 429, headers: PRIVATE });
    }
    const key = await proKey(session.user);
    if (!key) return Response.json({ error: "This account does not have Pro." }, { status: 404, headers: PRIVATE });
    return Response.json({ key }, { headers: PRIVATE });
  } catch (error) {
    console.error("license key not fetched", error);
    return Response.json({ error: "Could not reach the store. Try again." }, { status: 502, headers: PRIVATE });
  }
}
