import { describe, expect, it } from "vitest";
import { emptyDoc, parseDoc, VERSION } from "@/lib/design/doc";
import type { Interaction } from "@/lib/design/interaction";
import { build, slotLayout, canInsert, clone, createNode, dropSpot, find, insert, move, remove, swapKind, type Node } from "@/lib/design/node";
import { accepts, DEFINITIONS, definition, family, FAMILIES, TEXT_STYLE_IDS, TEXT_STYLE_LABELS, triggers } from "@/lib/design/registry";

const link = (id: string, to: string, trigger = "press"): Interaction => ({
  id,
  trigger,
  to,
  transition: "dissolve",
  duration: 400,
  easing: "ease-out",
  delay: 0,
});

// template > two pages; the first holds a card whose title is a text and whose action is a button
function site() {
  const title = createNode("text", { id: "title" });
  const cta = createNode("button", { id: "cta", props: { label: "Go" }, links: [link("l1", "p2")] });
  const card = createNode("card", { id: "card", slots: { title: [title], body: [], actions: [cta] } });
  const section = createNode("section", { id: "sec", slots: { background: [], content: [card] } });
  const p1 = createNode("page", { id: "p1", slots: { background: [], blocks: [section] } });
  const p2 = createNode("page", { id: "p2" });
  return createNode("template", { id: "t", slots: { pages: [p1, p2] } });
}

describe("registry", () => {
  it("gives every kind a unique id and a level", () => {
    const kinds = DEFINITIONS.map((d) => d.kind);
    expect(new Set(kinds).size).toBe(kinds.length);
  });

  it("names every family and every text style, so a new one cannot ship unlabelled", () => {
    for (const d of DEFINITIONS) if (d.family) expect(FAMILIES[d.family], d.kind).toBeDefined();
    for (const id of TEXT_STYLE_IDS) expect(TEXT_STYLE_LABELS[id], id).toBeDefined();
  });

  it("groups button styles into one family", () => {
    expect(family("button").map((d) => d.kind)).toEqual(["button", "metal-button", "passkey-button", "provider-button", "resend-timer", "icon-tile"]);
  });

  it("offers tap on primitives and after-delay on pages", () => {
    expect(triggers(definition("otp-input")!)).toEqual(["success", "error", "tap"]);
    expect(triggers(definition("page")!)).toEqual(["after-delay"]);
  });
});

describe("starters", () => {
  it("builds a card with a title, a line and a button, all in slots that take them", () => {
    const card = build("card");
    expect(card.slots.title.map((n) => n.kind)).toEqual(["text"]);
    expect(card.slots.actions[0].props.label).toBe("Upgrade");
  });

  it("nests starters, so a section's row arrives with its buttons", () => {
    const row = build("section").slots.content[2];
    expect(row.slots.items.map((n) => n.kind)).toEqual(["button", "button"]);
  });

  it("only starts kinds in slots that accept them", () => {
    for (const d of DEFINITIONS)
      for (const [slot, kids] of Object.entries(d.starter ?? {}))
        for (const k of kids) expect(accepts(d.slots.find((s) => s.name === slot)!, k.kind), `${d.kind}.${slot} takes ${k.kind}`).toBe(true);
  });
});

describe("tree", () => {
  it("only puts a node where its slot takes that kind", () => {
    const root = site();
    expect(canInsert(root, "card", "actions", "metal-button")).toBe(true);
    expect(canInsert(root, "card", "actions", "slider")).toBe(false);
    expect(canInsert(root, "card", "title", "text")).toBe(false);
    expect(insert(root, "p1", "blocks", 0, createNode("button"))).toBeNull();
  });

  it("inserts a block and leaves untouched branches as they were", () => {
    const root = site();
    const next = insert(root, "p1", "blocks", 0, createNode("canvas", { id: "c" }))!;
    expect(find(next, "p1")!.node.slots.blocks.map((b) => b.id)).toEqual(["c", "sec"]);
    expect(find(next, "p2")!.node).toBe(find(root, "p2")!.node);
  });

  it("moves within a list by the index the reader sees", () => {
    const two = insert(site(), "p1", "blocks", 1, createNode("canvas", { id: "c" }))!;
    const moved = move(two, "sec", "p1", "blocks", 2)!;
    expect(find(moved, "p1")!.node.slots.blocks.map((b) => b.id)).toEqual(["c", "sec"]);
  });

  it("refuses to move a node into itself", () => {
    expect(move(site(), "sec", "card", "body", 0)).toBeNull();
  });

  it("removing a page removes every interaction that led to it", () => {
    const next = remove(site(), "p2");
    expect(find(next, "cta")!.node.links).toEqual([]);
  });

  it("clones with fresh ids and keeps links that point outside", () => {
    const copy = clone(find(site(), "card")!.node);
    expect(copy.id).not.toBe("card");
    expect(copy.slots.actions[0].links[0].to).toBe("p2");
    expect(copy.slots.actions[0].links[0].id).not.toBe("l1");
  });

  it("drops into the node under the pointer, beside it, or up the tree", () => {
    const root = site();
    expect(dropSpot(root, "card", "metal-button")).toEqual({ parent: "card", slot: "actions", index: 1 });
    expect(dropSpot(root, "title", "text")).toEqual({ parent: "card", slot: "body", index: 0 });
    expect(dropSpot(root, "cta", "canvas")).toEqual({ parent: "p1", slot: "blocks", index: 1 });
    // a page takes anything else straight onto itself, so nothing gets wrapped in a block
    expect(dropSpot(root, "p2", "slider")).toEqual({ parent: "p2", slot: "items", index: 0 });
    expect(dropSpot(root, "p2", "ascii-jellyfish")).toEqual({ parent: "p2", slot: "background", index: 0 });
  });

  it("lets a section's content go free while its layout says so", () => {
    const section = build("section");
    expect(slotLayout(section, "content")).toBe("stack");
    expect(slotLayout({ ...section, props: { layout: "free" } }, "content")).toBe("free");
    expect(slotLayout(build("canvas"), "items")).toBe("free");
  });

  it("swaps a style within a family, keeping what still fits", () => {
    const button = createNode("button", { props: { label: "Hi", variant: "ghost" }, sounds: { press: "tap" }, links: [link("l", "p2")] });
    const metal = swapKind(button, "metal-button");
    expect(metal.props).toEqual({ label: "Hi" });
    expect(metal.sounds).toEqual({ press: "tap" });
    expect(metal.links[0].trigger).toBe("press");
    const passkey = swapKind(button, "passkey-button");
    expect(passkey.links[0].trigger).toBe("scanning");
  });
});

describe("doc", () => {
  it("round-trips through storage", () => {
    const doc = { version: VERSION, root: site() };
    expect(parseDoc(JSON.parse(JSON.stringify(doc)))).toEqual(doc);
  });

  it("drops unknown kinds, children a slot cannot take, and links to missing pages", () => {
    const raw = {
      version: VERSION,
      root: {
        id: "t",
        kind: "template",
        slots: {
          pages: [
            {
              id: "p",
              kind: "page",
              links: [link("a", "gone", "after-delay"), link("b", "back", "after-delay")],
              slots: { blocks: [{ id: "x", kind: "nope" }, { id: "b", kind: "button" }, { id: "c", kind: "canvas", slots: { items: [{ id: "s", kind: "slider", place: { x: 4 } }] } }] },
            },
          ],
        },
      },
    };
    const page = parseDoc(raw).root.slots.pages[0];
    expect(page.links.map((l) => l.id)).toEqual(["b"]);
    expect(page.slots.blocks.map((b) => b.id)).toEqual(["c"]);
    expect(page.slots.blocks[0].slots.items[0].place).toEqual({ x: 1, y: 0.5 });
  });

  it("keeps a place in a section that can go free only if one was saved", () => {
    const raw = {
      version: VERSION,
      root: {
        id: "t",
        kind: "template",
        slots: {
          pages: [
            {
              id: "p",
              kind: "page",
              slots: { blocks: [{ id: "s", kind: "section", slots: { content: [{ id: "a", kind: "button" }, { id: "b", kind: "button", place: { x: 0.2, y: 0.3 } }] } }] },
            },
          ],
        },
      },
    };
    const [a, b] = parseDoc(raw).root.slots.pages[0].slots.blocks[0].slots.content;
    expect(a.place).toBeUndefined();
    expect(b.place).toEqual({ x: 0.2, y: 0.3 });
  });

  it("keeps element actions only while their element exists", () => {
    const shake = { ...link("s", "cta", "error"), action: "shake" as const };
    const lost = { ...link("h", "nowhere", "press"), action: "hide" as const };
    const close = { ...link("c", "", "press"), action: "close" as const };
    const root = site();
    root.slots.pages[0].links = [shake, lost, close];
    const page = parseDoc(JSON.parse(JSON.stringify({ version: VERSION, root }))).root.slots.pages[0];
    expect(page.links.map((l) => [l.id, l.action])).toEqual([
      ["s", "shake"],
      ["c", "close"],
    ]);
  });

  it("starts fresh from anything it cannot read", () => {
    expect(parseDoc("junk").root.slots.pages).toHaveLength(1);
    expect(emptyDoc().version).toBe(VERSION);
  });
});

describe("migrating saved studio pages", () => {
  const v2 = [
    {
      id: "hero",
      entry: "dimension-hero",
      name: "",
      props: { headline: "Hi" },
      sounds: { exit: "whoosh" },
      links: [link("fly", "corr", "exit")],
      elements: [],
    },
    { id: "corr", entry: "gallery-corridor", name: "", props: {}, sounds: {}, links: [], elements: [] },
    {
      id: "sign",
      entry: "blank",
      name: "Sign in",
      props: { surface: "card" },
      sounds: {},
      links: [link("wait", "hero", "after-delay")],
      elements: [
        { id: "otp", entry: "otp-input", props: {}, sounds: {}, links: [link("ok", "corr", "success")], x: 0.5, y: 0.4 },
        { id: "glitch", entry: "comic-glitch-text", props: { text: "Hey" }, sounds: {}, links: [], x: 0.5, y: 0.2 },
      ],
    },
    { id: "jelly", entry: "ascii-jellyfish", name: "", props: { count: 2 }, sounds: {}, links: [], elements: [] },
  ];

  const pages = () => parseDoc(v2).root.slots.pages;
  const kinds = (nodes: Node[]) => nodes.map((n) => n.kind);

  it("turns each screen into a page with the same id, so links still land", () => {
    expect(pages().map((p) => p.id)).toEqual(["hero", "corr", "sign", "jelly"]);
  });

  it("keeps a section as a block with its sounds and hand-off", () => {
    const hero = pages()[0].slots.blocks[0];
    expect(hero.kind).toBe("dimension-hero");
    expect(hero.sounds).toEqual({ exit: "whoosh" });
    expect(hero.links[0].to).toBe("corr");
  });

  it("puts loose elements straight on the page, with no fill behind a blank screen", () => {
    const sign = pages()[2];
    expect(sign.props.name).toBe("Sign in");
    expect(sign.links[0].trigger).toBe("after-delay");
    expect(sign.slots.background).toEqual([]);
    expect(sign.slots.blocks).toEqual([]);
    const items = sign.slots.items;
    expect(kinds(items)).toEqual(["otp-input", "text"]);
    expect(items[0].place).toEqual({ x: 0.5, y: 0.4 });
    expect(items[1].props).toEqual({ content: "Hey", effect: "glitch" });
  });

  it("makes an ambient screen a page background", () => {
    const jelly = pages()[3];
    expect(kinds(jelly.slots.background)).toEqual(["ascii-jellyfish"]);
    expect(jelly.slots.background[0].props).toEqual({ count: 2 });
  });
});
