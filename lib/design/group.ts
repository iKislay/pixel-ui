import { canInsert, createNode, dropSpot, find, insert, move, update, walk, type Node } from "@/lib/design/node";
import { definition, isPart } from "@/lib/design/registry";

// only the outermost of the picked nodes move, in the order they appear in the tree
function outermost(root: Node, ids: string[]) {
  const picked = new Set(ids);
  const out: Node[] = [];
  walk(root, (n) => {
    if (!picked.has(n.id)) return;
    const path = find(root, n.id)?.path ?? [];
    if (!path.some((p) => picked.has(p.id))) out.push(n);
  });
  return out;
}

export const groupable = (root: Node, ids: string[]) =>
  ids.length > 0 && outermost(root, ids).every((n) => isPart(definition(n.kind)?.level));

// wraps the picked items in a new group that sits where the first of them was
export function group(root: Node, ids: string[]): { root: Node; id: string } | null {
  const items = outermost(root, ids);
  if (!items.length || !groupable(root, ids)) return null;
  const first = find(root, items[0].id)!;
  const places = items.map((n) => n.place).filter((p): p is NonNullable<typeof p> => !!p);
  const g = createNode("group", {
    ...(places.length
      ? { place: { x: places.reduce((s, p) => s + p.x, 0) / places.length, y: places.reduce((s, p) => s + p.y, 0) / places.length } }
      : {}),
  });
  const spot =
    first.parent && first.slot && canInsert(root, first.parent.id, first.slot, "group")
      ? { parent: first.parent.id, slot: first.slot, index: first.index }
      : dropSpot(root, first.parent?.id ?? root.id, "group");
  if (!spot) return null;
  let next = insert(root, spot.parent, spot.slot, spot.index, g);
  for (const [i, n] of items.entries()) {
    next = next && move(next, n.id, g.id, "items", i);
    // a grouped item flows inside the group until the group itself goes free
    next = next && update(next, n.id, (x) => ({ ...x, place: undefined, at: undefined }));
  }
  return next ? { root: next, id: g.id } : null;
}

// puts a group's items back where the group was and removes it
export function ungroup(root: Node, id: string): Node | null {
  const at = find(root, id);
  if (!at?.parent || !at.slot || at.node.kind !== "group") return null;
  let next: Node | null = root;
  const kids = at.node.slots.items ?? [];
  kids.forEach((kid, i) => {
    next = next && move(next, kid.id, at.parent!.id, at.slot!, at.index + 1 + i);
    if (next && at.node.place)
      next = update(next, kid.id, (n) => ({ ...n, place: { x: Math.min(1, at.node.place!.x + i * 0.03), y: Math.min(1, at.node.place!.y + i * 0.05) } }));
  });
  if (!next) return null;
  const done: Node = next;
  return update(done, at.parent.id, (p) => ({ ...p, slots: { ...p.slots, [at.slot!]: p.slots[at.slot!].filter((c) => c.id !== id) } }));
}
