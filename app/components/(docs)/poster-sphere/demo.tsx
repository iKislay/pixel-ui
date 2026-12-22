"use client";

import { PosterSphere } from "@/components/ui/poster-sphere";
import { DEMO_MOVIES } from "@/lib/demo-content";
import { usePropValues } from "@/components/preview/PreviewControls";

export default function Demo() {
  const p = usePropValues();

  return (
    <div className="relative flex h-full min-h-[600px] flex-col items-center justify-center gap-3 px-4 sm:px-6">
      <PosterSphere
        movies={DEMO_MOVIES}
        className="h-[min(78vh,640px)] min-h-[480px] w-full max-w-5xl rounded-2xl border"
        {...p}
      />
      <span className="text-center text-xs text-muted-foreground select-none">
        {p.movement === "hover" ? "Move toward an edge or drag to browse" : "Drag to browse"}, click a poster to open it
      </span>
    </div>
  );
}
