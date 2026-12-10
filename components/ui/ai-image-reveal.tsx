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
type Particle = {
  angle: number;
  orbit: number;
  lift: number;
  speed: number;
  phase: number;
  size: number;
  color: RGB;
  glow: HTMLCanvasElement;
  cell: number;
  dist: number;
  delay: number;
  swoop: number;
};
type Stage = "gather" | "resolve" | "done";

const PALETTE = ["#a78bfa", "#818cf8", "#60a5fa", "#22d3ee", "#f472b6", "#fbbf24"];
const CELL = 12;
const FLIGHT = 0.32;
const FRONT = 0.5;
const SOFT = 0.25;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const smooth = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function hex(value: string): RGB {
  let h = value.replace("#", "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return Number.isNaN(n) || h.length !== 6 ? [128, 128, 128] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// a soft halo drawn once per color, so glowing thousands of particles stays a cheap drawImage
function sprite([r, g, b]: RGB) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, `rgba(${r},${g},${b},1)`);
  grad.addColorStop(0.15, `rgba(${r},${g},${b},0.75)`);
  grad.addColorStop(0.4, `rgba(${r},${g},${b},0.16)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return c;
}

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

function makeParticles(cols: number, rows: number, w: number, h: number, palette: RGB[]): Particle[] {
  const glows = palette.map(sprite);
  const count = cols * rows;
  const cells = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  const reach = Math.hypot(w, h) / 2;
  return cells.map((cell) => {
    const orbit = 0.12 + 0.88 * Math.sqrt(Math.random());
    const pick = Math.floor(Math.random() * palette.length);
    const dist = Math.hypot(((cell % cols) + 0.5) * (w / cols) - w / 2, (Math.floor(cell / cols) + 0.5) * (h / rows) - h / 2) / reach;
    return {
      angle: Math.random() * Math.PI * 2,
      orbit,
      lift: ((Math.random() + Math.random() + Math.random()) / 1.5 - 1) * (1 - orbit * 0.6) * 0.22,
      speed: (0.16 + Math.random() * 0.1) / (0.25 + orbit),
      phase: Math.random() * Math.PI * 2,
      size: 0.8 + Math.random() * 1.4,
      color: palette[pick],
      glow: glows[pick],
      cell,
      dist,
      delay: dist * 0.3 + Math.random() * 0.1,
      swoop: (Math.random() < 0.5 ? -1 : 1) * (0.12 + Math.random() * 0.18),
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
  const imgRef = React.useRef<HTMLImageElement>(null);
  const field = React.useRef<{ key: string; particles: Particle[]; flash: HTMLCanvasElement } | null>(null);
  const callbacks = React.useRef({ onReveal, onImageError });
  const [size, setSize] = React.useState({ w: 0, h: 0 });
  const [loaded, setLoaded] = React.useState<{ src: string; img: HTMLImageElement } | null>(null);
  const [run, setRun] = React.useState(0);
  const [stage, setStage] = React.useState<{ key: string; value: Stage }>({ key: "", value: "gather" });

  const img = src && loaded?.src === src ? loaded.img : null;
  const ready = !!img && !(generating ?? !src);
  const runKey = `${src}|${run}`;
  const current = ready && stage.key === runKey ? stage.value : "gather";
  const isDone = current === "done";
  const paletteKey = (colors?.length ? colors : PALETTE).join(",");

  React.useEffect(() => {
    callbacks.current = { onReveal, onImageError };
  });

  React.useImperativeHandle(ref, () => ({ replay: () => setRun((r) => r + 1) }), []);

  React.useEffect(() => {
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ w: Math.round(width), h: Math.round(height) });
    });
    ro.observe(frameRef.current!);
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

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const { w, h } = size;
    if (!canvas || !w || !h || isDone) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cell = CELL / Math.sqrt(clamp(density, 0.4, 2));
    const cols = Math.max(4, Math.round(w / cell));
    const rows = Math.max(4, Math.round(h / cell));
    const cw = w / cols;
    const ch = h / rows;
    const dot = Math.min(cw, ch) * 0.46;
    const key = `${cols}x${rows}|${w}x${h}|${paletteKey}`;
    if (field.current?.key !== key)
      field.current = { key, particles: makeParticles(cols, rows, w, h, paletteKey.split(",").map(hex)), flash: sprite([255, 255, 255]) };
    const { particles, flash } = field.current;
    const n = particles.length;
    const xs = new Float32Array(n);
    const ys = new Float32Array(n);
    const rs = new Float32Array(n);
    const halo = new Float32Array(n);
    const core = new Float32Array(n);
    const pops = new Float32Array(n);
    const fills: string[] = new Array(n);
    const sampled = ready && img ? sample(img, cols, rows) : null;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cx = w / 2;
    const cy = h / 2;
    const reach = Math.hypot(w, h) / 2;
    let start = 0;
    let resolving = false;
    let raf = 0;

    const paint = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < n; i++) {
        if (halo[i] <= 0.01) continue;
        const g = rs[i] * 9;
        ctx.globalAlpha = halo[i];
        ctx.drawImage(particles[i].glow, xs[i] - g / 2, ys[i] - g / 2, g, g);
      }
      ctx.globalCompositeOperation = "source-over";
      for (let i = 0; i < n; i++) {
        if (core[i] <= 0.01) continue;
        ctx.globalAlpha = core[i];
        ctx.fillStyle = fills[i];
        ctx.beginPath();
        ctx.arc(xs[i], ys[i], rs[i], 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < n; i++) {
        if (pops[i] <= 0.01) continue;
        const g = dot * 7;
        ctx.globalAlpha = pops[i];
        ctx.drawImage(flash, xs[i] - g / 2, ys[i] - g / 2, g, g);
      }
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
    };

    // a tilted disc seen from slightly above, so the swirl reads as depth instead of a flat spin
    const orbit = (p: Particle, t: number, out: number[]) => {
      const a = p.angle + t * p.speed;
      const depth = (Math.sin(a) + 1) / 2;
      const r = p.orbit * Math.min(w * 0.42, h * 0.95) * (1 + 0.03 * Math.sin(t * 0.8));
      out[0] = cx + Math.cos(a) * r;
      out[1] = cy + Math.sin(a) * r * 0.3 + p.lift * h + Math.sin(t * 0.9 + p.phase) * 2;
      out[2] = 0.6 + 0.6 * depth;
      out[3] = 0.35 + 0.65 * depth * (0.6 + 0.4 * Math.sin(t * 2.2 + p.phase) ** 2);
    };
    const at = [0, 0, 0, 0];

    const style = (f: number) => {
      const el = imgRef.current;
      if (!el) return;
      const edge = f * (1 + SOFT) * reach;
      el.style.opacity = f > 0 ? "1" : "0";
      el.style.filter = `blur(${(1 - f) * 12}px) saturate(${1 + (1 - f) * 0.4})`;
      el.style.transform = `scale(${1.06 - 0.06 * f})`;
      el.style.maskImage = `radial-gradient(circle at 50% 50%, #000 ${edge - SOFT * reach}px, transparent ${edge}px)`;
    };

    const tick = (now: number) => {
      const t = now / 1000;
      if (!ready || !img) {
        for (let i = 0; i < n; i++) {
          const p = particles[i];
          orbit(p, t, at);
          xs[i] = at[0];
          ys[i] = at[1];
          rs[i] = p.size * at[2];
          halo[i] = at[3] * 0.55;
          core[i] = at[3];
          pops[i] = 0;
          fills[i] = `rgb(${p.color})`;
        }
        paint();
        setStage((s) => (s.value === "gather" ? s : { key: "", value: "gather" }));
      } else {
        start ||= now;
        const time = reduce ? 1 : (now - start) / 1000 / Math.max(0.1, duration);
        const f = ease(clamp((time - FRONT) / (1 - FRONT)));
        const front = f * (1 + SOFT);
        for (let i = 0; i < n; i++) {
          const p = particles[i];
          orbit(p, t, at);
          const e = ease(clamp((time - p.delay) / FLIGHT));
          const tx = ((p.cell % cols) + 0.5) * cw;
          const ty = (Math.floor(p.cell / cols) + 0.5) * ch;
          const dx = tx - at[0];
          const dy = ty - at[1];
          const arc = Math.sin(Math.PI * e) * p.swoop;
          const gone = smooth(clamp((front - p.dist) / SOFT));
          const to = sampled?.[p.cell] ?? p.color;
          xs[i] = at[0] + dx * e - dy * arc;
          ys[i] = at[1] + dy * e + dx * arc;
          rs[i] = mix(p.size * at[2], dot, e) * (1 - 0.4 * gone);
          halo[i] = mix(at[3] * 0.55, 0.05, e) * (1 - gone);
          core[i] = mix(at[3], 1, e) * (1 - gone);
          pops[i] = Math.sin(Math.PI * gone) * 0.22;
          fills[i] = `rgb(${mix(p.color[0], to[0], e)},${mix(p.color[1], to[1], e)},${mix(p.color[2], to[2], e)})`;
        }
        paint();
        style(f);
        if (time >= FRONT && !resolving) {
          resolving = true;
          setStage({ key: runKey, value: "resolve" });
        }
        if (time >= 1) {
          if (imgRef.current) imgRef.current.style.cssText = "";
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
        className="relative w-full overflow-hidden rounded-2xl bg-neutral-950 ring-1 ring-white/10"
        style={{ aspectRatio: String(aspectRatio) }}
      >
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(129,140,248,0.14),transparent_65%)]"
        />
        {img && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={imgRef}
            src={img.src}
            alt={alt}
            crossOrigin={crossOrigin || undefined}
            className={cn("absolute inset-0 size-full object-cover will-change-[filter,transform]", !isDone && "opacity-0")}
          />
        )}
        <canvas ref={canvasRef} aria-hidden className={cn("absolute inset-0 size-full", isDone && "hidden")} />
        <span
          role="status"
          aria-hidden={current !== "gather"}
          className={cn(
            "absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-white/90 ring-1 ring-white/15 backdrop-blur-md transition-[opacity,translate] duration-500",
            current !== "gather" && "-translate-y-1 opacity-0",
          )}
        >
          <Sparkles className="size-3.5 motion-safe:animate-pulse" aria-hidden />
          {generatingLabel}
        </span>
      </div>
      {prompt && <figcaption className="text-sm text-muted-foreground">{prompt}</figcaption>}
    </figure>
  );
}
