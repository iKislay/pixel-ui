"use client";

import * as React from "react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export type AIImageRevealHandle = { replay: () => void };

export type AIImageRevealProps = Omit<React.HTMLAttributes<HTMLElement>, "children"> & {
  src?: string | null;
  alt?: string;
  generating?: boolean;
  aspectRatio?: number;
  prompt?: string;
  generatingLabel?: string;
  colors?: string[];
  density?: number;
  duration?: number;
  crossOrigin?: "anonymous" | "use-credentials" | "";
  onReveal?: () => void;
  onImageError?: () => void;
  ref?: React.Ref<AIImageRevealHandle>;
};

type RGB = [number, number, number];
type Particle = { angle: number; radius: number; speed: number; phase: number; size: number; color: RGB; cell: number; delay: number };
type Stage = "gather" | "resolve" | "done";

const PALETTE = ["#8b5cf6", "#6366f1", "#3b82f6", "#06b6d4", "#ec4899", "#f59e0b"];
const CELL = 12;
const GATHER = 0.55;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function hex(value: string): RGB {
  let h = value.replace("#", "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return Number.isNaN(n) || h.length !== 6 ? [128, 128, 128] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// matches object-cover on the finished img, so the last frame and the img line up
function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number) {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * s;
  const dh = img.naturalHeight * s;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

function sample(img: HTMLImageElement, cols: number, rows: number): RGB[] | null {
  const off = document.createElement("canvas");
  off.width = cols;
  off.height = rows;
  const ctx = off.getContext("2d")!;
  drawCover(ctx, img, cols, rows);
  try {
    const data = ctx.getImageData(0, 0, cols, rows).data;
    return Array.from({ length: cols * rows }, (_, i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]);
  } catch {
    // a cross-origin image without cors taints the canvas; particles keep their palette colors
    return null;
  }
}

function makeParticles(cols: number, rows: number, palette: RGB[]): Particle[] {
  const count = cols * rows;
  const cells = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return cells.map((cell) => {
    const radius = Math.sqrt(Math.random());
    const cx = ((cell % cols) + 0.5) / cols - 0.5;
    const cy = (Math.floor(cell / cols) + 0.5) / rows - 0.5;
    return {
      angle: Math.random() * Math.PI * 2,
      radius,
      speed: (0.25 + Math.random() * 0.35) / (0.4 + radius),
      phase: Math.random() * Math.PI * 2,
      size: 1.5 + Math.random() * 2.5,
      color: palette[Math.floor(Math.random() * palette.length)],
      cell,
      delay: Math.hypot(cx, cy) * 0.64 + Math.random() * 0.15,
    };
  });
}

export function AIImageReveal({
  src,
  alt = "",
  generating,
  aspectRatio = 1,
  prompt,
  generatingLabel = "Generating…",
  colors,
  density = 1,
  duration = 3.2,
  crossOrigin = "anonymous",
  onReveal,
  onImageError,
  ref,
  className,
  ...props
}: AIImageRevealProps) {
  const frameRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const field = React.useRef<{ key: string; particles: Particle[] } | null>(null);
  const callbacks = React.useRef({ onReveal, onImageError });
  const [size, setSize] = React.useState({ w: 0, h: 0 });
  const [loaded, setLoaded] = React.useState<{ src: string; img: HTMLImageElement } | null>(null);
  const [run, setRun] = React.useState(0);
  const [stage, setStage] = React.useState<{ key: string; value: Stage }>({ key: "", value: "gather" });

  const img = src && loaded?.src === src ? loaded.img : null;
  const ready = !!img && !(generating ?? !src);
  const runKey = `${src}|${run}`;
  const current = ready && stage.key === runKey ? stage.value : "gather";
  const paletteKey = (colors?.length ? colors : PALETTE).join(",");

  React.useEffect(() => {
    callbacks.current = { onReveal, onImageError };
  });

  React.useImperativeHandle(ref, () => ({ replay: () => setRun((r) => r + 1) }), []);

  React.useEffect(() => {
    const frame = frameRef.current!;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ w: Math.round(width), h: Math.round(height) });
    });
    ro.observe(frame);
    return () => ro.disconnect();
  }, []);

  React.useEffect(() => {
    if (!src) return;
    const el = new Image();
    if (crossOrigin) el.crossOrigin = crossOrigin;
    el.decoding = "async";
    el.onload = () => setLoaded({ src, img: el });
    el.onerror = () => callbacks.current.onImageError?.();
    el.src = src;
    return () => {
      el.onload = el.onerror = null;
    };
  }, [src, crossOrigin]);

  const isDone = current === "done";

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const { w, h } = size;
    if (!canvas || !w || !h || isDone) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cell = CELL / Math.sqrt(clamp(density, 0.4, 2));
    const cols = Math.max(4, Math.round(w / cell));
    const rows = Math.max(4, Math.round(h / cell));
    const cw = w / cols;
    const ch = h / rows;
    const key = `${cols}x${rows}|${paletteKey}`;
    if (field.current?.key !== key) field.current = { key, particles: makeParticles(cols, rows, paletteKey.split(",").map(hex)) };
    const particles = field.current.particles;
    const sampled = ready && img ? sample(img, cols, rows) : null;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const off = document.createElement("canvas");
    const offCtx = off.getContext("2d")!;
    const cx = w / 2;
    const cy = h / 2;
    const reach = Math.min(w, h) * 0.38;
    let start = 0;
    let resolving = false;
    let raf = 0;

    const cloud = (p: Particle, t: number) => {
      const a = p.angle + t * p.speed;
      const r = p.radius * reach * (1 + 0.08 * Math.sin(t * 1.3 + p.phase));
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.85];
    };

    const drawCloud = (t: number) => {
      for (const p of particles) {
        const [x, y] = cloud(p, t);
        ctx.globalAlpha = 0.45 + 0.4 * Math.sin(t * 2 + p.phase) ** 2;
        ctx.fillStyle = `rgb(${p.color})`;
        ctx.fillRect(x - p.size / 2, y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;
    };

    const drawGather = (g: number, t: number) => {
      for (const p of particles) {
        const e = ease(clamp((g - p.delay) / 0.4));
        const [x0, y0] = cloud(p, t);
        const x = mix(x0, ((p.cell % cols) + 0.5) * cw, e);
        const y = mix(y0, (Math.floor(p.cell / cols) + 0.5) * ch, e);
        const sw = mix(p.size, cw + 0.5, e * e);
        const sh = mix(p.size, ch + 0.5, e * e);
        const to = sampled?.[p.cell] ?? p.color;
        ctx.globalAlpha = mix(0.8, 1, e);
        ctx.fillStyle = `rgb(${mix(p.color[0], to[0], e)},${mix(p.color[1], to[1], e)},${mix(p.color[2], to[2], e)})`;
        ctx.fillRect(x - sw / 2, y - sh / 2, sw, sh);
      }
      ctx.globalAlpha = 1;
    };

    const drawResolve = (r: number, image: HTMLImageElement) => {
      // blocks shrink geometrically so each step reads as a sharper pass, not a linear blur
      const f = (w / cols) ** ease(r);
      if (f >= (w / cols) * 0.95) drawCover(ctx, image, w, h);
      else {
        off.width = Math.max(1, Math.round(cols * f));
        off.height = Math.max(1, Math.round(rows * f));
        drawCover(offCtx, image, off.width, off.height);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(off, 0, 0, w, h);
        ctx.imageSmoothingEnabled = true;
      }
      const noise = (1 - r) ** 2 * 0.5;
      for (let i = 0; i < cols * rows; i++) {
        if (Math.random() > noise) continue;
        ctx.fillStyle = Math.random() < 0.5 ? `rgba(255,255,255,${Math.random() * 0.3})` : `rgba(0,0,0,${Math.random() * 0.3})`;
        ctx.fillRect((i % cols) * cw, Math.floor(i / cols) * ch, cw, ch);
      }
    };

    const tick = (now: number) => {
      const t = now / 1000;
      ctx.clearRect(0, 0, w, h);
      if (!ready || !img) {
        drawCloud(t);
        setStage((s) => (s.value === "gather" ? s : { key: "", value: "gather" }));
      } else {
        start ||= now;
        const p = reduce ? 1 : (now - start) / 1000 / Math.max(0.1, duration);
        if (p < GATHER) drawGather(p / GATHER, t);
        else if (p < 1) {
          if (!resolving) {
            resolving = true;
            setStage({ key: runKey, value: "resolve" });
          }
          drawResolve((p - GATHER) / (1 - GATHER), img);
        } else {
          drawCover(ctx, img, w, h);
          setStage({ key: runKey, value: "done" });
          callbacks.current.onReveal?.();
          return;
        }
      }
      if (!reduce) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [size, ready, img, runKey, isDone, density, duration, paletteKey]);

  return (
    <figure
      data-slot="ai-image-reveal"
      aria-busy={!isDone}
      className={cn("flex w-full flex-col gap-3", className)}
      {...props}
    >
      <div
        ref={frameRef}
        className="relative w-full overflow-hidden rounded-2xl bg-muted"
        style={{ aspectRatio: String(aspectRatio) }}
      >
        {img && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={img.src}
            alt={alt}
            crossOrigin={crossOrigin || undefined}
            className={cn("absolute inset-0 size-full object-cover", !isDone && "opacity-0")}
          />
        )}
        <canvas
          ref={canvasRef}
          aria-hidden
          className={cn("absolute inset-0 size-full", isDone && "opacity-0")}
        />
        {current === "gather" && (
          <span
            role="status"
            className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-background/80 px-2.5 py-1 text-xs font-medium text-foreground shadow-xs backdrop-blur"
          >
            <Sparkles className="size-3.5 motion-safe:animate-pulse" aria-hidden />
            {generatingLabel}
          </span>
        )}
      </div>
      {prompt && <figcaption className="text-sm text-muted-foreground">{prompt}</figcaption>}
    </figure>
  );
}
