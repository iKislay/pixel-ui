import type { MetadataRoute } from "next";
import { docsItems } from "@/lib/components";
import { liveSections } from "@/lib/sections";
import { SITE_URL } from "@/lib/site";

const lastModified = new Date("2026-07-30");

// a section changes whenever something lands in it; iso dates compare as strings
const newestIn = (href: string) =>
  new Date(
    docsItems
      .filter((item) => item.href.startsWith(`${href}/`))
      .reduce((newest, item) => (item.released > newest ? item.released : newest), "2026-07-30"),
  );

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    ...liveSections.filter((section) => !section.href.includes("#")).map((section) => ({
      url: `${SITE_URL}${section.href}`,
      lastModified: newestIn(section.href),
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
    {
      url: `${SITE_URL}/mcp`,
      lastModified: new Date("2026-10-05"),
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/pricing`,
      lastModified: new Date("2026-11-16"),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/brand-assets`,
      lastModified: new Date("2026-11-06"),
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: `${SITE_URL}/privacy`,
      lastModified,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/terms`,
      lastModified,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    ...docsItems.map((component) => ({
      url: `${SITE_URL}${component.href}`,
      lastModified: new Date(component.released),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
