import type { Node } from "@/lib/design/node";

// the frame each size is designed and previewed at
export const SIZES = {
  desktop: { w: 1440, h: 900 },
  tablet: { w: 820, h: 1180 },
  phone: { w: 390, h: 844 },
} as const;
export type Size = keyof typeof SIZES;
export type Smaller = Exclude<Size, "desktop">;

export const sizeFor = (width: number): Size => (width < 600 ? "phone" : width < 1100 ? "tablet" : "desktop");

const CASCADE: Record<Size, Smaller[]> = { desktop: [], tablet: ["tablet"], phone: ["tablet", "phone"] };

// a node as it lays out at a size: what tablet changes holds on phone too, unless phone changes it again
export function atSize(node: Node, size: Size): Node {
  let out = node;
  for (const s of CASCADE[size]) {
    const o = node.at?.[s];
    if (!o) continue;
    if (o.place) out = { ...out, place: o.place };
    if (o.hidden !== undefined) out = { ...out, props: { ...out.props, hidden: o.hidden } };
  }
  return out;
}

// an edit made while designing a smaller size lands on that size only
export const override = (node: Node, size: Smaller, patch: { place?: { x: number; y: number }; hidden?: boolean }): Node => ({
  ...node,
  at: { ...node.at, [size]: { ...node.at?.[size], ...patch } },
});

export const reset = (node: Node, size: Smaller): Node => {
  const at = { ...node.at };
  delete at[size];
  return { ...node, at };
};
