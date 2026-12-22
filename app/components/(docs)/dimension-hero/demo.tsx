"use client";

import { DimensionHero } from "@/components/ui/dimension-hero";
import { usePropValues } from "@/components/preview/PreviewControls";
import { DEMO_HERO } from "@/lib/demo-content";

export default function Demo() {
  const { replay, ...p } = usePropValues();

  return (
    <div className="relative flex h-full min-h-[600px] flex-col items-center justify-center gap-3 px-4 sm:px-6">
      <DimensionHero
        key={String(replay)}
        headline={DEMO_HERO.headline}
        tagline={DEMO_HERO.tagline}
        className="h-[min(78vh,640px)] min-h-[480px] w-full max-w-5xl rounded-2xl border"
        {...p}
      />
      <span className="text-center text-xs text-muted-foreground select-none">
        Scroll on the hero, then move the pointer. Scroll back up to leave
      </span>
    </div>
  );
}
