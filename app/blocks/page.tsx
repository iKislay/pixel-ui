import type { Metadata } from "next";
import Footer from "@/components/Footer";
import ComponentCard from "@/components/gallery/ComponentCard";
import GooeyNavbar from "@/components/GooeyNavbar";
import { gallerySections } from "@/lib/components";
import { fetchStarCount } from "@/lib/github";
import { SITE_KEYWORDS, blocksJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Blocks",
  description:
    "Whole animated sections from Pixel UI (PixelUI), like heroes and showcases, built with React, Tailwind CSS and Motion. Install any of them with the shadcn CLI.",
  keywords: SITE_KEYWORDS,
  alternates: {
    canonical: "/blocks",
  },
};

export default async function BlocksIndexPage() {
  const stars = await fetchStarCount();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blocksJsonLd()) }}
      />
      <GooeyNavbar stars={stars} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-16 pt-32 sm:px-6 md:pt-40">
        <header className="flex flex-col items-center gap-3 text-center">
          <h1 className="max-w-2xl text-balance font-serif text-3xl font-normal tracking-tight sm:text-4xl md:text-5xl">
            Whole <span className="italic">sections</span>
          </h1>
          <p className="max-w-lg text-balance text-sm font-medium text-muted-foreground sm:text-base">
            Heroes and showcases that fill a page. Each block is a single file
            you own, not a dependency you install. Add any of them with the shadcn CLI, or from{" "}
            <a
              href="/mcp"
              className="text-foreground underline decoration-foreground/25 underline-offset-4"
            >
              MCP
            </a>
            .
          </p>
        </header>

        {gallerySections.map((section) => (
          <section
            key={section.id}
            id={section.id}
            className="mt-14 scroll-mt-28 first:mt-10"
          >
            <h2 className="text-2xl font-medium tracking-tight sm:text-3xl">
              {section.label}{" "}
              <span className="text-muted-foreground">
                <span className="text-brand">[</span>
                {section.items.length}
                <span className="text-brand">]</span>
              </span>
            </h2>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {section.items.map((item) => (
                <ComponentCard key={item.href} item={item} />
              ))}
            </div>
          </section>
        ))}
      </main>

      <Footer />
    </>
  );
}
