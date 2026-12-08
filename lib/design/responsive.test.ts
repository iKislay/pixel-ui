import { describe, expect, it } from "vitest";
import { parseDoc } from "@/lib/design/doc";
import { createNode, find } from "@/lib/design/node";
import { atSize, override, reset, sizeFor } from "@/lib/design/responsive";

const chip = () => createNode("badge", { id: "b", place: { x: 0.9, y: 0.1 } });

describe("responsive", () => {
  it("reads a size from a width", () => {
    expect([sizeFor(390), sizeFor(820), sizeFor(1440)]).toEqual(["phone", "tablet", "desktop"]);
  });

  it("lets tablet changes reach phone unless phone has its own", () => {
    const n = override(chip(), "tablet", { place: { x: 0.5, y: 0.2 }, hidden: true });
    expect(atSize(n, "desktop").place).toEqual({ x: 0.9, y: 0.1 });
    expect(atSize(n, "phone").place).toEqual({ x: 0.5, y: 0.2 });
    const p = override(n, "phone", { hidden: false });
    expect(atSize(p, "phone").props.hidden).toBe(false);
    expect(atSize(p, "tablet").props.hidden).toBe(true);
  });

  it("goes back to the bigger design after a reset", () => {
    const n = reset(override(chip(), "phone", { place: { x: 0, y: 0 } }), "phone");
    expect(atSize(n, "phone").place).toEqual({ x: 0.9, y: 0.1 });
  });

  it("keeps size changes through a save and load", () => {
    const item = override(chip(), "phone", { place: { x: 2, y: 0.4 }, hidden: true });
    const page = createNode("page", { slots: { background: [], blocks: [], items: [item] } });
    const root = createNode("template", { slots: { pages: [page], components: [] } });
    const loaded = parseDoc(JSON.parse(JSON.stringify({ version: 3, root }))).root;
    expect(find(loaded, "b")!.node.at).toEqual({ phone: { place: { x: 1, y: 0.4 }, hidden: true } });
  });
});
