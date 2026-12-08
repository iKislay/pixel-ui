import type { Metadata } from "next";
import Footer from "@/components/Footer";
import ComponentCard from "@/components/gallery/ComponentCard";
import GooeyNavbar from "@/components/GooeyNavbar";
import { backgrounds } from "@/lib/backgrounds";
import { fetchStarCount } from "@/lib/github";
import { SITE_KEYWORDS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Backgrounds",
  description:
    "Living React backgrounds from Pixel UI: ASCII jellyfish and butterflies that fill their container, react to the pointer and sit behind a page or a block.",
  keywords: SITE_KEYWORDS,
  alternates: {
    canonical: "/backgrounds",
  },
};

export default async function BackgroundsIndexPage() {
  const stars = await fetchStarCount();

  return (
    <>
      <GooeyNavbar stars={stars} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-16 pt-32 sm:px-6 md:pt-40">
        <header className="flex flex-col items-center gap-3 text-center">
          <h1 className="max-w-2xl text-balance font-serif text-3xl font-normal tracking-tight sm:text-4xl md:text-5xl">
            Living <span className="italic">backgrounds</span>
          </h1>
          <p className="max-w-lg text-balance text-sm font-medium text-muted-foreground sm:text-base">
            Scenes that fill whatever holds them and move when you do. Put one
            behind a page or a block.
          </p>
        </header>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {backgrounds.map((item) => (
            <ComponentCard key={item.href} item={item} />
          ))}
        </div>
      </main>

      <Footer />
    </>
  );
}
