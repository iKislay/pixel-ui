import { describe, expect, it } from "vitest";
import { createNode } from "@/lib/design/node";
import { pack, unpack } from "@/lib/design/share";

describe("share links", () => {
  it("packs a site into url-safe text and back", async () => {
    const page = createNode("page", { props: { name: "Home", path: "/" } });
    const root = createNode("template", { props: { name: "Mine", accent: "#ff0066" }, slots: { pages: [page], components: [] } });
    const code = await pack(root);
    expect(code).toMatch(/^[A-Za-z0-9_-]+$/);
    expect((await unpack(code)).root).toEqual(root);
  });

  it("opens an empty site from a broken link", async () => {
    expect((await unpack("not a site")).root.slots.pages).toHaveLength(1);
  });
});
