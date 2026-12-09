import { parseDoc, VERSION, type Doc } from "@/lib/design/doc";
import type { Node } from "@/lib/design/node";

// a whole site packed into a link: json, deflated, base64url; it lives after the # so it never reaches a server
const pipe = async (bytes: Uint8Array, stream: CompressionStream | DecompressionStream) =>
  new Uint8Array(await new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream)).arrayBuffer());

export async function pack(root: Node): Promise<string> {
  const bytes = await pipe(new TextEncoder().encode(JSON.stringify({ version: VERSION, root })), new CompressionStream("deflate-raw"));
  let text = "";
  bytes.forEach((b) => (text += String.fromCharCode(b)));
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// anything that is not a packed site comes back as an empty one, like any unreadable save
export async function unpack(code: string): Promise<Doc> {
  try {
    const text = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = Uint8Array.from(text, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(await pipe(bytes, new DecompressionStream("deflate-raw")));
    return parseDoc(JSON.parse(json));
  } catch {
    return parseDoc(null);
  }
}

export const SHARE_ID = /^[a-f0-9]{12}$/;

// stored links last a year; rate limits keep the store from filling up
export const SHARE_TTL = 365 * 24 * 3600;

const packedIn = (hash: string) => hash.match(/^#site=([\w-]+)$/)?.[1];
const storedIn = (search: string) => {
  const id = new URLSearchParams(search).get("s");
  return id && SHARE_ID.test(id) ? id : undefined;
};

export const isShared = (url: Location | URL) => !!(packedIn(url.hash) || storedIn(url.search));

// the site a link carries, packed after #site= or stored under ?s=; a missing one comes back empty
export async function sharedSite(url: Location | URL): Promise<Doc | null> {
  const code = packedIn(url.hash);
  if (code) return unpack(code);
  const id = storedIn(url.search);
  if (!id) return null;
  try {
    const res = await fetch(`/api/share/${id}`);
    return parseDoc(res.ok ? await res.json() : null);
  } catch {
    return parseDoc(null);
  }
}

// a short link when the store takes the site, else the whole site packed into the link
export async function shareLink(root: Node, origin: string): Promise<{ url: string; short: boolean }> {
  try {
    const res = await fetch("/api/share", { method: "POST", body: JSON.stringify({ root }) });
    const { id } = (await res.json()) as { id?: string };
    if (res.ok && id && SHARE_ID.test(id)) return { url: `${origin}/studio/play?s=${id}`, short: true };
  } catch {
    // the long link below always works
  }
  return { url: `${origin}/studio/play#site=${await pack(root)}`, short: false };
}
