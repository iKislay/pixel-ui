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
  color: RGB;
  glow: HTMLCanvasElement;
  cell: number;
  delay: number;
  swoop: number;
};
type Lens = {
  draw: (dots: HTMLCanvasElement, front: number, band: number, time: number, end: number) => void;
  dispose: () => void;
};

const PALETTE = ["#a78bfa", "#818cf8", "#60a5fa", "#22d3ee", "#f472b6", "#fbbf24"];
const CELL = 12;
const FLIGHT = 0.32;
const WAVE = 0.45;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const smooth = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const VERT = `#version 300 es
in vec2 a;
out vec2 v;
void main() { v = vec2(a.x * 0.5 + 0.5, 0.5 - a.y * 0.5); gl_Position = vec4(a, 0.0, 1.0); }`;

// the wave is a lens: it swells what is under the front, splits its colours, and leaves the image sharpening behind
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uImg;
uniform sampler2D uDots;
uniform vec2 uSize;
uniform vec2 uCover;
uniform vec2 uShift;
uniform float uFront;
uniform float uBand;
uniform float uTime;
uniform float uEnd;
in vec2 v;
out vec4 o;

vec3 hue(float t) { return 0.55 + 0.45 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67))); }
vec3 pic(vec2 p, float lod) { return textureLod(uImg, p / uCover + uShift, lod).rgb; }
vec3 dots(vec2 p) { vec4 d = texture(uDots, p / uSize); return vec3(0.04, 0.04, 0.045) * (1.0 - d.a) + d.rgb; }

void main() {
  vec2 p = v * uSize;
  vec2 d = p - uSize * 0.5;
  float r = length(d);
  vec2 n = d / max(r, 1.0);
  float x = (uFront - r) / uBand;
  float live = 1.0 - uEnd;
  float grown = smoothstep(0.0, uBand * 0.8, uFront);
  float swell = exp(-x * x * 3.0) * live;
  vec2 q = p - n * swell * uBand * 0.22;
  vec2 split = n * swell * 7.0;
  float lod = clamp(1.0 - x * 0.8, 0.0, 1.0) * 5.0 * live;
  vec3 a = vec3(pic(q - split, lod).r, pic(q, lod).g, pic(q + split, lod).b);
  vec3 b = vec3(dots(q - split).r, dots(q).g, dots(q + split).b);
  vec3 c = mix(b, a, smoothstep(-0.05, 0.35, x));
  vec3 rim = hue(atan(d.y, d.x) / 6.28318 + uTime * 0.12 + r / uSize.x * 0.5) * exp(-x * x * 9.0) * 0.6 * live * grown;
  rim += vec3(exp(-pow((uFront - r) * 0.6, 2.0)) * 0.3 * live * grown);
  o = vec4(1.0 - (1.0 - c) * (1.0 - rim), 1.0);
}`;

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

function makeLens(canvas: HTMLCanvasElement, img: HTMLImageElement, w: number, h: number): Lens | null {
  const gl = canvas.getContext("webgl2", { antialias: false });
  if (!gl) return null;
  const shader = (type: number, source: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const texture = (unit: number) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return t;
  };
  const imgTex = texture(0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  try {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  } catch {
    return null;
  }
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const dotsTex = texture(1);

  const u = (name: string) => gl.getUniformLocation(program, name);
  const { dw, dh } = cover(img, w, h);
  gl.uniform1i(u("uImg"), 0);
  gl.uniform1i(u("uDots"), 1);
  gl.uniform2f(u("uSize"), w, h);
  gl.uniform2f(u("uCover"), dw, dh);
  gl.uniform2f(u("uShift"), (dw - w) / (2 * dw), (dh - h) / (2 * dh));
  const front = u("uFront");
  const band = u("uBand");
  const time = u("uTime");
  const end = u("uEnd");

  return {
    draw(dots, f, b, t, e) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, dotsTex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, dots);
      gl.uniform1f(front, f);
      gl.uniform1f(band, b);
      gl.uniform1f(time, t);
      gl.uniform1f(end, e);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteTexture(imgTex);
      gl.deleteTexture(dotsTex);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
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
  const lensRef = React.useRef<HTMLCanvasElement>(null);
  const imgRef = React.useRef<HTMLImageElement>(null);
  const field = React.useRef<{ key: string; particles: Particle[] } | null>(null);
  const callbacks = React.useRef({ onReveal, onImageError });
  const [size, setSize] = React.useState({ w: 0, h: 0 });
  const [loaded, setLoaded] = React.useState<{ src: string; img: HTMLImageElement } | null>(null);
  const [run, setRun] = React.useState(0);
  const [doneFor, setDoneFor] = React.useState("");

  const img = src && loaded?.src === src ? loaded.img : null;
  const ready = !!img && !(generating ?? !src);
  const runKey = `${src}|${run}`;
  const isDone = ready && doneFor === runKey;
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
    const glCanvas = lensRef.current;
    const { w, h } = size;
    if (!canvas || !glCanvas || !w || !h || isDone) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [canvas, glCanvas]) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    canvas.style.opacity = "";
    glCanvas.style.opacity = "0";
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
      field.current = { key, particles: makeParticles(cols, rows, w, h, paletteKey.split(",").map(hex)) };
    const { particles } = field.current;
    const n = particles.length;
    const xs = new Float32Array(n);
    const ys = new Float32Array(n);
    const rs = new Float32Array(n);
    const halo = new Float32Array(n);
    const core = new Float32Array(n);
    const fills: string[] = new Array(n);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sampled = ready && img && !reduce ? sample(img, cols, rows) : null;
    const lens = ready && img && !reduce ? makeLens(glCanvas, img, w, h) : null;
    const reach = Math.hypot(w, h) / 2;
    const band = reach * 0.38;
    const cx = w / 2;
    const cy = h / 2;
    let start = 0;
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

    // without webgl the dots fade out while the image comes into focus
    const crossfade = (f: number) => {
      const el = imgRef.current;
      if (!el) return;
      el.style.opacity = String(f);
      el.style.filter = `blur(${(1 - f) * 12}px)`;
      el.style.transform = `scale(${1.04 - 0.04 * f})`;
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
          fills[i] = `rgb(${p.color})`;
        }
        paint();
        setDoneFor((d) => (d ? "" : d));
      } else {
        start ||= now;
        const time = reduce ? 1 : (now - start) / 1000 / Math.max(0.1, duration);
        const f = ease(clamp((time - WAVE) / (1 - WAVE)));
        const fade = lens ? 1 : 1 - f;
        for (let i = 0; i < n; i++) {
          const p = particles[i];
          orbit(p, t, at);
          const e = ease(clamp((time - p.delay) / FLIGHT));
          const dx = ((p.cell % cols) + 0.5) * cw - at[0];
          const dy = (Math.floor(p.cell / cols) + 0.5) * ch - at[1];
          const arc = Math.sin(Math.PI * e) * p.swoop;
          const to = sampled?.[p.cell] ?? p.color;
          xs[i] = at[0] + dx * e - dy * arc;
          ys[i] = at[1] + dy * e + dx * arc;
          rs[i] = mix(p.size * at[2], dot, e);
          halo[i] = mix(at[3] * 0.55, 0.05, e) * fade;
          core[i] = mix(at[3], 1, e) * fade;
          fills[i] = `rgb(${mix(p.color[0], to[0], e)},${mix(p.color[1], to[1], e)},${mix(p.color[2], to[2], e)})`;
        }
        paint();
        if (f > 0 && lens) {
          canvas.style.opacity = "0";
          glCanvas.style.opacity = "1";
          lens.draw(canvas, f * (reach + band * 1.4), band, t, smooth(clamp((f - 0.85) / 0.15)));
        } else if (f > 0) crossfade(f);
        if (time >= 1) {
          if (imgRef.current) imgRef.current.style.cssText = "";
          setDoneFor(runKey);
          callbacks.current.onReveal?.();
          return;
        }
      }
      if (!reduce) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      lens?.dispose();
    };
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
            className={cn("absolute inset-0 size-full object-cover", !isDone && "opacity-0")}
          />
        )}
        <canvas ref={canvasRef} aria-hidden className={cn("absolute inset-0 size-full", isDone && "hidden")} />
        <canvas ref={lensRef} aria-hidden className={cn("absolute inset-0 size-full opacity-0", isDone && "hidden")} />
        <span role="status" className="sr-only">
          {isDone ? "" : generatingLabel}
        </span>
      </div>
      {prompt && <figcaption className="text-sm text-muted-foreground">{prompt}</figcaption>}
    </figure>
  );
}
