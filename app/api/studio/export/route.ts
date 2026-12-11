import { headers } from "next/headers";
import { parseDoc, VERSION } from "@/lib/design/doc";
import { exportCode } from "@/lib/design/export";
import { aiPrompt } from "@/lib/design/prompt";
import { proStatus } from "@/lib/pro-status";

const MAX_BYTES = 1_000_000;
const PRIVATE = { "cache-control": "private, no-store" };

// the code is built here, not in the browser, so the pro check cannot be skipped from devtools
export async function POST(request: Request) {
  const status = await proStatus(await headers());
  if (status !== "yes") {
    const code = status === "out" ? 401 : status === "no" ? 403 : 503;
    return Response.json({ status }, { status: code, headers: PRIVATE });
  }
  const text = await request.text();
  if (text.length > MAX_BYTES) return Response.json({ error: "site too big" }, { status: 413, headers: PRIVATE });
  let root;
  try {
    root = parseDoc({ version: VERSION, root: (JSON.parse(text) as { root?: unknown }).root }).root;
  } catch {
    return Response.json({ error: "not a site" }, { status: 400, headers: PRIVATE });
  }
  const code = exportCode(root, true) ?? "";
  return Response.json({ code, prompt: aiPrompt(root, code) }, { headers: PRIVATE });
}
