import { blocks, CATEGORY_LABELS, CATEGORY_ORDER } from "@/lib/components";
import { ogImage } from "@/lib/og";

export { size, contentType } from "@/lib/og";
export const alt = "Pixel UI blocks";

export default function Image() {
  return ogImage({
    title: "Whole",
    italic: "sections",
    description: `${blocks.length} animated React blocks to try live, then install with the shadcn CLI or MCP.`,
    pills: CATEGORY_ORDER.filter((c) => blocks.some((item) => item.category === c)).map(
      (c) => CATEGORY_LABELS[c],
    ),
  });
}
