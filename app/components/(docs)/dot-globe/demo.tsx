"use client";

import { DotGlobe, type DotGlobeAnimation } from "@/components/ui/dot-globe";
import { usePreviewControl, usePropValues } from "@/components/preview/PreviewControls";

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
  const p = usePropValues();
  const [color] = usePreviewControl("color", "currentColor");
  const active = (p.animation ?? "think") as DotGlobeAnimation;
  const label = active === "transfer" && p.direction === "down" ? "Downloading" : LABELS[active];

  return (
    <div className="flex h-full min-h-[500px] w-full flex-col items-center justify-center gap-6 p-6 text-foreground">
      <DotGlobe {...p} animation={active} color={color} label={label} />
      <span className="text-sm text-muted-foreground">{label}</span>
    </div>
  );
}
