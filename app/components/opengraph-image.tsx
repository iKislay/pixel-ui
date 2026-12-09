import { galleryComponents, CATEGORY_LABELS, CATEGORY_ORDER } from "@/lib/components";
import { ogImage } from "@/lib/og";

export { size, contentType } from "@/lib/og";
export const alt = "Every Pixel UI component";

export default function Image() {
  return ogImage({
    title: "Every",
    italic: "component",
    description: `${galleryComponents.length} animated React components to try live, then install with the shadcn CLI or MCP.`,
    pills: CATEGORY_ORDER.filter((c) => galleryComponents.some((item) => item.category === c)).map(
      (c) => CATEGORY_LABELS[c],
    ),
  });
}
