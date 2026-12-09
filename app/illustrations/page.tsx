import type { Metadata } from "next";
import Footer from "@/components/Footer";
import PrimitiveCard from "@/components/gallery/PrimitiveCard";
import GooeyNavbar from "@/components/GooeyNavbar";
import { fetchStarCount } from "@/lib/github";
import { illustrations } from "@/lib/illustrations";
import { SITE_KEYWORDS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Illustrations",
  description:
    "Small animated React illustrations from Pixel UI for the moments between screens, like an email that just went out.",
  keywords: SITE_KEYWORDS,
  alternates: {
    canonical: "/illustrations",
  },
};

export default async function IllustrationsIndexPage() {
  const stars = await fetchStarCount();

  return (
    <>
      <GooeyNavbar stars={stars} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-16 pt-32 sm:px-6 md:pt-40">
        <header className="flex flex-col items-center gap-3 text-center">
          <h1 className="max-w-2xl text-balance font-serif text-3xl font-normal tracking-tight sm:text-4xl md:text-5xl">
            Little <span className="italic">pictures</span>
          </h1>
          <p className="max-w-lg text-balance text-sm font-medium text-muted-foreground sm:text-base">
            Illustrations that mark a moment, like a sent email. Each one draws
            itself in and sits anywhere a primitive can.
          </p>
        </header>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {illustrations.map((item) => (
            <PrimitiveCard key={item.href} item={item} />
          ))}
        </div>
      </main>

      <Footer />
    </>
  );
}
