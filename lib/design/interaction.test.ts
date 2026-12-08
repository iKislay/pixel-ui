import { describe, expect, it } from "vitest";
import { BACK, parseInteractions, twoWay } from "@/lib/design/interaction";

const base = { id: "a", trigger: "exit", to: "b", transition: "fly-through", duration: 1000, easing: "ease-in-out", delay: 0 };

describe("two-way links", () => {
  it("leads back by default and keeps one way when saved", () => {
    const [both, one, junk] = parseInteractions([base, { ...base, oneWay: true }, { ...base, oneWay: "yes" }]);
    expect(twoWay(both)).toBe(true);
    expect(twoWay(one)).toBe(false);
    expect(junk.oneWay).toBeUndefined();
  });

  it("never applies to back or element actions", () => {
    const [back, show] = parseInteractions([{ ...base, to: BACK }, { ...base, action: "show" }]);
    expect(twoWay(back)).toBe(false);
    expect(twoWay(show)).toBe(false);
  });
});
