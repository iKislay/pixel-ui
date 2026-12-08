import { describe, expect, it } from "vitest";
import { chains, parsePage, type StudioSection } from "@/lib/studio";

const section = (id: string, entry: string, connect = false): StudioSection => ({
  id,
  entry,
  props: {},
  sounds: {},
  elements: [],
  connect,
});

const heroIntoCorridor = (from: string, to: string) => from === "hero" && to === "corridor";
const ids = (sections: StudioSection[]) => chains(sections, heroIntoCorridor).map((c) => c.map((s) => s.id));

describe("chains", () => {
  it("joins a connected section with one that can receive it", () => {
    expect(ids([section("a", "hero", true), section("b", "corridor")])).toEqual([["a", "b"]]);
  });

  it("stacks sections that were not connected", () => {
    expect(ids([section("a", "hero"), section("b", "corridor")])).toEqual([["a"], ["b"]]);
  });

  it("stacks a connection the next section cannot receive", () => {
    expect(ids([section("a", "hero", true), section("b", "blank")])).toEqual([["a"], ["b"]]);
  });

  it("ignores a connection on the last section", () => {
    expect(ids([section("a", "blank"), section("b", "hero", true)])).toEqual([["a"], ["b"]]);
  });
});

describe("parsePage", () => {
  const known = (entry: string) => entry !== "gone";

  it("keeps a valid page and clamps element positions", () => {
    const page = parsePage(
      [{ id: "s", entry: "blank", props: { a: 1 }, sounds: {}, connect: true, elements: [{ id: "e", entry: "button", props: {}, sounds: { press: "tap" }, x: 2, y: -1 }] }],
      known,
    );
    expect(page).toEqual([
      {
        id: "s",
        entry: "blank",
        props: { a: 1 },
        sounds: {},
        connect: true,
        elements: [{ id: "e", entry: "button", props: {}, sounds: { press: "tap" }, x: 1, y: 0 }],
      },
    ]);
  });

  it("drops unknown entries and malformed values", () => {
    const page = parsePage(
      [
        { id: "s", entry: "gone" },
        { id: "t", entry: "blank", props: { bad: {} }, sounds: { press: 3 }, elements: [{ id: "e", entry: "gone" }, "x"] },
        null,
      ],
      known,
    );
    expect(page).toEqual([{ id: "t", entry: "blank", props: {}, sounds: {}, connect: false, elements: [] }]);
  });

  it("returns an empty page for anything that is not a list", () => {
    expect(parsePage({ id: "s" }, known)).toEqual([]);
  });
});
