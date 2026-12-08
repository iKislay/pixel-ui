import { describe, expect, it } from "vitest";
import { runs } from "@/lib/design/markup";

describe("caption markup", () => {
  it("turns brackets into links and double stars into bold", () => {
    expect(runs("Agree to the [Terms] and **you**.")).toEqual([
      { text: "Agree to the " },
      { text: "Terms", as: "link" },
      { text: " and " },
      { text: "you", as: "bold" },
      { text: "." },
    ]);
  });

  it("leaves unmatched or empty marks as plain text", () => {
    expect(runs("a [b and ** c []")).toEqual([{ text: "a [b and ** c []" }]);
    expect(runs("")).toEqual([]);
  });
});
