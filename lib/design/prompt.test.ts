import { describe, expect, it } from "vitest";
import { createNode } from "@/lib/design/node";
import { aiPrompt } from "@/lib/design/prompt";

describe("aiPrompt", () => {
  it("lists every page with its path and fences the code", () => {
    const pages = [createNode("page", { props: { name: "Home", path: "/" } }), createNode("page", { props: { name: "Pricing", path: "/pricing" } })];
    const prompt = aiPrompt(createNode("template", { slots: { pages } }), "export default function Site() {}\n");
    expect(prompt).toContain("- Home at /\n- Pricing at /pricing\n");
    expect(prompt).toContain("```tsx\nexport default function Site() {}\n```");
  });
});
