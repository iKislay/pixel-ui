import { describe, expect, it } from "vitest";
import { withProps } from "@/lib/live-usage";

describe("withProps", () => {
  it("adds props inline and replaces the same prop", () => {
    const code = `return <PosterSphere movement="hover" className="h-[640px] w-full" />`;
    expect(withProps(code, "PosterSphere", { movement: "drag", size: "lg", loop: true, count: 3 })).toBe(
      `return <PosterSphere className="h-[640px] w-full" movement="drag" size="lg" loop count={3} />`,
    );
  });

  it("follows a multi-line tag and skips nested braces", () => {
    const code = `<PricingCard\n  title="Plus"\n  action={<Button block>Go</Button>}\n/>`;
    expect(withProps(code, "PricingCard", { halo: "ocean" })).toBe(
      `<PricingCard\n  title="Plus"\n  action={<Button block>Go</Button>}\n  halo="ocean"\n/>`,
    );
  });

  it("targets the exact tag, replaces expressions and adds imports once", () => {
    const code = `import { Avatar } from "@/components/ui/pixel/avatar"\n\n<AvatarGroup><Avatar tone={a ? "x" : "y"}>`;
    expect(withProps(code, "Avatar", { tone: { jsx: "null" }, ring: false }, ['import { X } from "x"'])).toBe(
      `import { Avatar } from "@/components/ui/pixel/avatar"\nimport { X } from "x"\n\n<AvatarGroup><Avatar tone={null} ring={false}>`,
    );
  });

  it("leaves the code alone with nothing set", () => {
    expect(withProps("<A b />", "A", { c: undefined })).toBe("<A b />");
  });
});
