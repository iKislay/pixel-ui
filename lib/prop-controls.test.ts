import { describe, expect, it } from "vitest";
import { propChoices, propFallback, propValue, sidebarProps, type ComponentProp } from "@/lib/components";

const prop = (p: Partial<ComponentProp>): ComponentProp => ({ name: "x", type: "string", description: "", ...p });

describe("prop controls", () => {
  it("reads choices from a string union, a boolean and explicit options", () => {
    expect(propChoices(prop({ type: '"a" | "b" | "c"' }))).toEqual(["a", "b", "c"]);
    expect(propChoices(prop({ type: "boolean" }))).toEqual(["on", "off"]);
    expect(propChoices(prop({ type: "string", options: ["1", "2"] }))).toEqual(["1", "2"]);
  });

  it("gives no control to open types or swatches", () => {
    expect(propChoices(prop({ type: "string" }))).toBeUndefined();
    expect(propChoices(prop({ type: '"a" | string' }))).toBeUndefined();
    expect(propChoices(prop({ type: '"a" | "b"', control: "swatch" }))).toBeUndefined();
  });

  it("starts at the documented default", () => {
    expect(propFallback(prop({ type: '"a" | "b"', default: '"b"' }), ["a", "b"])).toBe("b");
    expect(propFallback(prop({ type: '"a" | "b"' }), ["a", "b"])).toBe("a");
    expect(propFallback(prop({ type: "boolean", default: "true" }), ["on", "off"])).toBe("on");
    expect(propFallback(prop({ type: "boolean" }), ["on", "off"])).toBe("off");
  });

  it("hands the demo real values", () => {
    expect(propValue(prop({ type: "boolean" }), "on")).toBe(true);
    expect(propValue(prop({ type: "number" }), "1.5")).toBe(1.5);
    expect(propValue(prop({ type: '"a" | "b"' }), "a")).toBe("a");
  });

  it("gives ranges, text fields and actions their own controls", () => {
    const props = [
      prop({ name: "speed", type: "number", default: "1", range: [0, 4, 0.5] }),
      prop({ name: "title", type: "string", control: "text" }),
      prop({ name: "className", type: "string" }),
      prop({ name: "open", type: "boolean", control: "none" }),
    ];
    const replay = prop({ name: "replay", type: "string", control: "action", options: ["Replay"] });
    expect(sidebarProps({ name: "", href: "", released: "", category: "display", props, controls: [replay] }).map((p) => p.name)).toEqual(["speed", "title", "replay"]);
    const twins = [prop({ name: "open", type: "boolean" }), prop({ name: "defaultOpen", type: "boolean" })];
    expect(sidebarProps({ name: "", href: "", released: "", category: "display", props: twins }).map((p) => p.name)).toEqual(["defaultOpen"]);
    expect(propChoices(props[0])).toBeUndefined();
    expect(propChoices(replay)).toBeUndefined();
    expect(propFallback(props[0])).toBe("1");
    expect(propFallback(props[1])).toBe("");
  });

  it("reads numbers from number unions and leaves empty text unset", () => {
    expect(propValue(prop({ type: "2 | 4 | 8" }), "4")).toBe(4);
    expect(propValue(prop({ type: "string", control: "text" }), "")).toBeUndefined();
    expect(propValue(prop({ type: "string", control: "text" }), "Hi")).toBe("Hi");
  });
});
