import type { Metadata } from "next";
import StudioLoader from "@/components/studio/StudioLoader";
import { SITE_KEYWORDS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Studio",
  description:
    "Drag components, primitives and sounds onto one page, link them so one flows into the next, and preview it full screen.",
  keywords: SITE_KEYWORDS,
  alternates: { canonical: "/studio" },
};

export default function StudioPage() {
  return <StudioLoader />;
}
