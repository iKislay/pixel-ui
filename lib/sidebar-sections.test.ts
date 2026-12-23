import { expect, test } from "vitest";
import { stepSection } from "./sidebar-sections";

const ids = ["a", "b", "c"];

test("scrolling moves one section over, skips hand-collapsed ones and stops at the ends", () => {
  expect(stepSection(ids, "a", 1, {})).toBe("b");
  expect(stepSection(ids, "c", -1, {})).toBe("b");
  expect(stepSection(ids, "a", 1, { b: false })).toBe("c");
  expect(stepSection(ids, "a", 1, { b: true })).toBe("b");
  expect(stepSection(ids, "c", 1, {})).toBeUndefined();
  expect(stepSection(ids, "a", -1, {})).toBeUndefined();
});
