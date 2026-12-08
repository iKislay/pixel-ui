export type StudioValue = string | number | boolean;

export type StudioItem = {
  id: string;
  entry: string;
  props: Record<string, StudioValue>;
  sounds: Record<string, string>;
};

// x and y are fractions of the section, so a layout keeps its shape at any width
export type StudioElement = StudioItem & { x: number; y: number };

export type StudioSection = StudioItem & { elements: StudioElement[]; connect: boolean };

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export function chains(sections: StudioSection[], canConnect: (from: string, to: string) => boolean) {
  const out: StudioSection[][] = [];
  sections.forEach((s, i) => {
    const prev = sections[i - 1];
    if (prev?.connect && canConnect(prev.entry, s.entry)) out[out.length - 1].push(s);
    else out.push([s]);
  });
  return out;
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
    ? { id: v.id, entry: v.entry, props: values(v.props), sounds: names(v.sounds) }
    : null;

// saved pages come from localStorage, so anything malformed or no longer in the catalog is dropped
export function parsePage(raw: unknown, known: (entry: string) => boolean): StudioSection[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((s) => {
    const base = isRecord(s) ? item(s, known) : null;
    if (!base || !isRecord(s)) return [];
    const elements = (Array.isArray(s.elements) ? s.elements : []).flatMap((e) => {
      const el = isRecord(e) ? item(e, known) : null;
      if (!el || !isRecord(e)) return [];
      return [{ ...el, x: clamp01(Number(e.x) || 0), y: clamp01(Number(e.y) || 0) }];
    });
    return [{ ...base, elements, connect: s.connect === true }];
  });
}
