import { componentOgImage } from "@/lib/og";
import { primitives } from "@/lib/primitives";

export { size, contentType } from "@/lib/og";

export const alt = "A Pixel UI primitive";

export const dynamicParams = false;

export function generateStaticParams() {
  return primitives.map((item) => ({ slug: item.registry }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return componentOgImage(`/primitives/${slug}`);
}
