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
