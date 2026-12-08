import { describe, expect, it } from "vitest";
import { monthCells } from "@/components/ui/month-calendar";

describe("month calendar", () => {
  it("lays a month out in whole weeks starting on monday", () => {
    const december = monthCells(2026, 12);
    expect(december.length % 7).toBe(0);
    expect(december.slice(0, 2)).toEqual([null, 1]);
    expect(december.filter(Boolean)).toHaveLength(31);
    expect(monthCells(2028, 2).filter(Boolean)).toHaveLength(29);
  });
});
