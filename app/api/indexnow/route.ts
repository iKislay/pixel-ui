import sitemap from "@/app/sitemap";
import { SITE_URL } from "@/lib/site";

// public by design: IndexNow checks it against /476c0d7578c5a55f2af3f96c25ec7f64.txt
const KEY = "476c0d7578c5a55f2af3f96c25ec7f64";

// vercel cron calls this daily with the CRON_SECRET bearer, see vercel.json
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const urlList = sitemap().map((entry) => entry.url);
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: new URL(SITE_URL).host,
      key: KEY,
      keyLocation: `${SITE_URL}/${KEY}.txt`,
      urlList,
    }),
  });

  return Response.json({ submitted: urlList.length, status: res.status }, { status: res.ok ? 200 : 502 });
}
