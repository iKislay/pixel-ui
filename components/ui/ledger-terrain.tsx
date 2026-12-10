"use client";

import { useEffect, useRef, useSyncExternalStore, type ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type LedgerTerrainProps = ComponentProps<"div"> & {
  theme?: "auto" | "light" | "dark";
  glyphs?: string;
  color?: string;
  background?: string;
  speed?: number;
  opacity?: number;
  cellWidth?: number;
  cellHeight?: number;
  fontSize?: number;
  fontFamily?: string;
  scale?: number;
  contourSpacing?: number;
  paused?: boolean;
};

const THRESHOLDS = [15, 50, 100, 160];
const RAMP = [0.1, 0.22, 0.5, 1];
const THEMES = {
  dark: { color: "#959089", background: "#0c0c0b" },
  light: { color: "#3d3a36", background: "#f4f2ee" },
};

const onThemeChange = (notify: () => void) => {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
};
const useDark = (theme: "auto" | "light" | "dark") => {
  const auto = useSyncExternalStore(onThemeChange, () => document.documentElement.classList.contains("dark"), () => false);
  return theme === "auto" ? auto : theme === "dark";
};

const rgb = (hex: string) => (/^#[0-9a-f]{6}$/i.test(hex) ? [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) : null);
const mix = (from: string, to: string, t: number) => {
  const a = rgb(from);
  const b = rgb(to);
  if (!a || !b) return to;
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;
};

function waves(x: number, y: number, t: number) {
  return (
    Math.sin(0.8 * x + 0.3 * t) * Math.cos(0.6 * y + 0.2 * t) * 0.5 +
    0.25 * Math.sin(1.6 * x + 1.2 * y + 0.15 * t) +
    Math.sin(0.3 * x - 0.4 * t) * Math.cos(0.4 * y + 0.25 * t) * 0.6 +
    0.3 * Math.sin(0.5 * (x + y) + 0.35 * t) +
    Math.sin(2.5 * x + 0.1 * t) * Math.cos(2.8 * y - 0.12 * t) * 0.15
  );
}

function brightness(x: number, y: number, t: number, spacing: number) {
  const field = waves(x, y, t) + 0.4 * waves(x * 2.2, y * 2.2, t * 0.7) + 0.15 * waves(x * 4.5, y * 4.5, t * 0.4);
  const value = Math.max(0, Math.min(1, (field + 1.8) / 3.6));
  const band = (value % spacing) / spacing;
  const contour = band < 0.12 || band > 0.88;
  let light = Math.round(contour ? 200 * value + 55 : 140 * value);
  if (contour) {
    const dx = waves(x + 0.01, y, t) - waves(x - 0.01, y, t);
    const dy = waves(x, y + 0.01, t) - waves(x, y - 0.01, t);
    const slope = 12 * Math.hypot(dx, dy);
    if (slope > 0.5) light = Math.min(255, light + Math.round(40 * slope));
  }
  return light;
}

const finite = (value: number, fallback: number, min: number) => (Number.isFinite(value) ? Math.max(min, value) : fallback);

export function LedgerTerrain({
  theme = "auto",
  glyphs = "·/$£",
  color,
  background,
  speed = 0.9,
  opacity = 1,
  cellWidth = 12,
  cellHeight = 14,
  fontSize = 12,
  fontFamily = "ui-monospace, monospace",
  scale = 0.13,
  contourSpacing = 0.08,
  paused = false,
  className,
  style,
  children,
  ...props
}: LedgerTerrainProps) {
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
    const chars = Array.from(glyphs.padEnd(4, " ")).slice(0, 4);
    // ground to ridge: each glyph tier is the ink mixed further out of the background
    const tones = RAMP.map((t) => mix(ground, ink, t));
    const cw = finite(cellWidth, 12, 4);
    const ch = finite(cellHeight, 14, 4);
    const size = finite(fontSize, 12, 1);
    const zoom = finite(scale, 0.13, 0.001);
    const spacing = finite(contourSpacing, 0.08, 0.001);
    const rate = finite(speed, 0.9, 0);
    const alpha = Number.isFinite(opacity) ? Math.max(0, Math.min(1, opacity)) : 1;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0;
    let height = 0;
    let frame = 0;
    let count = 0;
    let previous = 0;
    let elapsed = 0;
    let visible = false;
    // one fillStyle per tier instead of one per cell
    const buckets: number[][] = THRESHOLDS.map(() => []);

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.font = `400 ${size}px ${fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.globalAlpha = alpha;
      buckets.forEach((b) => (b.length = 0));
      const columns = Math.ceil(width / cw) + 1;
      const rows = Math.ceil(height / ch) + 1;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < columns; col++) {
          const value = brightness((col + 0.5) * zoom, (row + 0.5) * zoom, elapsed, spacing);
          for (let i = THRESHOLDS.length - 1; i >= 0; i--) {
            if (value >= THRESHOLDS[i]) {
              buckets[i].push(col * cw + cw / 2, row * ch + ch / 2);
              break;
            }
          }
        }
      }
      buckets.forEach((b, i) => {
        ctx.fillStyle = tones[i];
        for (let j = 0; j < b.length; j += 2) ctx.fillText(chars[i], b[j], b[j + 1]);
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
  }, [glyphs, ink, ground, speed, opacity, cellWidth, cellHeight, fontSize, fontFamily, scale, contourSpacing, paused]);

  return (
    <div
      ref={hostRef}
      data-slot="ledger-terrain"
      className={cn("relative isolate size-full overflow-hidden", className)}
      style={{ backgroundColor: ground, ...style }}
      {...props}
    >
      <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
      {children && <div className="relative z-10 size-full">{children}</div>}
    </div>
  );
}
