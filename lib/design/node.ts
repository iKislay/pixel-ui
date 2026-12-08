import type { Interaction } from "@/lib/design/interaction";
import { accepts, defaults, definition, slotOf, specificity, triggers, type Value } from "@/lib/design/registry";

export type Node = {
  id: string;
  kind: string;
  props: Record<string, Value>;
  slots: Record<string, Node[]>;
  // event name to sound name
  sounds: Record<string, string>;
  links: Interaction[];
  // fractions of the parent, only for children of a free slot
  place?: { x: number; y: number };
  // the component this node is a copy of; its content follows every other copy
  master?: string;
  // a component's own name, only on its main copy
  name?: string;
  // smaller screens can move or hide it; each size builds on the one above
  at?: Partial<Record<"tablet" | "phone", { place?: { x: number; y: number }; hidden?: boolean }>>;
};

export const uid = () => Math.random().toString(36).slice(2, 10);

export function createNode(kind: string, init: Partial<Omit<Node, "kind">> = {}): Node {
  const d = definition(kind);
  return {
    id: uid(),
    kind,
    props: {},
    sounds: {},
    links: [],
    ...init,
    slots: { ...Object.fromEntries((d?.slots ?? []).map((s) => [s.name, []])), ...init.slots },
  };
}

// how a slot lays out right now, since some flowing slots go free on a prop
export function slotLayout(node: Node, name: string) {
  const slot = definition(node.kind)?.slots.find((s) => s.name === name);
  if (!slot) return undefined;
  return slot.freeWhen && resolved(node)[slot.freeWhen.prop] === slot.freeWhen.value ? "free" : slot.layout;
}

// a fresh node with whatever its definition starts it with, all the way down
export function build(kind: string, props: Record<string, Value> = {}): Node {
  const starter = definition(kind)?.starter ?? {};
  const slots = Object.fromEntries(Object.entries(starter).map(([slot, kids]) => [slot, kids.map((k) => build(k.kind, k.props))]));
  return createNode(kind, { props, slots });
}

// the props a node renders with: its own values over its definition's defaults
export const resolved = (node: Node) => {
  const d = definition(node.kind);
  return { ...(d ? defaults(d) : {}), ...node.props };
};

export type Found = { node: Node; parent?: Node; slot?: string; index: number; path: Node[] };

export function find(root: Node, id: string, path: Node[] = []): Found | undefined {
  if (root.id === id) return { node: root, parent: path.at(-1), index: 0, path };
  for (const [slot, children] of Object.entries(root.slots)) {
    for (let i = 0; i < children.length; i++) {
      if (children[i].id === id) return { node: children[i], parent: root, slot, index: i, path: [...path, root] };
      const deeper = find(children[i], id, [...path, root]);
      if (deeper) return deeper;
    }
  }
}

export function walk(root: Node, fn: (node: Node, parent?: Node, slot?: string) => void, parent?: Node, slot?: string) {
  fn(root, parent, slot);
  for (const [name, children] of Object.entries(root.slots)) children.forEach((c) => walk(c, fn, root, name));
}

export const ids = (root: Node) => {
  const out = new Set<string>();
  walk(root, (n) => out.add(n.id));
  return out;
};

const mapSlots = (node: Node, fn: (children: Node[], slot: string) => Node[]): Node => ({
  ...node,
  slots: Object.fromEntries(Object.entries(node.slots).map(([slot, children]) => [slot, fn(children, slot)])),
});

// unchanged branches keep their identity, so react only re-renders what moved
export function update(root: Node, id: string, fn: (node: Node) => Node): Node {
  if (root.id === id) return fn(root);
  let changed = false;
  const next = mapSlots(root, (children) =>
    children.map((c) => {
      const u = update(c, id, fn);
      if (u !== c) changed = true;
      return u;
    }),
  );
  return changed ? next : root;
}

const strip = (root: Node, gone: Set<string>): Node => {
  const links = root.links.filter((l) => !gone.has(l.to));
  return mapSlots({ ...root, links: links.length === root.links.length ? root.links : links }, (children) =>
    children.map((c) => strip(c, gone)),
  );
};

// removing a node also removes every interaction that led into it
export function remove(root: Node, id: string): Node {
  const found = find(root, id);
  if (!found?.parent) return root;
  const gone = ids(found.node);
  const pruned = update(root, found.parent.id, (p) => ({
    ...p,
    slots: { ...p.slots, [found.slot!]: p.slots[found.slot!].filter((c) => c.id !== id) },
  }));
  return strip(pruned, gone);
}

export function canInsert(root: Node, parentId: string, slot: string, kind: string, moving?: string) {
  const parent = find(root, parentId)?.node;
  const def = parent && slotOf(parent.kind, slot);
  if (!parent || !def || !accepts(def, kind)) return false;
  const others = (parent.slots[slot] ?? []).filter((c) => c.id !== moving);
  return def.max === undefined || others.length < def.max;
}

// null when the slot does not take this kind or is full
export function insert(root: Node, parentId: string, slot: string, index: number, child: Node): Node | null {
  if (!canInsert(root, parentId, slot, child.kind)) return null;
  return update(root, parentId, (p) => {
    const list = [...(p.slots[slot] ?? [])];
    list.splice(Math.max(0, Math.min(index, list.length)), 0, child);
    return { ...p, slots: { ...p.slots, [slot]: list } };
  });
}

export function move(root: Node, id: string, parentId: string, slot: string, index: number): Node | null {
  const found = find(root, id);
  if (!found?.parent || ids(found.node).has(parentId)) return null;
  if (!canInsert(root, parentId, slot, found.node.kind, id)) return null;
  // the index is read against the list without the moving node
  const sameList = found.parent.id === parentId && found.slot === slot;
  const at = sameList && found.index < index ? index - 1 : index;
  const without = update(root, found.parent.id, (p) => ({
    ...p,
    slots: { ...p.slots, [found.slot!]: p.slots[found.slot!].filter((c) => c.id !== id) },
  }));
  return insert(without, parentId, slot, at, found.node);
}

// a copy with fresh ids all the way down; links that pointed inside the copy follow it
export function clone(node: Node): Node {
  const fresh = new Map<string, string>();
  walk(node, (n) => fresh.set(n.id, uid()));
  const copy = (n: Node): Node =>
    mapSlots(
      { ...n, id: fresh.get(n.id)!, links: n.links.map((l) => ({ ...l, id: uid(), to: fresh.get(l.to) ?? l.to })) },
      (children) => children.map(copy),
    );
  return copy(node);
}

// another style of the same family: shared props, sounds and interactions carry over
export function swapKind(node: Node, kind: string): Node {
  const d = definition(kind);
  if (!d) return node;
  const names = new Set(d.props.map((p) => p.name));
  const events = triggers(d);
  const slots = Object.fromEntries(
    d.slots.map((slot) => [slot.name, (node.slots[slot.name] ?? []).filter((c) => accepts(slot, c.kind)).slice(0, slot.max)]),
  );
  return {
    ...createNode(kind, { id: node.id, place: node.place, master: node.master, slots }),
    props: Object.fromEntries(Object.entries(node.props).filter(([k]) => names.has(k))),
    sounds: Object.fromEntries(Object.entries(node.sounds).filter(([e]) => events.includes(e))),
    links: node.links.map((l) => (events.includes(l.trigger) ? l : { ...l, trigger: events[0] ?? l.trigger })),
  };
}

export type Spot = { parent: string; slot: string; index: number };

// the most specific slot of a node that can still take this kind
function bestSlot(root: Node, node: Node, kind: string, skip?: string): Spot | null {
  const slot = (definition(node.kind)?.slots ?? [])
    .filter((s) => s.name !== skip && !s.internal && canInsert(root, node.id, s.name, kind))
    .sort((a, b) => specificity(a, kind) - specificity(b, kind))[0];
  return slot ? { parent: node.id, slot: slot.name, index: node.slots[slot.name]?.length ?? 0 } : null;
}

// where a dropped kind lands: inside the node under the pointer, else beside it, else elsewhere in its parent, climbing until something takes it
export function dropSpot(root: Node, overId: string, kind: string): Spot | null {
  let at = find(root, overId);
  if (!at) return null;
  const inside = bestSlot(root, at.node, kind);
  if (inside) return inside;
  while (at?.parent && at.slot) {
    if (canInsert(root, at.parent.id, at.slot, kind)) return { parent: at.parent.id, slot: at.slot, index: at.index + 1 };
    const other = bestSlot(root, at.parent, kind, at.slot);
    if (other) return other;
    at = find(root, at.parent.id);
  }
  return null;
}
