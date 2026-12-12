import { readFile } from "node:fs/promises";
import path from "node:path";
import { headers } from "next/headers";
import { fetchProItem } from "@/lib/pro";
import { proStatus } from "@/lib/pro-status";
import registry from "@/registry.json";

const NAME = /^[a-z0-9][a-z0-9-]*$/;
const PRIVATE = { "cache-control": "private, no-store" };

async function proSource(name: string) {
  const status = await proStatus(await headers());
  if (status !== "yes") {
    const code = status === "out" ? 401 : status === "no" ? 403 : 503;
    return new Response("The source comes with Pro.", { status: code, headers: PRIVATE });
  }
  try {
    const res = await fetchProItem(name);
    if (res.status === 404) return new Response("Source not found.", { status: 404, headers: PRIVATE });
    if (!res.ok) throw new Error(`pro registry answered ${res.status}`);
    const item = (await res.json()) as { files: { content: string }[] };
    return new Response(item.files[0].content, {
      headers: { ...PRIVATE, "content-type": "text/plain; charset=utf-8" },
    });
  } catch (error) {
    console.error("pro source not fetched", error);
    return new Response("Unable to read source.", { status: 502, headers: PRIVATE });
  }
}

// Serves the raw source of a registry component, e.g. /api/source?name=folder-component
export async function GET(request: Request) {
  const name = new URL(request.url).searchParams.get("name");
  if (!name) return new Response("Missing 'name' query.", { status: 400 });

  const item = registry.items.find((entry) => entry.name === name);
  // whatever the free registry does not list can only be pro
  if (!item && NAME.test(name)) return proSource(name);

  const file = item?.files?.[0]?.path;
  if (!file) return new Response("Source not found.", { status: 404 });

  try {
    const code = await readFile(path.join(process.cwd(), file), "utf8");
    return new Response(code, {
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  } catch {
    return new Response("Unable to read source.", { status: 500 });
  }
}
