import { describe, expect, it } from "vitest";
import { parseDoc } from "@/lib/design/doc";
import { BACK } from "@/lib/design/interaction";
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

  it("sends the magic link on to the inbox and comes back from it", () => {
    const root = TEMPLATES.find((t) => t.id === "magic-link")!.make();
    const [signIn, inbox] = root.slots.pages;
    const send = all(signIn).find((n) => n.props.label === "Send magic link")!;
    expect(send.links).toMatchObject([{ trigger: "press", to: inbox.id }]);
    const back = all(inbox).find((n) => n.links.length)!;
    expect(back.links).toMatchObject([{ trigger: "press", to: BACK }]);
  });
});
