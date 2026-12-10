"use client";

import { DotGlobe, type DotGlobeAnimation, type DotGlobeDirection, type DotGlobePattern } from "@/components/ui/dot-globe";
import { usePreviewControl } from "@/components/preview/PreviewControls";
import { GLOBE_PICKERS, globeSliders, useGlobeStyle } from "@/lib/dot-globe-controls";

const LABELS: Record<DotGlobeAnimation, string> = {
  think: "Thinking",
  ponder: "Thinking",
  process: "Processing",
  work: "Working on a task",
  reason: "Reasoning through a problem",
  read: "Reading a file",
  transfer: "Uploading",
  search: "Searching",
  compact: "Compacting context",
  parallel: "Running tools in parallel",
};

export default function Demo() {
  const [animation] = usePreviewControl(GLOBE_PICKERS.animation.name, "think");
  const [pattern] = usePreviewControl(GLOBE_PICKERS.pattern.name, "rings");
  const [spin] = usePreviewControl(GLOBE_PICKERS.spin.name, "left");
  const [transfer] = usePreviewControl(GLOBE_PICKERS.transfer.name, "up");
  const [from] = usePreviewControl(GLOBE_PICKERS.from.name, "top");
  const [paused] = usePreviewControl(GLOBE_PICKERS.paused.name, "off");
  const [color] = usePreviewControl("color", "currentColor");
  const [style] = useGlobeStyle();
  const active = animation as DotGlobeAnimation;
  const label = active === "transfer" && transfer === "down" ? "Downloading" : LABELS[active];
  const values = Object.fromEntries(globeSliders(active).map((s) => [s.key, style[s.key] ?? s.fallback]));

  return (
    <div className="flex h-full min-h-[500px] w-full flex-col items-center justify-center gap-6 p-6 text-foreground">
      <DotGlobe
        {...values}
        animation={active}
        pattern={pattern as DotGlobePattern}
        direction={(active === "transfer" ? transfer : spin) as DotGlobeDirection}
        from={from as "top" | "bottom"}
        paused={paused === "on"}
        color={color}
        label={label}
      />
      <span className="text-sm text-muted-foreground">{label}</span>
    </div>
  );
}
