import { describe, expect, it } from "vitest";
import { snap } from "@/lib/design/snap";

const frame = { x: 0, y: 0, w: 1000, h: 800 };

describe("snap", () => {
  it("pulls a near center onto the frame's center line", () => {
    const r = snap({ x: 447, y: 100, w: 100, h: 40 }, frame, [], 6);
    expect(r.x).toBe(450);
    expect(r.guides).toContainEqual({ x1: 500, y1: 0, x2: 500, y2: 800 });
  });

  it("leaves a box alone when nothing is close", () => {
    const r = snap({ x: 230, y: 333, w: 100, h: 40 }, frame, [], 6);
    expect(r).toEqual({ x: 230, y: 333, guides: [] });
  });

  it("lines up with a sibling's edge", () => {
    const r = snap({ x: 203, y: 500, w: 50, h: 50 }, frame, [{ x: 200, y: 100, w: 80, h: 30 }], 6);
    expect(r.x).toBe(200);
  });

  it("repeats the gap between two neighbours in a row", () => {
    const a = { x: 100, y: 300, w: 100, h: 50 };
    const b = { x: 300, y: 300, w: 100, h: 50 };
    const r = snap({ x: 497, y: 310, w: 100, h: 50 }, { ...frame, w: 1300 }, [a, b], 6);
    expect(r.x).toBe(500);
    expect(r.guides).toContainEqual({ x1: 400, y1: 310 + 25, x2: 500, y2: 335 });
  });
});
