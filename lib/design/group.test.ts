import { describe, expect, it } from "vitest";
import { group, groupable, ungroup } from "@/lib/design/group";
import { createNode, find, type Node } from "@/lib/design/node";

const at = (id: string, kind: string, x: number, y: number) => createNode(kind, { id, place: { x, y } });

function site(): Node {
  const page = createNode("page", {
    id: "p",
    slots: { background: [], blocks: [], items: [at("a", "button", 0.2, 0.2), at("b", "badge", 0.4, 0.4), at("c", "text", 0.8, 0.8)] },
  });
  return createNode("template", { id: "t", slots: { pages: [page], components: [] } });
}

describe("groups", () => {
  it("wraps picked items in one group where the first was, in tree order", () => {
    const { root, id } = group(site(), ["b", "a"])!;
    const items = find(root, "p")!.node.slots.items;
    expect(items.map((n) => n.id)).toEqual([id, "c"]);
    const g = find(root, id)!.node;
    expect(g.kind).toBe("group");
    expect(g.place!.x).toBeCloseTo(0.3);
    expect(g.place!.y).toBeCloseTo(0.3);
    expect(g.slots.items.map((n) => [n.id, n.place])).toEqual([
      ["a", undefined],
      ["b", undefined],
    ]);
  });

  it("puts a group's items back on its parent when ungrouped", () => {
    const { root, id } = group(site(), ["a", "b"])!;
    const back = ungroup(root, id)!;
    const items = find(back, "p")!.node.slots.items;
    expect(items.map((n) => n.id)).toEqual(["a", "b", "c"]);
    expect(items[0].place).toBeDefined();
  });

  it("groups only primitives", () => {
    const root = site();
    expect(groupable(root, ["a", "c"])).toBe(true);
    expect(groupable(root, ["p"])).toBe(false);
  });
});
