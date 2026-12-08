"use client";

import { Suspense } from "react";
import { SOUNDS, playSound } from "@pro/sound";
import { cn } from "@/lib/utils";
import { entry } from "@/components/studio/catalog";
import type { Block } from "@/lib/studio";

export const SOUND_NAMES = Object.keys(SOUNDS);

export function play(name?: string) {
  if (name && name in SOUNDS) playSound(SOUNDS[name]);
}

export const newBlock = (id: string): Block => ({
  id: Math.random().toString(36).slice(2, 10),
  entry: id,
  fields: {},
  link: entry(id)?.finishes ? "flow" : "stack",
});

const PRESSABLE =
  "button, a, input, select, textarea, label, [role=button], [role=switch], [role=tab], [role=option], [role=menuitem], [role=checkbox], [role=radio], [role=slider]";

export function BlockBody({ block, stage, onDone }: { block: Block; stage: boolean; onDone: () => void }) {
  const item = entry(block.entry);
  if (!item) return null;

  return (
    <div
      onClickCapture={(e) => {
        if (block.sound && e.target instanceof Element && e.target.closest(PRESSABLE)) play(block.sound);
      }}
      className={cn("relative w-full", item.section && (stage ? "h-svh" : "h-[560px]"))}
    >
      <Suspense
        fallback={<div className="grid h-full min-h-[320px] place-items-center text-xs text-muted-foreground">Loading</div>}
      >
        {item.render({ fields: block.fields, onDone })}
      </Suspense>
    </div>
  );
}
