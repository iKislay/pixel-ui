import { notFound } from "next/navigation";
import JsonLd from "@/components/JsonLd";
import PrimitiveDemo from "@/components/primitives/demos";
import { primitives } from "@/lib/primitives";
import { componentJsonLd, componentPageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return primitives.map((item) => ({ slug: item.registry }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return componentPageMetadata(`/components/${slug}`);
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  if (!primitives.some((item) => item.registry === slug)) notFound();

  return (
    <>
      <JsonLd data={componentJsonLd(`/components/${slug}`)} />
      <div className="flex min-h-[500px] w-full items-center justify-center px-6">
        <PrimitiveDemo slug={slug} />
      </div>
    </>
  );
}
