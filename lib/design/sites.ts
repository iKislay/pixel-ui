import { parseDoc, VERSION } from "@/lib/design/doc";
import { uid, type Node } from "@/lib/design/node";

// the sites set aside on this device; the open one lives in STORE
export const SITES = "pixel-ui:studio:sites";

export type Site = { root: Node; saved: number };

export const siteName = (root: Node) => String(root.props.name || "Untitled");

// each one is checked like any other save; an unreadable one is dropped, never the whole list
export function parseSites(raw: string | null): Site[] {
  try {
    const list: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(list)) return [];
    return list.flatMap((s) => {
      if (typeof s !== "object" || !s || !("root" in s)) return [];
      const root = parseDoc({ version: VERSION, root: s.root }).root;
      const saved = "saved" in s && typeof s.saved === "number" ? s.saved : 0;
      return [{ root, saved }];
    });
  } catch {
    return [];
  }
}

// a site goes to the top of the list, replacing an older copy of itself
export const shelve = (sites: Site[], root: Node, now = Date.now()): Site[] => [
  { root, saved: now },
  ...sites.filter((s) => s.root.id !== root.id),
];

// opening another version of the open site keeps this one as a copy, so neither overwrites the other
export const setAside = (root: Node, next: Node): Node =>
  next.id === root.id ? { ...root, id: uid(), props: { ...root.props, name: `${siteName(root)} copy` } } : root;

// sites from the account join the list when they are new here or newer than the copy here; the open one is left to the caller
export function mergeCloud(local: Site[], cloud: Site[], openId: string): Site[] {
  const here = new Map(local.map((s) => [s.root.id, s]));
  for (const s of cloud) {
    if (s.root.id === openId) continue;
    const mine = here.get(s.root.id);
    if (!mine || s.saved > mine.saved) here.set(s.root.id, s);
  }
  return [...here.values()].sort((a, b) => b.saved - a.saved);
}
