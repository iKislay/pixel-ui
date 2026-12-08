"use client";

import { Suspense, type ReactNode } from "react";
import { SOUNDS, playSound } from "@pro/sound";
import { cn } from "@/lib/utils";
import { defaults, entry } from "@/components/studio/catalog";
import type { StudioElement, StudioItem, StudioSection } from "@/lib/studio";

export const SOUND_NAMES = Object.keys(SOUNDS);

export function play(name?: string) {
  if (name && name in SOUNDS) playSound(SOUNDS[name]);
}

export const uid = () => Math.random().toString(36).slice(2, 10);

const noop = () => {};

export function Live({ item, onExit = noop }: { item: StudioItem; onExit?: () => void }) {
  const e = entry(item.entry);
  if (!e) return null;

  return (
    <Suspense fallback={<span className="text-xs text-muted-foreground">Loading</span>}>
      {e.render({ props: { ...defaults(e), ...item.props }, feedback: (event) => play(item.sounds[event]), onExit })}
    </Suspense>
  );
}

export const placeAt = (el: StudioElement) => ({ left: `${el.x * 100}%`, top: `${el.y * 100}%` });

export function Surface({
  section,
  onExit,
  className,
  children,
}: {
  section: StudioSection;
  onExit?: () => void;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div data-studio-section={section.id} className={cn("relative isolate overflow-hidden bg-background", className)}>
      <div className="absolute inset-0 grid place-items-center">
        <Live item={section} onExit={onExit} />
      </div>
      {children}
    </div>
  );
}
