import { describe, expect, it } from "vitest";
import { propChoices, propFallback, propValue, type ComponentProp } from "@/lib/components";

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
});
