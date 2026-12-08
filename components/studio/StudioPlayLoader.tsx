"use client";

import dynamic from "next/dynamic";

// client only: the player reads the site from storage, a link or the studio around it
const StudioPlay = dynamic(() => import("@/components/studio/StudioPlay"), { ssr: false });

export default function StudioPlayLoader() {
  return <StudioPlay />;
}
