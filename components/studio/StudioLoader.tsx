"use client";

import dynamic from "next/dynamic";

// client only: the studio reads saved blocks from localStorage on its first render
const Studio = dynamic(() => import("@/components/studio/Studio"), { ssr: false });

export default function StudioLoader({ pro }: { pro: boolean }) {
  return <Studio pro={pro} />;
}
