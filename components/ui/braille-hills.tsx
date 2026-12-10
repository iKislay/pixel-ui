"use client";

import { useEffect, useRef, useSyncExternalStore, type ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type BrailleHillsProps = ComponentProps<"div"> & {
  theme?: "auto" | "light" | "dark";
  color?: string;
  background?: string;
  cellSize?: number;
  scale?: number;
  contrast?: number;
  floor?: boolean;
  speed?: number;
  opacity?: number;
  paused?: boolean;
};

const THEMES = {
  dark: { color: "#c3cad4", background: "#0a0b0d" },
  light: { color: "#2f3642", background: "#f3f4f6" },
};
// braille dot bits for the 2×4 sub-cells, column by column
const DOT_BITS = [0x01, 0x02, 0x04, 0x40, 0x08, 0x10, 0x20, 0x80];
// ordered thresholds, so brightness lights more dots instead of a hard edge
const DOT_ORDER = [0.06, 0.56, 0.31, 0.81, 0.43, 0.93, 0.18, 0.68];
const TIERS = [
  { min: 0.1, alpha: 0.3 },
  { min: 0.4, alpha: 0.62 },
  { min: 0.66, alpha: 1 },
];

const onThemeChange = (notify: () => void) => {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
};
const useDark = (theme: "auto" | "light" | "dark") => {
  const auto = useSyncExternalStore(onThemeChange, () => document.documentElement.classList.contains("dark"), () => false);
  return theme === "auto" ? auto : theme === "dark";
};

function field(x: number, y: number, t: number) {
  return (
    Math.sin(0.9 * x + 0.25 * t) * Math.cos(0.7 * y - 0.18 * t) * 0.5 +
    0.3 * Math.sin(1.7 * x - 1.1 * y + 0.22 * t) +
    Math.sin(0.35 * x + 0.3 * t) * Math.cos(0.45 * y + 0.2 * t) * 0.55 +
    0.2 * Math.sin(3.1 * x + 0.12 * t) * Math.cos(2.7 * y - 0.1 * t)
  );
}

const finite = (value: number, fallback: number, min: number, max = Infinity) =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

export function BrailleHills({
  theme = "auto",
  color,
  background,
  cellSize = 10,
  scale = 0.06,
  contrast = 1,
  floor = true,
  speed = 1,
  opacity = 1,
  paused = false,
  className,
  style,
  children,
  ...props
}: BrailleHillsProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const palette = THEMES[useDark(theme) ? "dark" : "light"];
  const ink = color ?? palette.color;
  const ground = background ?? palette.background;

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!host || !canvas || !ctx) return;
    const cw = finite(cellSize, 10, 4);
    const ch = cw * 1.6;
    const zoom = finite(scale, 0.06, 0.001);
    const punch = finite(contrast, 1, 0, 1);
    const rate = finite(speed, 1, 0);
    const alpha = finite(opacity, 1, 0, 1);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0;
    let height = 0;
    let frame = 0;
    let count = 0;
    let previous = 0;
    let elapsed = 0;
    let visible = false;
    const buckets: (number | string)[][] = TIERS.map(() => []);

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.font = `400 ${cw * 1.25}px ui-monospace, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = ink;
      buckets.forEach((b) => (b.length = 0));
      const columns = Math.ceil(width / cw) + 1;
      const rows = Math.ceil(height / ch) + 1;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < columns; col++) {
          let bits = 0;
          let sum = 0;
          for (let dot = 0; dot < 8; dot++) {
            const sx = col + (dot < 4 ? 0.25 : 0.75);
            const sy = row + ((dot % 4) + 0.5) / 4;
            const raw = (field(sx * zoom * 2, sy * zoom * 3.2, elapsed) + 1.55) / 3.1;
            // the s-curve pushes mid-tones apart so hills read as hills, not haze
            const curved = raw < 0.5 ? 2 * raw * raw : 1 - 2 * (1 - raw) * (1 - raw);
            const v = raw + (curved - raw) * punch;
            sum += v;
            if (v > DOT_ORDER[dot]) bits |= DOT_BITS[dot];
          }
          // one faint dot keeps valleys reading as ground rather than holes
          if (!bits && !floor) continue;
          if (!bits) bits = 0x02;
          const mean = sum / 8;
          for (let i = TIERS.length - 1; i >= 0; i--) {
            if (mean >= TIERS[i].min) {
              buckets[i].push(String.fromCharCode(0x2800 + bits), col * cw + cw / 2, row * ch + ch / 2);
              break;
            }
          }
        }
      }
      buckets.forEach((b, i) => {
        ctx.globalAlpha = alpha * TIERS[i].alpha;
        for (let j = 0; j < b.length; j += 3) ctx.fillText(b[j] as string, b[j + 1] as number, b[j + 2] as number);
      });
      ctx.globalAlpha = 1;
    };
    const tick = (now: number) => {
      elapsed += Math.min((now - previous) / 1000, 0.1) * rate;
      previous = now;
      // every second frame is plenty for a texture this slow
      if (++count % 2 === 0) draw();
      frame = requestAnimationFrame(tick);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      if (reduced.matches) elapsed = 0;
      draw();
      if (!paused && rate > 0 && visible && !document.hidden && !reduced.matches) {
        previous = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
    const resize = () => {
      width = host.clientWidth;
      height = host.clientHeight;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };
    const resizer = new ResizeObserver(resize);
    resizer.observe(host);
    resize();
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    io.observe(host);
    reduced.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      cancelAnimationFrame(frame);
      resizer.disconnect();
      io.disconnect();
      reduced.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [ink, cellSize, scale, contrast, floor, speed, opacity, paused]);

  return (
    <div
      ref={hostRef}
      data-slot="braille-hills"
      className={cn("relative isolate size-full overflow-hidden", className)}
      style={{ backgroundColor: ground, ...style }}
      {...props}
    >
      <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
      {children && <div className="relative z-10 size-full">{children}</div>}
    </div>
  );
}
