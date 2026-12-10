"use client";

import { usePreviewControl } from "@/components/preview/PreviewControls";
import { DOT_GLOBE_DEFAULTS, type DotGlobeAnimation } from "@/components/ui/dot-globe";

export const GLOBE_ANIMATIONS = ["think", "ponder", "process", "work", "reason", "read", "transfer", "search", "compact", "parallel"] as const;

export const GLOBE_PICKERS = {
  animation: { name: "dg-animation", title: "Animation", options: GLOBE_ANIMATIONS },
  pattern: { name: "dg-pattern", title: "Pattern", options: ["rings", "fibonacci", "grid"] },
  spin: { name: "dg-spin", title: "Direction", options: ["left", "right"] },
  transfer: { name: "dg-transfer", title: "Direction", options: ["up", "down"] },
  from: { name: "dg-from", title: "From", options: ["top", "bottom"] },
  paused: { name: "dg-paused", title: "Paused", options: ["off", "on"] },
} as const;

// fallbacks match the component defaults; duration and stagger shift per animation
export const GLOBE_SLIDERS = [
  { key: "dotSize", title: "Dot size", min: 1, max: 8, step: 0.5, fallback: 3 },
  { key: "density", title: "Density", min: 4, max: 24, step: 1, fallback: 12 },
  { key: "size", title: "Size", min: 64, max: 320, step: 8, fallback: 160 },
  { key: "duration", title: "Duration (s)", min: 0.2, max: 5, step: 0.1, fallback: 1 },
  { key: "gap", title: "Gap (s)", min: 0, max: 2, step: 0.1, fallback: 0.4 },
  { key: "stagger", title: "Stagger (s)", min: 0, max: 0.5, step: 0.01, fallback: 0.1 },
  { key: "lift", title: "Lift", min: 0, max: 0.5, step: 0.01, fallback: 0.16 },
  { key: "depth", title: "Depth", min: 0, max: 0.9, step: 0.01, fallback: 0.2 },
  { key: "width", title: "Width", min: 0.5, max: 8, step: 0.5, fallback: 3.5 },
  { key: "waves", title: "Waves", min: 1, max: 4, step: 1, fallback: 2 },
  { key: "moves", title: "Moves", min: 1, max: 10, step: 1, fallback: 4 },
  { key: "tilt", title: "Tilt (°)", min: -45, max: 45, step: 1, fallback: 18 },
  { key: "backOpacity", title: "Back opacity", min: 0, max: 1, step: 0.05, fallback: 0.2 },
] as const;

type GlobeSliderKey = (typeof GLOBE_SLIDERS)[number]["key"];

const SHARED: GlobeSliderKey[] = ["dotSize", "density", "size", "tilt", "backOpacity"];

const MOTION: Record<DotGlobeAnimation, GlobeSliderKey[]> = {
  think: ["duration", "gap"],
  ponder: ["duration", "stagger", "gap"],
  process: ["lift", "duration", "stagger", "gap"],
  work: ["depth", "width", "duration", "gap"],
  reason: ["moves", "duration", "gap"],
  read: ["duration", "gap"],
  transfer: ["lift", "depth", "width", "duration", "gap"],
  search: ["duration"],
  compact: ["depth", "duration", "gap"],
  parallel: ["waves", "lift", "depth", "duration"],
};

export function globeSliders(animation: DotGlobeAnimation) {
  const keys = [...SHARED, ...MOTION[animation]];
  const own = DOT_GLOBE_DEFAULTS[animation] as Partial<Record<GlobeSliderKey, number>> | undefined;
  return GLOBE_SLIDERS.filter((s) => keys.includes(s.key)).map((s) => ({ ...s, fallback: own?.[s.key] ?? s.fallback }));
}

export function globeDirection(animation: DotGlobeAnimation) {
  if (animation === "transfer") return GLOBE_PICKERS.transfer;
  if (animation === "think" || animation === "ponder" || animation === "search") return GLOBE_PICKERS.spin;
  return null;
}

export function globeTakesFrom(animation: DotGlobeAnimation) {
  return animation === "process" || animation === "work";
}

export function useGlobeStyle() {
  const [raw, setRaw] = usePreviewControl("dg-style", "{}");
  const style = JSON.parse(raw) as Record<string, number>;
  const set = (key: string, value: number) => setRaw(JSON.stringify({ ...style, [key]: value }));
  return [style, set, () => setRaw("{}")] as const;
}
