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
    const [inbox, , , sent, , compose] = TEMPLATES.find((t) => t.id === "email")!.make().slots.pages;
    const parts = all(inbox);
    expect(parts.find((n) => n.props.label === "Compose email")!.links).toMatchObject([{ action: "overlay", to: compose.id }]);
    expect(parts.find((n) => n.props.label === "Sent")!.links).toMatchObject([{ to: sent.id, oneWay: true }]);
  });
});
