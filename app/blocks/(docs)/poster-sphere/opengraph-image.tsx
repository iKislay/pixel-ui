import { componentOgAlt, componentOgImage } from "@/lib/og";

export { size, contentType } from "@/lib/og";

const HREF = "/blocks/poster-sphere";

export const alt = componentOgAlt(HREF);

export default function Image() {
  return componentOgImage(HREF);
}
