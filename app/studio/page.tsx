import { headers } from "next/headers";
import StudioLoader from "@/components/studio/StudioLoader";
import { proStatus } from "@/lib/pro-status";
import { sectionMetadata } from "@/lib/seo";

export const metadata = sectionMetadata({
  title: "Visual Page Builder for React",
  description:
    "Drag components, primitives and sounds onto one page, link them so one flows into the next, and preview it full screen.",
  path: "/studio",
});

// headers are read here so the page stays per request; the check itself is not awaited, so the studio opens at once
export default async function StudioPage() {
  return <StudioLoader pro={proStatus(await headers())} />;
}
