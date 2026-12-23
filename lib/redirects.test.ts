import { expect, test } from "vitest";
import nextConfig from "@/next.config";
import { allPrimitives, docsItems } from "@/lib/components";

test("old primitive and component urls land on a live page in one hop", async () => {
  const rules = await nextConfig.redirects!();
  const follow = (path: string) => {
    for (const { source, destination } of rules) {
      const slug = path.match(new RegExp(`^${source.replace(":slug", "([^/]+)")}$`));
      if (slug) return destination.replace(":slug", slug[1] ?? "");
    }
  };

  const live = new Set(docsItems.map((item) => item.href));
  expect(live.size).toBe(docsItems.length);
  for (const href of live) expect(follow(href)).toBeUndefined();

  for (const item of allPrimitives) expect(follow(item.href.replace("/components/", "/primitives/"))).toBe(item.href);
  expect(follow("/primitives/mail-sent")).toBe("/illustrations/mail-sent");
  expect(follow("/primitives")).toBe("/components#primitives");
});
