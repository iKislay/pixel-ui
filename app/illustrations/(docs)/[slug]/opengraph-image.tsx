import { componentOgImage } from "@/lib/og";
import { illustrations } from "@/lib/illustrations";

export { size, contentType } from "@/lib/og";

export const alt = "A Pixel UI illustration";

export const dynamicParams = false;

export function generateStaticParams() {
  return illustrations.map((item) => ({ slug: item.registry }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return componentOgImage(`/illustrations/${slug}`);
}
