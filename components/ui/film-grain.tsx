"use client";

import { useEffect, useId, useRef, useSyncExternalStore, type CSSProperties, type ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type FilmGrainProps = Omit<ComponentProps<"div">, "children"> & {
  theme?: "auto" | "light" | "dark";
  opacity?: number;
  blendMode?: "auto" | CSSProperties["mixBlendMode"];
  grainSize?: number;
  fps?: number;
  vignette?: number;
  tint?: "mono" | "warm" | "cool" | "color";
  fixed?: boolean;
  paused?: boolean;
};

const TILE = 256;
const POSITIONS = 10;
const TINTS = { mono: [1, 1, 1], warm: [1, 0.9, 0.74], cool: [0.8, 0.9, 1], color: [1, 1, 1] };

const onThemeChange = (notify: () => void) => {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
};
const useDark = (theme: "auto" | "light" | "dark") => {
  const auto = useSyncExternalStore(onThemeChange, () => document.documentElement.classList.contains("dark"), () => false);
  return theme === "auto" ? auto : theme === "dark";
};

function noiseTile(size: number, tint: FilmGrainProps["tint"] = "mono") {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const image = ctx.createImageData(size, size);
  const d = image.data;
  const [r, g, b] = TINTS[tint];
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.random() * 255;
    d[i] = tint === "color" ? Math.random() * 255 : v * r;
    d[i + 1] = tint === "color" ? Math.random() * 255 : v * g;
    d[i + 2] = tint === "color" ? Math.random() * 255 : v * b;
    d[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png");
}

// whole-pixel offsets inside one tile, so the pattern always lines up when it jumps
function grainKeyframes(name: string) {
  const frames: string[] = [];
  for (let i = 0; i <= POSITIONS; i++) {
    const last = i === POSITIONS;
    const x = last ? 0 : -Math.floor(Math.random() * TILE);
    const y = last ? 0 : -Math.floor(Math.random() * TILE);
    frames.push(`${((i / POSITIONS) * 100).toFixed(2)}%{transform:translate3d(${x}px,${y}px,0)}`);
  }
  return `@keyframes ${name}{${frames.join("")}}@media (prefers-reduced-motion: reduce){.${name}{animation:none!important}}`;
}

export function FilmGrain({
  theme = "auto",
  opacity = 0.2,
  blendMode = "auto",
  grainSize = 1,
  fps = 12,
  vignette = 0.35,
  tint = "mono",
  fixed = false,
  paused = false,
  className,
  style,
  ...props
}: FilmGrainProps) {
  const name = `film-grain-${useId().replace(/[^a-z0-9]/gi, "")}`;
  const dark = useDark(theme);
  const layer = useRef<HTMLDivElement>(null);
  const keyframes = useRef<HTMLStyleElement>(null);
  const size = Math.max(1, Math.round(grainSize));
  const edge = Math.min(1, Math.max(0, vignette));

  // the noise is random, so it is made after mount and server and client render the same empty layer
  useEffect(() => {
    if (!layer.current || !keyframes.current) return;
    keyframes.current.textContent = grainKeyframes(name);
    layer.current.style.backgroundImage = `url(${noiseTile(Math.ceil(TILE / size), tint)})`;
  }, [name, size, tint]);

  return (
    <div
      data-slot="film-grain"
      aria-hidden
      className={cn("pointer-events-none inset-0 overflow-hidden", fixed ? "fixed z-[9999]" : "absolute", className)}
      style={{
        mixBlendMode: blendMode === "auto" ? (dark ? "screen" : "multiply") : blendMode,
        opacity,
        // grain pools toward the edges like an old lens
        maskImage: edge ? `radial-gradient(ellipse at center, rgb(0 0 0 / ${1 - edge}) 35%, #000 100%)` : undefined,
        ...style,
      }}
      {...props}
    >
      <style ref={keyframes} />
      {/* one tile larger than the area on each axis, so any offset still covers it */}
      <div
        ref={layer}
        className={cn(name, "absolute top-0 left-0 will-change-transform")}
        style={{
          right: -TILE,
          bottom: -TILE,
          backgroundSize: `${TILE}px ${TILE}px`,
          imageRendering: "pixelated",
          animation: `${name} ${POSITIONS / Math.max(1, fps)}s steps(1, end) infinite`,
          animationPlayState: paused ? "paused" : "running",
        }}
      />
    </div>
  );
}
