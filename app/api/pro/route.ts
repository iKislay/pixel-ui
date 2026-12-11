import { headers } from "next/headers";
import { proStatus } from "@/lib/pro-status";

export async function GET() {
  return Response.json({ status: await proStatus(await headers()) }, { headers: { "cache-control": "private, no-store" } });
}
