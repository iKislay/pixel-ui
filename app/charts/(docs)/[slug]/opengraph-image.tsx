import { charts } from "@/lib/charts";
import { componentOgImage } from "@/lib/og";

export { size, contentType } from "@/lib/og";

export const alt = "A Pixel UI chart";

export const dynamicParams = false;

export function generateStaticParams() {
  return charts.map((item) => ({ slug: item.registry }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return componentOgImage(`/charts/${slug}`);
}
