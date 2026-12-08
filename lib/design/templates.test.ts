import { describe, expect, it } from "vitest";
import { parseDoc } from "@/lib/design/doc";
import { TEMPLATES } from "@/lib/design/templates";

describe("templates", () => {
  it("builds every template into a site that survives a save untouched", () => {
    for (const t of TEMPLATES) {
      const root = t.make();
      expect(parseDoc(JSON.parse(JSON.stringify({ version: 3, root }))).root, t.id).toEqual(JSON.parse(JSON.stringify(root)));
    }
  });
});
