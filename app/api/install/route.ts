import { installContents } from "@/lib/install-contents";
import pro from "@pro/registry.json";
import free from "@/registry.json";

// names only, for both registries: what an install adds is worth knowing before buying
export function GET(request: Request) {
  const contents = installContents(new URL(request.url).searchParams.get("name") ?? "", [...free.items, ...pro.items]);
  return contents
    ? Response.json(contents, { headers: { "cache-control": "public, max-age=300" } })
    : new Response("Not found.", { status: 404 });
}
