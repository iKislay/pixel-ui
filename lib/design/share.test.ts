import { describe, expect, it } from "vitest";
import { createNode } from "@/lib/design/node";
import { isShared, pack, sharedSite, unpack } from "@/lib/design/share";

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

  it("reads a site from a packed link and knows a stored one by its id", async () => {
    const root = createNode("template", { props: { name: "Mine" }, slots: { pages: [createNode("page", { props: { name: "Home", path: "/" } })] } });
    const packed = new URL(`https://x.dev/studio/play#site=${await pack(root)}`);
    expect(isShared(packed)).toBe(true);
    expect((await sharedSite(packed))?.root.props.name).toBe("Mine");
    expect(isShared(new URL("https://x.dev/studio/play?s=0123456789ab"))).toBe(true);
    expect(isShared(new URL("https://x.dev/studio/play?s=../../etc"))).toBe(false);
    expect(await sharedSite(new URL("https://x.dev/studio/play"))).toBeNull();
  });
});
