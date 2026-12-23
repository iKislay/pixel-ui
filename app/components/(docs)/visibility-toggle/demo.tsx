"use client";

import { VisibilityToggle } from "@/components/ui/visibility-toggle";
import { usePropValues } from "@/components/preview/PreviewControls";

export default function VisibilityTogglePage() {
  const p = usePropValues();

  return (
    <div className="flex h-full min-h-[500px] items-center justify-center px-6">
      <div className="flex w-full max-w-sm items-center justify-between gap-4 rounded-2xl border bg-card px-4 py-3 shadow-sm">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">Q4 roadmap</p>
          <p className="text-xs text-muted-foreground">Edited 2 minutes ago</p>
        </div>
        <VisibilityToggle key={String(p.defaultValue)} {...p} />
      </div>
    </div>
  );
}
