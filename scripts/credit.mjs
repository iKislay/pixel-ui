import { readFileSync, readdirSync, writeFileSync } from "node:fs";

const SITE = "https://pixelui.dev";
const lib = ["components", "primitives", "illustrations", "backgrounds", "charts"]
  .map((f) => readFileSync(`lib/${f}.ts`, "utf8"))
  .join("\n");

// pages by slug: literal hrefs plus the primitive("x") and chart("x") helpers
const pages = new Map();
for (const [, href, slug] of lib.matchAll(/href: "(\/[a-z-]+\/([a-z0-9-]+))"/g)) pages.set(slug, href);
for (const [, kind, slug] of lib.matchAll(/\b(primitive|chart)\("([a-z0-9-]+)"/g)) pages.set(slug, `/${kind === "chart" ? "charts" : "components"}/${slug}`);

for (const file of readdirSync("public/r")) {
  if (!file.endsWith(".json") || file === "registry.json") continue;
  const path = `public/r/${file}`;
  const item = JSON.parse(readFileSync(path, "utf8"));
  const line = `// from ${SITE}${pages.get(item.name) ?? ""}\n`;
  for (const f of item.files ?? []) {
    if (/\.[jt]sx?$/.test(f.path) && !f.content.startsWith("// from https://pixelui.dev")) f.content = line + f.content;
  }
  writeFileSync(path, JSON.stringify(item, null, 2));
}
