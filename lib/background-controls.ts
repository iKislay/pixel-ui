"use client";

import { useTheme } from "next-themes";
import { usePreviewControl } from "@/components/preview/PreviewControls";

export type BackgroundPicker = { key: string; title: string; options: string[] };
export type BackgroundSlider = { key: string; title: string; min: number; max: number; step: number; fallback: number };
export type BackgroundControlSet = { pickers: BackgroundPicker[]; sliders: BackgroundSlider[] };

const THEME = { key: "theme", title: "Theme", options: ["auto", "light", "dark"] };

// fallbacks match the component defaults; the first picker option is the default
export const BACKGROUND_CONTROLS: Record<string, BackgroundControlSet> = {
  "/backgrounds/ledger-terrain": {
    pickers: [
      THEME,
      { key: "glyphs", title: "Glyphs", options: ["·/$£", "·/€¥", "·-+#", "·:*@"] },
      { key: "palette", title: "Palette", options: ["ash", "mint", "amber", "rose"] },
      { key: "paused", title: "Paused", options: ["off", "on"] },
    ],
    sliders: [
      { key: "speed", title: "Speed", min: 0, max: 4, step: 0.05, fallback: 0.9 },
      { key: "scale", title: "Terrain scale", min: 0.03, max: 0.4, step: 0.01, fallback: 0.13 },
      { key: "contourSpacing", title: "Contour spacing", min: 0.02, max: 0.3, step: 0.01, fallback: 0.08 },
      { key: "cellWidth", title: "Cell width", min: 6, max: 32, step: 1, fallback: 12 },
      { key: "cellHeight", title: "Cell height", min: 6, max: 32, step: 1, fallback: 14 },
      { key: "fontSize", title: "Font size", min: 6, max: 32, step: 1, fallback: 12 },
      { key: "opacity", title: "Opacity", min: 0, max: 1, step: 0.05, fallback: 1 },
    ],
  },
  "/backgrounds/dither-tide": {
    pickers: [
      THEME,
      { key: "palette", title: "Palette", options: ["cobalt", "ink", "forest", "ember"] },
      { key: "matrix", title: "Dither matrix", options: ["8", "4", "2"] },
      { key: "interactive", title: "Pointer warp", options: ["on", "off"] },
      { key: "paused", title: "Paused", options: ["off", "on"] },
    ],
    sliders: [
      { key: "pixelSize", title: "Pixel size", min: 1, max: 12, step: 0.5, fallback: 2.5 },
      { key: "density", title: "Density", min: 0, max: 1, step: 0.01, fallback: 0.74 },
      { key: "speed", title: "Speed", min: 0, max: 6, step: 0.1, fallback: 1 },
      { key: "scale", title: "Wave scale", min: 0.25, max: 4, step: 0.05, fallback: 1 },
      { key: "angle", title: "Angle", min: -90, max: 90, step: 1, fallback: 0 },
      { key: "warp", title: "Warp strength", min: 0, max: 1, step: 0.01, fallback: 0.22 },
      { key: "warpRadius", title: "Warp radius", min: 0.05, max: 1, step: 0.01, fallback: 0.3 },
    ],
  },
  "/backgrounds/braille-hills": {
    pickers: [
      THEME,
      { key: "palette", title: "Palette", options: ["silver", "phosphor", "amber", "ice"] },
      { key: "floor", title: "Valley dots", options: ["on", "off"] },
      { key: "paused", title: "Paused", options: ["off", "on"] },
    ],
    sliders: [
      { key: "cellSize", title: "Cell size", min: 5, max: 24, step: 1, fallback: 10 },
      { key: "scale", title: "Terrain scale", min: 0.01, max: 0.2, step: 0.005, fallback: 0.06 },
      { key: "contrast", title: "Contrast", min: 0, max: 1, step: 0.05, fallback: 1 },
      { key: "speed", title: "Speed", min: 0, max: 4, step: 0.05, fallback: 1 },
      { key: "opacity", title: "Opacity", min: 0, max: 1, step: 0.05, fallback: 1 },
    ],
  },
  "/backgrounds/film-grain": {
    pickers: [
      THEME,
      { key: "blendMode", title: "Blend", options: ["auto", "soft-light", "overlay", "multiply", "screen", "normal"] },
      { key: "tint", title: "Tint", options: ["mono", "warm", "cool", "color"] },
      { key: "paused", title: "Paused", options: ["off", "on"] },
    ],
    sliders: [
      { key: "opacity", title: "Opacity", min: 0, max: 1, step: 0.01, fallback: 0.2 },
      { key: "grainSize", title: "Grain size", min: 1, max: 6, step: 1, fallback: 1 },
      { key: "fps", title: "Frames per second", min: 1, max: 30, step: 1, fallback: 12 },
      { key: "vignette", title: "Vignette", min: 0, max: 1, step: 0.05, fallback: 0.35 },
    ],
  },
  "/backgrounds/rising-glow": {
    pickers: [
      THEME,
      { key: "shape", title: "Shape", options: ["twin", "dome", "spire"] },
      { key: "palette", title: "Palette", options: ["sky", "mint", "peach", "lilac"] },
      { key: "interactive", title: "Wheel and drag", options: ["on", "off"] },
    ],
    sliders: [
      { key: "rest", title: "Rest point", min: 0, max: 0.45, step: 0.01, fallback: 0.2 },
      { key: "blur", title: "Glow blur", min: 0, max: 160, step: 1, fallback: 70 },
      { key: "glowOpacity", title: "Glow opacity", min: 0, max: 1, step: 0.05, fallback: 0.8 },
      { key: "textBlur", title: "Text blur", min: 0, max: 20, step: 0.5, fallback: 5 },
      { key: "smoothing", title: "Smoothing", min: 0, max: 0.95, step: 0.01, fallback: 0.7 },
      { key: "introMs", title: "Intro (ms)", min: 0, max: 5000, step: 100, fallback: 1800 },
    ],
  },
};

export function useBackgroundControls(href: string) {
  const [raw, setRaw] = usePreviewControl("bg-style", "{}");
  const style = JSON.parse(raw) as Record<string, string | number>;
  const set = BACKGROUND_CONTROLS[href] ?? { pickers: [], sliders: [] };
  const defaults: Record<string, string | number> = {};
  for (const p of set.pickers) defaults[p.key] = p.options[0];
  for (const s of set.sliders) defaults[s.key] = s.fallback;
  const values = { ...defaults, ...style };
  const { resolvedTheme } = useTheme();
  const theme = String(values.theme) as "auto" | "light" | "dark";
  return {
    theme,
    dark: theme === "auto" ? resolvedTheme === "dark" : theme === "dark",
    set,
    style,
    num: (key: string) => Number(values[key]),
    str: (key: string) => String(values[key]),
    update: (key: string, value: string | number) => setRaw(JSON.stringify({ ...style, [key]: value })),
    reset: () => setRaw("{}"),
  };
}
