import { describe, expect, it } from "vitest";
import { cleanRef } from "@/lib/pro";

describe("cleanRef", () => {
  it("keeps a plain affiliate handle, lowercased", () => {
    expect(cleanRef(" Kislay_Dev ")).toBe("kislay_dev");
  });

  it("drops anything that is not a short handle", () => {
    expect(cleanRef(null)).toBeNull();
    expect(cleanRef("")).toBeNull();
    expect(cleanRef("a b")).toBeNull();
    expect(cleanRef("<script>")).toBeNull();
    expect(cleanRef("x".repeat(33))).toBeNull();
  });
});
