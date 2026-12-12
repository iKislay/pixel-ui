import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

type Item = {
  name: string;
  files: { path: string; target?: string }[];
  dependencies?: string[];
  registryDependencies?: string[];
  cssVars?: { light?: Record<string, string> };
};

const ROOT = path.resolve(__dirname, "..");
const load = (dir: string): Item[] => {
  const file = path.join(ROOT, dir, "registry.json");
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")).items : [];
};
const free = load("");
const all = [...free.map((item) => ({ item, dir: "" })), ...load("pro").map((item) => ({ item, dir: "pro" }))].filter(({ item }) => item.name !== "utils");

// every file an install writes, following registry dependencies
const targets = (item: Item): string[] => [
  ...item.files.map((f) => f.target ?? f.path),
  ...(item.registryDependencies ?? []).flatMap((dep) => {
    const found = free.find((other) => dep.endsWith(`/${other.name}.json`));
    if (!found) throw new Error(`${item.name} depends on ${dep}, which is not ours`);
    return targets(found);
  }),
];
// what shadcn init already puts in a project
const GIVEN = ["react", "react-dom", "next"];

describe.each(all)("$item.name installs on its own", ({ item, dir }) => {
  const code = item.files.map((f) => readFileSync(path.join(ROOT, dir, f.path), "utf8")).join("\n");
  const imports = [...code.matchAll(/(?:from|import)\s*\(?\s*["']([^"'\s]+)["']/g)].map((m) => m[1]);

  it("writes only into pixel folders, so it never replaces a project's own file", () => {
    for (const target of targets(item)) expect(target).toMatch(/^@(ui|lib)\/pixel\//);
  });

  it("ships every file it imports", () => {
    const shipped = targets(item).map((t) => t.replace(/^@ui\//, "@/components/ui/").replace(/^@lib\//, "@/lib/").replace(/\.tsx?$/, ""));
    const own = imports.filter((i) => i.startsWith("@/") && i !== "@/lib/utils");
    expect(own.filter((i) => !shipped.includes(i))).toEqual([]);
  });

  it("lists every package it imports", () => {
    const packages = imports.filter((i) => !/^[@.]?\//.test(i) && !i.startsWith("..")).map((i) => i.split("/").slice(0, i.startsWith("@") ? 2 : 1).join("/"));
    expect(packages.filter((p) => !GIVEN.includes(p) && !item.dependencies?.includes(p))).toEqual([]);
  });

  it("brings the brand colours it uses", () => {
    if (/-brand\b/.test(code)) expect(item.cssVars?.light).toHaveProperty("brand");
  });

  it("silences no lint rule an older setup may not know", () => {
    const rules = [...code.matchAll(/eslint-disable(?:-next-line)?\s+([\w@/,\s-]+?)(?:\s--|\s*\*\/|\n)/g)].flatMap((m) => m[1].split(",").map((r) => r.trim()));
    expect(rules.filter((r) => r !== "react-hooks/exhaustive-deps" && r !== "@next/next/no-img-element")).toEqual([]);
  });
});
