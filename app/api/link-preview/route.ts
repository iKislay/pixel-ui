import { fetchMeta } from "@/lib/link-meta";

export async function GET(request: Request) {
  const url = new URL(request.url).searchParams.get("url");
  if (!url) return Response.json({ error: "Missing 'url' query." }, { status: 400 });
  const meta = await fetchMeta(url);
  if (!meta) return Response.json({ error: "No preview." }, { status: 404, headers: { "cache-control": "public, s-maxage=3600" } });
  return Response.json(meta, { headers: { "cache-control": "public, max-age=3600, s-maxage=86400" } });
}
