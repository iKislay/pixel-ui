import { describe, expect, it } from "vitest";
import { createNode } from "@/lib/design/node";
import { mergeCloud, parseSites, setAside, shelve, siteName } from "@/lib/design/sites";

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

  it("sets the open site aside as a copy when another version of it opens", () => {
    const a = site("Shop");
    const other = site("Blog");
    expect(setAside(a, other)).toBe(a);
    const kept = setAside(a, { ...a, props: { name: "Shop newer" } });
    expect(kept.id).not.toBe(a.id);
    expect(siteName(kept)).toBe("Shop copy");
  });

  it("takes account sites that are new or newer, never the open one", () => {
    const open = site("Open");
    const a = site("A");
    const b = site("B");
    const local = [{ root: a, saved: 10 }];
    const cloud = [
      { root: { ...a, props: { name: "A newer" } }, saved: 20 },
      { root: b, saved: 5 },
      { root: { ...open, props: { name: "Open elsewhere" } }, saved: 99 },
    ];
    expect(mergeCloud(local, cloud, open.id).map((s) => siteName(s.root))).toEqual(["A newer", "B"]);
    expect(mergeCloud([{ root: a, saved: 30 }], cloud, open.id).map((s) => siteName(s.root))).toEqual(["A", "B"]);
  });
});
