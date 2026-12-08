import { describe, expect, it } from "vitest";
import { parsePage, reverse, withoutSection, type StudioLink, type StudioSection } from "@/lib/studio";

const link = (id: string, to: string, trigger = "press"): StudioLink => ({
  id,
  trigger,
  to,
  transition: "dissolve",
  duration: 400,
  easing: "ease-out",
  delay: 0,
});

const section = (id: string, extra: Partial<StudioSection> = {}): StudioSection => ({
  id,
  entry: "blank",
  name: "",
  props: {},
  sounds: {},
  links: [],
  elements: [],
  ...extra,
});

describe("parsePage", () => {
  const known = (entry: string) => entry !== "gone";

  it("keeps a valid page and clamps positions and timings", () => {
    const page = parsePage(
      [
        {
          id: "s",
          entry: "blank",
          name: "Sign in",
          props: { a: 1 },
          sounds: {},
          elements: [
            {
              id: "e",
              entry: "otp-input",
              props: {},
              sounds: { success: "pop" },
              links: [{ id: "l", trigger: "success", to: "t", transition: "push-left", duration: 9000, easing: "spring", delay: -5 }],
              x: 2,
              y: -1,
            },
          ],
        },
        { id: "t", entry: "blank" },
      ],
      known,
    );
    expect(page[0]).toEqual({
      id: "s",
      entry: "blank",
      name: "Sign in",
      props: { a: 1 },
      sounds: {},
      links: [],
      elements: [
        {
          id: "e",
          entry: "otp-input",
          props: {},
          sounds: { success: "pop" },
          links: [{ id: "l", trigger: "success", to: "t", transition: "push-left", duration: 3000, easing: "spring", delay: 0 }],
          x: 1,
          y: 0,
        },
      ],
    });
  });

  it("drops unknown entries, malformed values and links to missing screens", () => {
    const page = parsePage(
      [
        { id: "s", entry: "gone" },
        {
          id: "t",
          entry: "blank",
          props: { bad: {} },
          sounds: { press: 3 },
          links: [{ id: "a", trigger: "after-delay", to: "s" }, { id: "b", trigger: "after-delay", to: "back", transition: "warp" }, "x"],
          elements: [{ id: "e", entry: "gone" }, "x"],
        },
        null,
      ],
      known,
    );
    expect(page).toEqual([section("t", { links: [link("b", "back", "after-delay")] })]);
  });

  it("turns an old connected hand-off into a fly-through link", () => {
    const page = parsePage([{ id: "a", entry: "hero", connect: true }, { id: "b", entry: "corridor" }], known);
    expect(page[0].links).toEqual([
      { id: "a-exit", trigger: "exit", to: "b", transition: "fly-through", duration: 1000, easing: "ease-in-out", delay: 0 },
    ]);
  });

  it("returns an empty page for anything that is not a list", () => {
    expect(parsePage({ id: "s" }, known)).toEqual([]);
  });
});

describe("withoutSection", () => {
  it("removes the screen and every link that led to it", () => {
    const page = [
      section("a", { links: [link("1", "b"), link("2", "back")], elements: [{ ...section("e"), x: 0, y: 0, links: [link("3", "b")] }] }),
      section("b"),
    ];
    const [a, ...rest] = withoutSection(page, "b");
    expect(rest).toEqual([]);
    expect(a.links.map((l) => l.id)).toEqual(["2"]);
    expect(a.elements[0].links).toEqual([]);
  });
});

describe("reverse", () => {
  it("plays a directional transition the other way and fades a fly-through", () => {
    expect(reverse("push-left")).toBe("push-right");
    expect(reverse("zoom-in")).toBe("zoom-out");
    expect(reverse("fly-through")).toBe("dissolve");
    expect(reverse("dissolve")).toBe("dissolve");
  });
});
