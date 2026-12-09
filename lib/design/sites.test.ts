import { describe, expect, it } from "vitest";
import { createNode } from "@/lib/design/node";
import { parseSites, shelve, siteName } from "@/lib/design/sites";

const site = (name: string) =>
  createNode("template", { props: { name }, slots: { pages: [createNode("page", { props: { name: "Home", path: "/" } })] } });

describe("sites on this device", () => {
  it("reads back what was saved and drops what is unreadable", () => {
    const a = site("Shop");
    const raw = JSON.stringify([{ root: a, saved: 5 }, { nope: true }, 7]);
    const sites = parseSites(raw);
    expect(sites).toHaveLength(1);
    expect(sites[0].saved).toBe(5);
    expect(siteName(sites[0].root)).toBe("Shop");
    expect(parseSites("not json")).toEqual([]);
    expect(parseSites(null)).toEqual([]);
  });

  it("puts a shelved site on top without keeping an older copy", () => {
    const a = site("A");
    const b = site("B");
    const list = shelve(shelve(shelve([], a, 1), b, 2), { ...a, props: { name: "A2" } }, 3);
    expect(list.map((s) => siteName(s.root))).toEqual(["A2", "B"]);
  });
});
