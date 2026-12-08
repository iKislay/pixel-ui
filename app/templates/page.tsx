import type { Metadata } from "next";
import Footer from "@/components/Footer";
import PrimitiveCard from "@/components/gallery/PrimitiveCard";
import TemplatePreview from "@/components/gallery/TemplatePreview";
import GooeyNavbar from "@/components/GooeyNavbar";
import { TEMPLATES } from "@/lib/design/templates";
import { fetchStarCount } from "@/lib/github";
import { SITE_KEYWORDS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Templates",
  description:
    "Whole flows built from Pixel UI primitives: sign in, launch pages, pricing and more. Open one in the studio and make it yours.",
  keywords: SITE_KEYWORDS,
  alternates: {
    canonical: "/templates",
  },
};

export default async function TemplatesIndexPage() {
  const stars = await fetchStarCount();

  return (
    <>
      <GooeyNavbar stars={stars} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-16 pt-32 sm:px-6 md:pt-40">
        <header className="flex flex-col items-center gap-3 text-center">
          <h1 className="max-w-2xl text-balance font-serif text-3xl font-normal tracking-tight sm:text-4xl md:text-5xl">
            Start from a <span className="italic">template</span>
          </h1>
          <p className="max-w-lg text-balance text-sm font-medium text-muted-foreground sm:text-base">
            Whole flows, already wired from page to page. Open one in the studio and every part is yours to change.
          </p>
        </header>

        <section className="mt-10">
          <h2 className="text-2xl font-medium tracking-tight sm:text-3xl">
            All{" "}
            <span className="text-muted-foreground">
              <span className="text-brand">[</span>
              {TEMPLATES.length}
              <span className="text-brand">]</span>
            </span>
          </h2>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TEMPLATES.map((t) => (
              <PrimitiveCard key={t.id} item={{ name: t.name, href: `/studio?template=${t.id}` }} preview={<TemplatePreview id={t.id} />} />
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
