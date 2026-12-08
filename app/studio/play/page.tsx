import type { Metadata } from "next";
import StudioPlayLoader from "@/components/studio/StudioPlayLoader";

export const metadata: Metadata = {
  title: "Prototype",
  description: "A site made in the Pixel UI studio, played full screen.",
  robots: { index: false, follow: false },
};

export default function StudioPlayPage() {
  return <StudioPlayLoader />;
}
