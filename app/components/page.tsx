import Footer from "@/components/Footer";
import ComponentCard from "@/components/gallery/ComponentCard";
import GooeyNavbar from "@/components/GooeyNavbar";
import PrimitiveCard from "@/components/gallery/PrimitiveCard";
import { type ComponentSection, components, gallerySections, primitiveSections } from "@/lib/components";
import { fetchStarCount } from "@/lib/github";
import { componentsJsonLd, sectionMetadata } from "@/lib/seo";

export const metadata = sectionMetadata({
  title: "Animated React Components",
  description:
    "Browse every Pixel UI (PixelUI) component in action. Animated React components built with Tailwind CSS and Motion, from heroes to cursors and toasts. Install any with the shadcn CLI.",
  path: "/components",
});

const SectionHeading = ({ section, as: Heading }: { section: ComponentSection; as: "h2" | "h3" }) => (
  <Heading className="text-2xl font-medium tracking-tight sm:text-3xl">
    {section.label}{" "}
    <span className="text-muted-foreground">
      <span className="text-brand">[</span>
      {section.items.length}
      <span className="text-brand">]</span>
    </span>
  </Heading>
);

export default async function ComponentsIndexPage() {
  const stars = await fetchStarCount();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(componentsJsonLd()) }}
      />
      <GooeyNavbar stars={stars} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-16 pt-32 sm:px-6 md:pt-40">
        <header className="flex flex-col items-center gap-3 text-center">
          <h1 className="max-w-2xl text-balance font-serif text-3xl font-normal tracking-tight sm:text-4xl md:text-5xl">
            Interactive UI <span className="italic">components</span>
          </h1>
          <p className="max-w-lg text-balance text-sm font-medium text-muted-foreground sm:text-base">
            Every component is a single file you own, not a dependency you
            install. Add any of them with the shadcn CLI, or from{" "}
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
            <SectionHeading as="h2" section={section} />

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {section.items.map((item) => (
                <ComponentCard key={item.href} item={item} />
              ))}
            </div>
          </section>
        ))}

        <header id="primitives" className="mt-28 flex scroll-mt-28 flex-col items-center gap-3 text-center">
          <h2 className="max-w-2xl text-balance font-serif text-3xl font-normal tracking-tight sm:text-4xl md:text-5xl">
            Small <span className="italic">primitives</span>
          </h2>
          <p className="max-w-lg text-balance text-sm font-medium text-muted-foreground sm:text-base">
            Buttons, fields, menus and overlays to build the rest from. Each one
            is a single file, keyboard ready, and quiet in motion.
          </p>
        </header>

        {primitiveSections.map((section) => (
          <section key={section.id} id={section.id} className="mt-14 scroll-mt-28">
            <SectionHeading as="h3" section={section} />

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {section.items.map((item) => (
                // the ones listed in components have a recording rather than a live demo
                components.includes(item) ? <ComponentCard key={item.href} item={item} autoPlay /> : <PrimitiveCard key={item.href} item={item} />
              ))}
            </div>
          </section>
        ))}
      </main>

      <Footer />
    </>
  );
}
