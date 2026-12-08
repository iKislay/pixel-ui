import { describe, expect, it } from "vitest";
import { componentsOf, copyOf, dropOrphans, makeComponent, nestsIn, removeComponent, syncComponents } from "@/lib/design/component";
import { parseDoc } from "@/lib/design/doc";
import { build, createNode, find, insert, update, type Node } from "@/lib/design/node";

const site = () => {
  const card = build("card");
  const page = createNode("page", { slots: { blocks: [], background: [], items: [{ ...card, place: { x: 0.5, y: 0.5 } }] } });
  return { root: createNode("template", { slots: { pages: [page], components: [] } }), page, card };
};

const setTitle = (root: Node, id: string, title: string) => update(root, id, (n) => ({ ...n, props: { ...n.props, title } }));

describe("components", () => {
  it("makes a main copy and marks the original as a copy of it", () => {
    const { root, card } = site();
    const next = makeComponent(root, card.id)!;
    const [main] = componentsOf(next);
    expect(main.kind).toBe("card");
    expect(main.place).toBeUndefined();
    expect(find(next, card.id)!.node.master).toBe(main.id);
  });

  it("passes an edit on one copy to the main copy and the other copies", () => {
    const { root, page, card } = site();
    let r = makeComponent(root, card.id)!;
    const main = componentsOf(r)[0];
    const second = copyOf(r, main.id)!;
    r = insert(r, page.id, "items", 1, { ...second, place: { x: 0.2, y: 0.2 } })!;
    const edited = syncComponents(r, setTitle(r, second.id, "Pro plan"));
    expect(find(edited, card.id)!.node.props.title).toBe("Pro plan");
    expect(find(edited, main.id)!.node.props.title).toBe("Pro plan");
    // each copy keeps its own spot
    expect(find(edited, card.id)!.node.place).toEqual({ x: 0.5, y: 0.5 });
  });

  it("does not sync a copy that only moved", () => {
    const { root, card } = site();
    const r = makeComponent(root, card.id)!;
    const moved = update(r, card.id, (n) => ({ ...n, place: { x: 0.1, y: 0.1 } }));
    expect(syncComponents(r, moved)).toBe(moved);
  });

  it("leaves copies as plain nodes when their component is deleted", () => {
    const { root, card } = site();
    const r = makeComponent(root, card.id)!;
    const gone = removeComponent(r, componentsOf(r)[0].id);
    expect(componentsOf(gone)).toHaveLength(0);
    expect(find(gone, card.id)!.node.master).toBeUndefined();
    expect(dropOrphans(update(r, r.id, (t) => ({ ...t, slots: { ...t.slots, components: [] } })))).toEqual(
      update(gone, gone.id, (t) => t),
    );
  });

  it("knows when a spot sits inside a copy of the same component", () => {
    const { root, page, card } = site();
    const r = makeComponent(root, card.id)!;
    const main = componentsOf(r)[0].id;
    expect(nestsIn(r, card.id, main)).toBe(true);
    expect(nestsIn(r, page.id, main)).toBe(false);
  });

  it("keeps copies linked through a save and load", () => {
    const { root, card } = site();
    const r = makeComponent(root, card.id)!;
    const loaded = parseDoc(JSON.parse(JSON.stringify({ version: 3, root: r }))).root;
    expect(find(loaded, card.id)!.node.master).toBe(componentsOf(loaded)[0].id);
    expect(componentsOf(loaded)[0].name).toBe("Card 1");
  });
});
