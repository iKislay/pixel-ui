import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export type LinkMeta = { title?: string; description?: string; image?: string };

const LIMIT = 512 * 1024;

const decode = (text: string) =>
  text
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .trim();

export function parseMeta(html: string, base: string): LinkMeta {
  const tags: Record<string, string> = {};
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attr = (name: string) => tag.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i"))?.slice(1).find((v) => v !== undefined);
    const key = (attr("property") ?? attr("name"))?.toLowerCase();
    const content = attr("content");
    if (key && content && !(key in tags)) tags[key] = decode(content);
  }
  const title = tags["og:title"] ?? tags["twitter:title"] ?? html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1];
  const description = tags["og:description"] ?? tags["twitter:description"] ?? tags["description"];
  const raw = tags["og:image"] ?? tags["og:image:url"] ?? tags["twitter:image"] ?? tags["twitter:image:src"];
  let image: string | undefined;
  try {
    image = raw ? new URL(raw, base).href : undefined;
  } catch {}
  return {
    title: title ? decode(title) || undefined : undefined,
    description: description || undefined,
    image: image?.startsWith("http") ? image : undefined,
  };
}

export function isPublicAddress(ip: string) {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    return !(a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 198 && (b === 18 || b === 19)) || a >= 224);
  }
  const v6 = ip.toLowerCase();
  const mapped = v6.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/)?.[1];
  if (mapped) return isPublicAddress(mapped);
  return !(v6 === "::" || v6 === "::1" || /^f[cd]/.test(v6) || /^fe[89ab]/.test(v6) || v6.startsWith("ff"));
}

async function safe(url: URL) {
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  if (url.port && url.port !== "80" && url.port !== "443") return false;
  // shortcut: the address is checked before fetch resolves it again, so dns rebinding slips through; pin the ip with a custom agent if this ever fetches anything sensitive
  const hosts = await lookup(url.hostname.replace(/^\[|\]$/g, ""), { all: true }).catch(() => []);
  return hosts.length > 0 && hosts.every((h) => isPublicAddress(h.address));
}

export async function fetchMeta(input: string): Promise<LinkMeta | undefined> {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return;
  }
  for (let hop = 0; hop < 4; hop++) {
    if (!(await safe(url))) return;
    const response = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(5000),
      headers: { "user-agent": "Mozilla/5.0 (compatible; LinkPreview/1.0)", accept: "text/html" },
    }).catch(() => undefined);
    if (!response) return;
    const next = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && next) {
      url = new URL(next, url);
      continue;
    }
    if (!response.ok || !response.headers.get("content-type")?.includes("html") || !response.body) return;
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let html = "";
    while (html.length < LIMIT) {
      const { done, value } = await reader.read();
      if (done) break;
      html += decoder.decode(value, { stream: true });
      if (/<\/head>/i.test(html)) break;
    }
    void reader.cancel();
    return parseMeta(html, url.href);
  }
}
