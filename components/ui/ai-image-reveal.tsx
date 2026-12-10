"use client";

import * as React from "react";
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
  pick: number;
  cell: number;
  delay: number;
  swoop: number;
};
const PALETTE = ["#a78bfa", "#818cf8", "#60a5fa", "#22d3ee", "#f472b6", "#fbbf24"];
// deeper shades of the same hues, so the dots keep their contrast on a light frame
const LIGHT_PALETTE = ["#7c3aed", "#4f46e5", "#2563eb", "#0891b2", "#db2777", "#d97706"];
const FADE_MS = 600;
const CELL = 12;
const FLIGHT = 0.32;
const SETTLE = 0.5;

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

function cover(img: HTMLImageElement, w: number, h: number) {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  return { dw: img.naturalWidth * s, dh: img.naturalHeight * s };
}

function sample(img: HTMLImageElement, cols: number, rows: number): RGB[] | null {
  const off = document.createElement("canvas");
  off.width = cols;
  off.height = rows;
  const ctx = off.getContext("2d")!;
  const { dw, dh } = cover(img, cols, rows);
  ctx.drawImage(img, (cols - dw) / 2, (rows - dh) / 2, dw, dh);
  try {
    const data = ctx.getImageData(0, 0, cols, rows).data;
    return Array.from({ length: cols * rows }, (_, i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]);
  } catch {
    // a cross-origin image without cors taints the canvas; particles keep their palette colors
    return null;
  }
}

// busy parts of the picture melt first, with jitter so no shape or sweep shows in the order
function meltOrder(colors: RGB[] | null, cols: number, rows: number) {
  const n = cols * rows;
  const order = new Float32Array(n);
  if (!colors) {
    for (let i = 0; i < n; i++) order[i] = Math.random();
    return order;
  }
  const lum = colors.map(([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b);
  const detail = lum.map((l, i) => {
    const x = i % cols;
    const y = Math.floor(i / cols);
    let d = 0;
    if (x > 0) d += Math.abs(l - lum[i - 1]);
    if (x < cols - 1) d += Math.abs(l - lum[i + 1]);
    if (y > 0) d += Math.abs(l - lum[i - cols]);
    if (y < rows - 1) d += Math.abs(l - lum[i + cols]);
    return d + Math.random() * 40;
  });
  const ranked = Array.from({ length: n }, (_, i) => i).sort((a, b) => detail[b] - detail[a]);
  ranked.forEach((cell, rank) => (order[cell] = rank / Math.max(1, n - 1)));
  return order;
}

const MOTION = "(prefers-reduced-motion: reduce)";
const watchMotion = (change: () => void) => {
  const query = window.matchMedia(MOTION);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
};

function makeTone(colors: string[]) {
  const rgb = colors.map(hex);
  return { colors: rgb, fills: rgb.map((c) => `rgb(${c})`), glows: rgb.map(sprite) };
}

function makeParticles(cols: number, rows: number, hues: number): Particle[] {
  const count = cols * rows;
  const cells = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return cells.map((cell) => {
    const orbit = 0.12 + 0.88 * Math.sqrt(Math.random());
    return {
      angle: Math.random() * Math.PI * 2,
      orbit,
      lift: ((Math.random() + Math.random() + Math.random()) / 1.5 - 1) * (1 - orbit * 0.6) * 0.22,
      speed: (0.16 + Math.random() * 0.1) / (0.25 + orbit),
      phase: Math.random() * Math.PI * 2,
      size: 0.8 + Math.random() * 1.4,
      pick: Math.floor(Math.random() * hues),
      cell,
      delay: Math.random() * 0.36,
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
  const field = React.useRef<{
    key: string;
    particles: Particle[];
    tones: { dark: ReturnType<typeof makeTone>; light: ReturnType<typeof makeTone> };
  } | null>(null);
  const callbacks = React.useRef({ onReveal, onImageError });
  const [size, setSize] = React.useState({ w: 0, h: 0 });
  const [loaded, setLoaded] = React.useState<{ src: string; img: HTMLImageElement } | null>(null);
  const [run, setRun] = React.useState(0);
  const [doneFor, setDoneFor] = React.useState("");
  const reduce = React.useSyncExternalStore(watchMotion, () => window.matchMedia(MOTION).matches, () => false);

  const img = src && loaded?.src === src ? loaded.img : null;
  const ready = !!img && !(generating ?? !src);
  const runKey = `${src}|${run}`;
  const isDone = ready && doneFor === runKey;
  const paletteKey = colors?.length ? colors.join(",") : "";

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
    const frame = frameRef.current;
    const { w, h } = size;
    if (!canvas || !frame || !w || !h || isDone) return;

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
    if (field.current?.key !== key) {
      const own = paletteKey ? paletteKey.split(",") : null;
      field.current = {
        key,
        particles: makeParticles(cols, rows, own?.length ?? PALETTE.length),
        tones: { dark: makeTone(own ?? PALETTE), light: makeTone(own ?? LIGHT_PALETTE) },
      };
    }
    const { particles, tones } = field.current;
    const css = getComputedStyle(frame);
    // the frame's own background decides the theme, so any dark-mode setup the app uses just works
    const isDark = () => {
      const [r, g, b] = (css.backgroundColor.match(/[\d.]+/g) ?? ["0", "0", "0"]).map(Number);
      return 0.299 * r + 0.587 * g + 0.114 * b < 128;
    };
    let dark = isDark();
    let tone = dark ? tones.dark : tones.light;
    const n = particles.length;
    const xs = new Float32Array(n);
    const ys = new Float32Array(n);
    const rs = new Float32Array(n);
    const halo = new Float32Array(n);
    const core = new Float32Array(n);
    const fills: string[] = new Array(n);
    // reduced motion freezes the galaxy at one moment and only fades, with no dot moving
    const still = reduce ? 1.6 : null;
    const sampled = ready && img && !reduce ? sample(img, cols, rows) : null;
    const melt = meltOrder(sampled, cols, rows);
    const cx = w / 2;
    const cy = h / 2;
    let start = 0;
    let raf = 0;
    let drawn = false;

    // additive light would wash out to white on a light frame, so there the glow is a soft tint instead
    const paint = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = dark ? "lighter" : "source-over";
      const glow = dark ? 1 : 0.35;
      for (let i = 0; i < n; i++) {
        if (halo[i] <= 0.01) continue;
        const g = rs[i] * 9;
        ctx.globalAlpha = halo[i] * glow;
        ctx.drawImage(tone.glows[particles[i].pick], xs[i] - g / 2, ys[i] - g / 2, g, g);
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

    const focus = (f: number) => {
      const el = imgRef.current;
      if (!el) return;
      el.style.opacity = String(f);
      if (reduce) return;
      el.style.filter = `blur(${(1 - f) * 10}px)`;
      el.style.transform = `scale(${1.03 - 0.03 * f})`;
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const t = still ?? now / 1000;
      const wasDark = dark;
      dark = isDark();
      tone = dark ? tones.dark : tones.light;
      if (!ready || !img) {
        // a still galaxy only needs painting again when the theme flips
        if (reduce && drawn && wasDark === dark) return;
        drawn = true;
        for (let i = 0; i < n; i++) {
          const p = particles[i];
          orbit(p, t, at);
          xs[i] = at[0];
          ys[i] = at[1];
          rs[i] = p.size * at[2];
          halo[i] = at[3] * 0.55;
          core[i] = at[3];
          fills[i] = tone.fills[p.pick];
        }
        paint();
        setDoneFor((d) => (d ? "" : d));
      } else {
        start ||= now;
        const time = reduce ? (now - start) / FADE_MS : (now - start) / 1000 / Math.max(0.1, duration);
        const f = reduce ? smooth(clamp(time)) : ease(clamp((time - SETTLE) / (1 - SETTLE)));
        for (let i = 0; i < n; i++) {
          const p = particles[i];
          orbit(p, t, at);
          const e = reduce ? 0 : ease(clamp((time - p.delay) / FLIGHT));
          const from = tone.colors[p.pick];
          const dx = ((p.cell % cols) + 0.5) * cw - at[0];
          const dy = (Math.floor(p.cell / cols) + 0.5) * ch - at[1];
          const arc = Math.sin(Math.PI * e) * p.swoop;
          const to = sampled?.[p.cell] ?? from;
          const fade = reduce ? 1 - f : 1 - smooth(clamp((f - melt[p.cell] * 0.6) / 0.4));
          xs[i] = at[0] + dx * e - dy * arc;
          ys[i] = at[1] + dy * e + dx * arc;
          rs[i] = mix(p.size * at[2], dot, e) * (reduce ? 1 : 0.7 + 0.3 * fade);
          halo[i] = mix(at[3] * 0.55, 0.05, e) * fade;
          core[i] = mix(at[3], 1, e) * fade;
          fills[i] = `rgb(${mix(from[0], to[0], e)},${mix(from[1], to[1], e)},${mix(from[2], to[2], e)})`;
        }
        paint();
        if (f > 0) focus(f);
        if (time >= 1) {
          if (imgRef.current) imgRef.current.style.cssText = "";
          cancelAnimationFrame(raf);
          setDoneFor(runKey);
          callbacks.current.onReveal?.();
        }
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [size, ready, img, runKey, isDone, density, duration, paletteKey, reduce]);

  return (
    <figure
      data-slot="ai-image-reveal"
      aria-busy={!isDone}
      className={cn("flex w-full flex-col gap-3", className)}
      {...props}
    >
      <div
        ref={frameRef}
        className="relative w-full overflow-hidden rounded-2xl bg-neutral-100 ring-1 ring-black/5 dark:bg-neutral-950 dark:ring-white/10"
        style={{ aspectRatio: String(aspectRatio) }}
      >
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.08),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(129,140,248,0.14),transparent_65%)]"
        />
        {img && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={imgRef}
            src={img.src}
            alt={alt}
            crossOrigin={crossOrigin || undefined}
            className={cn("absolute inset-0 size-full object-cover", !isDone && "opacity-0")}
          />
        )}
        <canvas ref={canvasRef} aria-hidden className={cn("absolute inset-0 size-full", isDone && "hidden")} />
        <span role="status" className="sr-only">
          {isDone ? "" : generatingLabel}
        </span>
      </div>
      {prompt && <figcaption className="text-sm text-muted-foreground">{prompt}</figcaption>}
    </figure>
  );
}
