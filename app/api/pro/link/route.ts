import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { isBlocked, recordFailure, retryAfter } from "@/lib/pro";
import { linkLicense } from "@/lib/pro-account";
import { clientIp, hasRedis, underLimit } from "@/lib/redis";

export async function POST(request: Request) {
  const ip = clientIp(request);
  if (isBlocked(ip)) {
    return Response.json({ error: "Too many tries. Wait a few minutes." }, { status: 429, headers: { "retry-after": String(retryAfter(ip)) } });
  }
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Sign in with Google first." }, { status: 401 });
  try {
    // the memory block above is per server; this one holds across every server for the account
    if (hasRedis() && !(await underLimit(`rate:link:${session.user.id}`, 10, 3600))) {
      return Response.json({ error: "Too many tries. Wait an hour." }, { status: 429 });
    }
    const { key } = (await request.json()) as { key?: unknown };
    if (typeof key !== "string" || key.trim().length < 8 || key.length > 200) {
      recordFailure(ip);
      return Response.json({ error: "That does not look like a license key." }, { status: 400 });
    }
    const result = await linkLicense(session.user.id, key.trim());
    if (result === "invalid") {
      recordFailure(ip);
      return Response.json({ error: "Polar does not know that key, or it was revoked." }, { status: 400 });
    }
    if (result === "taken") return Response.json({ error: "That key is already linked to another account." }, { status: 409 });
    return Response.json({ ok: true });
  } catch (error) {
    console.error("license not linked", error);
    return Response.json({ error: "Could not reach the store. Try again." }, { status: 502 });
  }
}
