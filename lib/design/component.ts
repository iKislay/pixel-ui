import { clone, find, insert, remove, update, walk, type Node } from "@/lib/design/node";
import { definition, isPart } from "@/lib/design/registry";

export const componentsOf = (root: Node) => root.slots.components ?? [];

// what every copy of a component shares; each copy keeps its own id, place and interactions
const shared = (n: Node) => [n.kind, n.props, n.slots, n.sounds];
const same = (a: Node, b: Node) => shared(a).every((v, i) => v === shared(b)[i]);

const adopt = (target: Node, source: Node): Node => ({
  ...target,
  kind: source.kind,
  props: source.props,
  sounds: source.sounds,
  slots: clone(source).slots,
});

// after an edit, whichever copy of a component changed passes its content to the main copy and every other copy
export function syncComponents(prev: Node, next: Node): Node {
  let out = next;
  for (const main of componentsOf(next)) {
    const members: Node[] = [];
    walk(out, (n) => (n.id === main.id || n.master === main.id) && members.push(n));
    const changed = members.find((n) => {
      const before = find(prev, n.id)?.node;
      return before && !same(before, n);
    });
    if (changed) for (const n of members) if (n !== changed) out = update(out, n.id, (t) => adopt(t, changed));
  }
  return out;
}

// turns a node into the first copy of a new component
export function makeComponent(root: Node, id: string): Node | null {
  const node = find(root, id)?.node;
  if (!node || node.master || !(definition(node.kind)?.level === "block" || isPart(definition(node.kind)?.level))) return null;
  const count = componentsOf(root).length + 1;
  const main = { ...clone(node), place: undefined, links: [], name: `${definition(node.kind)!.name} ${count}` };
  const next = insert(root, root.id, "components", count, main);
  return next && update(next, id, (n) => ({ ...n, master: main.id }));
}

// a fresh copy to place somewhere
export function copyOf(root: Node, id: string): Node | null {
  const main = componentsOf(root).find((c) => c.id === id);
  return main ? { ...clone(main), name: undefined, master: main.id } : null;
}

// a copy inside its own component would grow on every sync
export function nestsIn(root: Node, parentId: string, component: string) {
  const at = find(root, parentId);
  return !!at && [...at.path, at.node].some((n) => n.id === component || n.master === component);
}

export const detach = (root: Node, id: string) => update(root, id, (n) => ({ ...n, master: undefined }));

// deleting a component leaves its copies in place as plain nodes
export function removeComponent(root: Node, id: string): Node {
  let out = remove(root, id);
  walk(root, (n) => n.master === id && (out = detach(out, n.id)));
  return out;
}

// copies whose component is gone become plain nodes
export function dropOrphans(root: Node): Node {
  const mains = new Set(componentsOf(root).map((c) => c.id));
  let out = root;
  walk(root, (n) => !!n.master && !mains.has(n.master) && (out = detach(out, n.id)));
  return out;
}
