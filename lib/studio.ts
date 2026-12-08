import { parseInteractions, type Interaction } from "@/lib/design/interaction";

export type StudioValue = string | number | boolean;

export { BACK, EASINGS, TRANSITIONS, reverse } from "@/lib/design/interaction";
export type { Easing as StudioEasing, Transition as StudioTransition } from "@/lib/design/interaction";
export type StudioLink = Interaction;

export type StudioItem = {
  id: string;
  entry: string;
  props: Record<string, StudioValue>;
  sounds: Record<string, string>;
  links: StudioLink[];
};

// x and y are fractions of the screen, so a layout keeps its shape at any size
export type StudioElement = StudioItem & { x: number; y: number };

export type StudioSection = StudioItem & { name: string; elements: StudioElement[] };

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export const linksOf = (sections: StudioSection[]) =>
  sections.flatMap((s) => [
    ...s.links.map((link) => ({ link, section: s, source: s as StudioItem })),
    ...s.elements.flatMap((el) => el.links.map((link) => ({ link, section: s, source: el as StudioItem }))),
  ]);

// removing a screen also removes every link that led to it
export function withoutSection(sections: StudioSection[], id: string) {
  const keep = (links: StudioLink[]) => links.filter((l) => l.to !== id);
  return sections
    .filter((s) => s.id !== id)
    .map((s) => ({ ...s, links: keep(s.links), elements: s.elements.map((e) => ({ ...e, links: keep(e.links) })) }));
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

const values = (v: unknown) =>
  Object.fromEntries(
    Object.entries(isRecord(v) ? v : {}).filter(([, x]) => ["string", "number", "boolean"].includes(typeof x)),
  ) as Record<string, StudioValue>;

const names = (v: unknown) =>
  Object.fromEntries(Object.entries(isRecord(v) ? v : {}).filter(([, x]) => typeof x === "string")) as Record<
    string,
    string
  >;

const item = (v: Record<string, unknown>, known: (entry: string) => boolean): StudioItem | null =>
  typeof v.id === "string" && typeof v.entry === "string" && known(v.entry)
    ? { id: v.id, entry: v.entry, props: values(v.props), sounds: names(v.sounds), links: parseInteractions(v.links) }
    : null;

// saved pages come from localStorage, so anything malformed or no longer in the catalog is dropped
export function parsePage(raw: unknown, known: (entry: string) => boolean): StudioSection[] {
  if (!Array.isArray(raw)) return [];
  const parsed = raw.flatMap((s) => {
    const base = isRecord(s) ? item(s, known) : null;
    if (!base || !isRecord(s)) return [];
    const elements = (Array.isArray(s.elements) ? s.elements : []).flatMap((e) => {
      const el = isRecord(e) ? item(e, known) : null;
      if (!el || !isRecord(e)) return [];
      return [{ ...el, x: clamp01(Number(e.x) || 0), y: clamp01(Number(e.y) || 0) }];
    });
    const section: StudioSection = { ...base, name: typeof s.name === "string" ? s.name : "", elements };
    return [{ section, connect: s.connect === true }];
  });

  const ids = new Set(parsed.map((p) => p.section.id));
  const live = (l: StudioLink[]) => l.filter((link) => link.to === "back" || ids.has(link.to));

  return parsed.map(({ section, connect }, i) => {
    const next = parsed[i + 1]?.section;
    // pages saved before links existed marked a hand-off with connect
    const handOff: StudioLink[] =
      connect && next && !section.links.some((l) => l.trigger === "exit")
        ? [{ id: `${section.id}-exit`, trigger: "exit", to: next.id, transition: "fly-through", duration: 1000, easing: "ease-in-out", delay: 0 }]
        : [];
    return {
      ...section,
      links: [...live(section.links), ...handOff],
      elements: section.elements.map((e) => ({ ...e, links: live(e.links) })),
    };
  });
}
