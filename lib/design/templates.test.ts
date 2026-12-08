import { describe, expect, it } from "vitest";
import { parseDoc } from "@/lib/design/doc";
import { walk, type Node } from "@/lib/design/node";
import { definition } from "@/lib/design/registry";
import { TEMPLATES } from "@/lib/design/templates";

const all = (root: Node) => {
  const out: Node[] = [];
  walk(root, (n) => out.push(n));
  return out;
};

const email = () => TEMPLATES.find((t) => t.id === "email")!.make().slots.pages;

describe("templates", () => {
  it("builds every template into a site that survives a save untouched", () => {
    for (const t of TEMPLATES) {
      const root = t.make();
      expect(parseDoc(JSON.parse(JSON.stringify({ version: 3, root }))).root, t.id).toEqual(JSON.parse(JSON.stringify(root)));
    }
  });

  it("only uses kinds the registry knows", () => {
    for (const t of TEMPLATES) for (const n of all(t.make())) expect(definition(n.kind), `${t.id} ${n.kind}`).toBeDefined();
  });

  it("opens compose over the inbox and moves to sent for good", () => {
    const pages = email();
    const named = (name: string) => pages.find((p) => p.props.name === name)!;
    const parts = all(pages[0]);
    expect(pages[0].props.path).toBe("/");
    expect(parts.find((n) => n.props.label === "Compose email")!.links).toMatchObject([{ action: "overlay", to: named("Compose").id }]);
    expect(parts.find((n) => n.props.label === "Sent")!.links).toMatchObject([{ to: named("Sent").id, oneWay: true }]);
  });

  it("gives every page its own path and a way in", () => {
    const pages = email();
    expect(new Set(pages.map((p) => p.props.path)).size).toBe(pages.length);
    const reached = new Set(pages.flatMap((p) => all(p).flatMap((n) => n.links.map((l) => l.to))));
    expect(pages.slice(1).filter((p) => !reached.has(p.id)).map((p) => p.props.name)).toEqual([]);
  });
});
