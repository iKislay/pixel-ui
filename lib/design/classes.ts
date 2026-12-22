import { isPart, type Definition, type Value } from "@/lib/design/registry";
import { cn } from "@/lib/utils";

// layout classes shared by the board and the copied code, so the two cannot drift

// scenes too heavy to start up inside a card or a library preview
export const HEAVY = new Set(["dimension-hero", "gallery-corridor", "poster-sphere", "ascii-jellyfish", "ascii-butterflies", "ledger-terrain", "dither-tide", "braille-hills", "carrier"]);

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

const HIDE_ON: Record<string, string> = { phone: "@max-[600px]:hidden", tablet: "@max-[1100px]:hidden" };

// a frame's box in its parent; the page is the container hideOn measures
const frameBox = (p: Record<string, Value>) =>
  cn(
    "relative flex min-h-0 min-w-0 flex-col",
    p.grow === true && "flex-1 basis-0",
    (Number(p.width) > 0 || Number(p.height) > 0) && "max-w-full shrink-0",
    p.screen === true && cn(SCREEN, "shrink-0"),
    HIDE_ON[String(p.hideOn)],
  );

export const frameSize = (p: Record<string, Value>) => ({
  ...(Number(p.width) > 0 ? { width: Number(p.width) } : {}),
  ...(Number(p.height) > 0 ? { height: Number(p.height) } : {}),
});

const ITEMS: Record<string, string> = { stretch: "items-stretch", start: "items-start", center: "items-center", end: "items-end" };
const FILL: Record<string, string> = {
  surface: "bg-background text-foreground",
  muted: "bg-foreground/[0.03]",
  tint: "bg-foreground/[0.06]",
  glass: "bg-background/40 ring-1 ring-inset ring-white/40 backdrop-blur-xl",
  brand: "bg-brand text-brand-foreground",
};
const BORDER: Record<string, string> = { all: "border", top: "border-t", bottom: "border-b", left: "border-l", right: "border-r" };

export const frameClass = (p: Record<string, Value>) =>
  cn(
    "flex min-h-0 min-w-0 flex-1 empty:min-h-8 empty:min-w-8",
    p.direction === "row" ? "flex-row" : "flex-col",
    ITEMS[String(p.align)],
    JUSTIFY[String(p.justify)],
    FILL[String(p.fill)],
    p.border !== "none" && cn(BORDER[String(p.border)], "border-foreground/[0.08]"),
    p.shadow === true && "shadow-[0_30px_80px_-30px_rgb(0_0_0/0.45)]",
    p.scroll === true ? "no-scrollbar overflow-y-auto" : Number(p.radius) > 0 && "overflow-hidden",
  );

export const frameStyle = (p: Record<string, Value>) => ({
  gap: Number(p.gap) || 0,
  padding: `${Number(p.padY) || 0}px ${Number(p.padX) || 0}px`,
  borderRadius: Number(p.radius) || 0,
});

const PARAGRAPH_SIZES: Record<string, string> = { xs: "text-xs", sm: "text-[13px]", md: "text-[15px]", lg: "text-lg", xl: "text-2xl" };
const WEIGHTS: Record<string, string> = { normal: "font-normal", medium: "font-medium", semibold: "font-semibold" };

export const paragraphClass = (p: Record<string, Value>) =>
  cn(
    "flex w-full min-w-0 flex-col gap-2 text-left leading-relaxed",
    PARAGRAPH_SIZES[String(p.size)],
    WEIGHTS[String(p.weight)],
    p.tone === "muted" && "text-foreground/45",
  );

// how a node sits in its parent: backgrounds fill it, blocks span it, placed items sit on their point, the rest keep their own size
export const sitting = (def: Definition, free: boolean, props: Record<string, Value> = {}) =>
  def.level === "background"
    ? "absolute inset-0"
    : free
      ? "absolute -translate-x-1/2 -translate-y-1/2"
      : def.kind === "frame"
        ? frameBox(props)
        : isPart(def.level)
          ? def.stretch || props.block === true
            ? "relative w-full min-w-0"
            : "relative w-fit max-w-full"
          : "relative w-full";

// "Label: value" lines as chart data
export const parts = (v: Value | undefined) =>
  lines(v).map((line) => {
    const [label, value] = line.split(":");
    return { label: label.trim(), value: Number(value) || 0 };
  });

// "13: Client meeting" lines
export const dayEvents = (v: Value | undefined) =>
  lines(v).map((line) => {
    const [day, ...title] = line.split(":");
    return { day: Number(day) || 0, title: title.join(":").trim() };
  });

// list props hold one item per line
export const lines = (v: Value | undefined) =>
  String(v ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
