import { BACK, parseInteractions } from "@/lib/design/interaction";
import { createNode, uid, walk, type Node } from "@/lib/design/node";
import { accepts, definition, type Value } from "@/lib/design/registry";
import { parsePage, type StudioElement, type StudioSection } from "@/lib/design/legacy";

export const VERSION = 3;

export type Doc = { version: typeof VERSION; root: Node };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

const values = (v: unknown) =>
  Object.fromEntries(
    Object.entries(isRecord(v) ? v : {}).filter(([, x]) => ["string", "number", "boolean"].includes(typeof x)),
  ) as Record<string, Value>;

const names = (v: unknown) =>
  Object.fromEntries(Object.entries(isRecord(v) ? v : {}).filter(([, x]) => typeof x === "string")) as Record<string, string>;

export function emptyDoc(): Doc {
  const page = createNode("page", { props: { name: "Home", path: "/" } });
  return { version: VERSION, root: createNode("template", { slots: { pages: [page] } }) };
}

// anything read from storage is rebuilt against the registry: unknown kinds and children a slot cannot take are dropped
// "free" children always have a place, "maybe" keep one only if they were saved with it
function sanitize(raw: unknown, free: "free" | "maybe" | false): Node | null {
  if (!isRecord(raw) || typeof raw.id !== "string" || typeof raw.kind !== "string") return null;
  const d = definition(raw.kind);
  if (!d) return null;
  const rawSlots = isRecord(raw.slots) ? raw.slots : {};
  const slots = Object.fromEntries(
    d.slots.map((slot) => {
      const list = Array.isArray(rawSlots[slot.name]) ? (rawSlots[slot.name] as unknown[]) : [];
      const kids = list
        .map((c) => sanitize(c, slot.layout === "free" ? "free" : slot.freeWhen ? "maybe" : false))
        .filter((c): c is Node => !!c && accepts(slot, c.kind))
        .slice(0, slot.max);
      return [slot.name, kids];
    }),
  );
  const place = isRecord(raw.place) ? raw.place : {};
  return {
    id: raw.id,
    kind: raw.kind,
    props: values(raw.props),
    slots,
    sounds: names(raw.sounds),
    links: parseInteractions(raw.links),
    ...(free === "free" || (free === "maybe" && isRecord(raw.place))
      ? { place: { x: clamp01(Number(place.x) || 0.5), y: clamp01(Number(place.y) || 0.5) } }
      : {}),
  };
}

// interactions may only lead to pages that still exist
function pruneLinks(root: Node): Node {
  const pages = new Set<string>();
  walk(root, (n) => definition(n.kind)?.level === "page" && pages.add(n.id));
  const fix = (n: Node): Node => ({
    ...n,
    links: n.links.filter((l) => l.to === BACK || pages.has(l.to)),
    slots: Object.fromEntries(Object.entries(n.slots).map(([k, v]) => [k, v.map(fix)])),
  });
  return fix(root);
}

const BACKGROUNDS = ["ascii-jellyfish", "ascii-butterflies"];
const LEGACY = new Set(["blank", "comic-glitch-text"]);

function fromElement(e: StudioElement): Node {
  const base = { id: e.id, sounds: e.sounds, links: e.links, place: { x: e.x, y: e.y } };
  if (e.entry !== "comic-glitch-text") return createNode(e.entry, { ...base, props: e.props });
  return createNode("text", { ...base, props: { content: String(e.props.text ?? "Pixel perfect"), effect: "glitch" } });
}

// version 2 kept a flat list of screens, each one section with loose elements on it; each screen becomes a page
export function fromV2(sections: StudioSection[]): Node {
  const pages = sections.map((s) => {
    const items = s.elements.map(fromElement);
    const onPage = s.links.filter((l) => l.trigger === "after-delay");
    const onBlock = s.links.filter((l) => l.trigger !== "after-delay");
    const canvas = (nodes: Node[]) => createNode("canvas", { slots: { background: [], items: nodes } });
    const isBackdrop = s.entry === "blank" || BACKGROUNDS.includes(s.entry);
    const background = BACKGROUNDS.includes(s.entry)
      ? createNode(s.entry, { props: s.props })
      : createNode("surface", { props: { fill: String(s.props.surface ?? "plain") } });
    const blocks = isBackdrop
      ? [canvas(items)]
      : [createNode(s.entry, { props: s.props, sounds: s.sounds, links: onBlock }), ...(items.length ? [canvas(items)] : [])];
    return createNode("page", {
      id: s.id,
      props: { name: s.name || definition(s.entry)?.name || "Page", path: "/" },
      links: onPage,
      slots: { background: isBackdrop ? [background] : [], blocks },
    });
  });
  return createNode("template", { slots: { pages } });
}

export function parseDoc(raw: unknown): Doc {
  if (isRecord(raw) && raw.version === VERSION) {
    const root = sanitize(raw.root, false);
    if (root && root.kind === "template") return { version: VERSION, root: pruneLinks(dedupe(root)) };
  }
  if (Array.isArray(raw)) {
    const sections = parsePage(raw, (id) => !!definition(id) || LEGACY.has(id));
    if (sections.length) return { version: VERSION, root: pruneLinks(dedupe(fromV2(sections))) };
  }
  return emptyDoc();
}

// ids must be unique across the tree or selection and links break; a duplicate is renamed
export function dedupe(root: Node): Node {
  const seen = new Set<string>();
  const fix = (n: Node): Node => {
    const id = seen.has(n.id) ? uid() : n.id;
    seen.add(id);
    return { ...n, id, slots: Object.fromEntries(Object.entries(n.slots).map(([k, v]) => [k, v.map(fix)])) };
  };
  return fix(root);
}
