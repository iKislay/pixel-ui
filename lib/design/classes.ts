import { isPart, type Definition, type Value } from "@/lib/design/registry";

// layout classes shared by the board and the copied code, so the two cannot drift

// a block that fills the screen reads its height from --screen, set by the board frame or the preview
export const SCREEN = "h-[var(--screen)]";

export const TEXT_SIZES: Record<string, string> = {
  xl: "text-[clamp(40px,7vw,88px)]",
  lg: "text-[clamp(30px,4.5vw,56px)]",
  md: "text-2xl",
  sm: "text-base",
};

export const GAPS: Record<string, string> = { sm: "gap-2", md: "gap-4", lg: "gap-8" };
export const ALIGN: Record<string, string> = { center: "items-center text-center", start: "items-start text-left", end: "items-end text-right" };
export const JUSTIFY: Record<string, string> = { center: "justify-center", start: "justify-start", end: "justify-end", between: "justify-between" };
export const PADDING: Record<string, string> = { sm: "px-6 py-12", md: "px-8 py-20", lg: "px-10 py-32" };
export const CANVAS_HEIGHT: Record<string, string> = {
  screen: SCREEN,
  tall: "h-[calc(var(--screen)*0.75)]",
  half: "h-[calc(var(--screen)*0.5)]",
};

// how a node sits in its parent: backgrounds fill it, blocks span it, placed items sit on their point, the rest keep their own size
export const sitting = (def: Definition, free: boolean) =>
  def.level === "background"
    ? "absolute inset-0"
    : free
      ? "absolute -translate-x-1/2 -translate-y-1/2"
      : isPart(def.level)
        ? "relative w-fit max-w-full"
        : "relative w-full";

// list props hold one item per line
export const lines = (v: Value | undefined) =>
  String(v ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
