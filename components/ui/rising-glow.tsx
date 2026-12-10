"use client";

import { useEffect, useRef, useSyncExternalStore, type ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type RisingGlowProps = ComponentProps<"div"> & {
  theme?: "auto" | "light" | "dark";
  shape?: "twin" | "dome" | "spire";
  lines?: string[];
  emphasis?: string;
  color?: string;
  glow?: string;
  background?: string;
  textColor?: string;
  rest?: number;
  blur?: number;
  glowOpacity?: number;
  textBlur?: number;
  smoothing?: number;
  introMs?: number;
  scrollHeights?: number;
  interactive?: boolean;
};

type RGB = [number, number, number];

const MAX = 0.45;
// drag covers ground faster than a wheel, so a short drag still scrubs the whole effect
const DRAG_GAIN = 3;
const WHITE: RGB = [255, 255, 255];
const THEMES = {
  light: { color: "#6db1f0", glow: "#75e1ff", background: "#ffffff" },
  dark: { color: "#2f7fd0", glow: "#3fc3ea", background: "#05070c" },
};
// [peak, shoulder, foot] per dome as shares of its width; the dark dome first
const SHAPES = {
  twin: [[0.36, 0.15, 0.54], [0.64, 0.15, 0.54]],
  dome: [[0.5, 0.19, 0.54], [0.5, 0.187, 0.54]],
  spire: [[0.5, 0.05, 0.8], [0.5, 0.06, 0.75]],
} as const;

const onThemeChange = (notify: () => void) => {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
};
const useDark = (theme: "auto" | "light" | "dark") => {
  const auto = useSyncExternalStore(onThemeChange, () => document.documentElement.classList.contains("dark"), () => false);
  return theme === "auto" ? auto : theme === "dark";
};

const parse = (hex: string, fallback: string): RGB => {
  const value = /^#[0-9a-f]{6}$/i.test(hex) ? hex : fallback;
  return [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16)) as RGB;
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixRGB = (a: RGB, b: RGB, t: number) => a.map((v, i) => Math.round(mix(v, b[i], t))) as RGB;
const css = (c: RGB) => `rgb(${c.join(",")})`;

// cubic-bezier(.42, 0, .58, 1) solved for x with Newton steps
function easeInOut(x: number) {
  const bez = (t: number, a: number, b: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  let t = x;
  for (let i = 0; i < 6; i++) {
    const dx = 3 * 0.42 * (1 - t) ** 2 + 6 * (0.58 - 0.42) * t * (1 - t) + 3 * (1 - 0.58) * t * t;
    if (Math.abs(dx) < 1e-6) break;
    t -= (bez(t, 0.42, 0.58) - x) / dx;
  }
  return bez(Math.min(1, Math.max(0, t)), 0, 1);
}

function seg(p: number, a: number, b: number, ease = false) {
  const t = Math.min(1, Math.max(0, (p - a) / (b - a)));
  return ease ? easeInOut(t) : t;
}

function dome(w: number, h: number, [peakAt, shoulderAt, foot]: readonly number[], fill: string) {
  const peak = w * peakAt;
  const shoulder = w * shoulderAt;
  const path = `M${peak} 0C${peak - shoulder} 0 ${peak * foot} ${h} 0 ${h}H${w}C${peak + (w - peak) * (1 - foot)} ${h} ${peak + shoulder} 0 ${peak} 0Z`;
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><path d="${path}" fill="${fill}"/></svg>`)}")`;
}

const domeStyle = {
  width: "100%",
  height: "50cqh",
  backgroundPosition: "50% 0",
  backgroundRepeat: "no-repeat",
  backgroundSize: "auto 100%",
} as const;

export function RisingGlow({
  theme = "auto",
  shape = "twin",
  lines = ["We build the", "small details"],
  emphasis = "that matter",
  color,
  glow,
  background,
  textColor = "#ffffff",
  rest = 0.2,
  blur = 70,
  glowOpacity = 0.8,
  textBlur = 5,
  smoothing = 0.7,
  introMs = 1800,
  scrollHeights = 11,
  interactive = true,
  className,
  style,
  children,
  ...props
}: RisingGlowProps) {
  const dark = useDark(theme);
  const palette = THEMES[dark ? "dark" : "light"];
  const dome1 = color ?? palette.color;
  const dome2 = glow ?? palette.glow;
  const start = background ?? palette.background;
  const [darkShape, lightShape] = SHAPES[shape] ?? SHAPES.twin;

  const rootRef = useRef<HTMLDivElement>(null);
  const shapeRef = useRef<HTMLDivElement>(null);
  const darkRef = useRef<HTMLDivElement>(null);
  const lightRef = useRef<HTMLDivElement>(null);
  const linesRef = useRef<HTMLSpanElement>(null);
  // kept across prop changes so tuning a slider does not replay the intro
  const progress = useRef({ target: -1, current: 0, intro: 0 });

  useEffect(() => {
    const root = rootRef.current;
    const glowBox = shapeRef.current;
    const darkDome = darkRef.current;
    const lightDome = lightRef.current;
    const text = linesRef.current;
    if (!root || !glowBox || !darkDome || !lightDome) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const restAt = Math.min(MAX, Math.max(0, rest));
    const keep = Math.min(0.99, Math.max(0, smoothing));
    const heights = Math.max(1, scrollHeights);
    const base = parse(start, palette.background);
    const ink = parse(dome1, palette.color);
    const tint = dark ? mixRGB(base, ink, 0.3) : mixRGB(ink, WHITE, 0.15);
    const deep = dark ? mixRGB(base, ink, 0.45) : mixRGB(ink, WHITE, 0.4);
    const state = progress.current;
    if (state.target < 0 || reduced) {
      state.target = reduced ? restAt : 0;
      state.current = state.target;
      state.intro = reduced ? -1 : 0;
    }
    let visible = false;
    let raf = 0;
    let last = 0;
    // every px value was tuned on a 900px tall frame
    let k = root.clientHeight / 900;

    const apply = (p: number) => {
      const h = p < 0.15 ? 70 * seg(p, 0, 0.15, true) : mix(70, 300, seg(p, 0.15, 0.3, true));
      glowBox.style.height = `${h}%`;
      glowBox.style.transform = `translate3d(0, ${mix(200, 0, seg(p, 0, 0.3)) / 9}cqh, 0)`;
      glowBox.style.filter = `blur(${blur * k}px)`;
      const s = `scale(${mix(1, 3, seg(p, 0.2, 0.31))})`;
      darkDome.style.transform = s;
      lightDome.style.transform = s;
      root.style.backgroundColor = css(p < 0.3 ? mixRGB(base, tint, seg(p, 0.2, 0.3)) : mixRGB(tint, deep, seg(p, 0.3, 0.6, true)));
      if (text) text.style.filter = `blur(${textBlur * k * seg(p, 0.2, 0.35, true)}px)`;
    };

    const tick = (now: number) => {
      raf = 0;
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
      last = now;
      if (state.intro > 0) {
        const t = introMs > 0 ? Math.min(1, (now - state.intro) / introMs) : 1;
        state.target = restAt * easeInOut(t);
        if (t >= 1) state.intro = -1;
      }
      state.current = reduced ? state.target : state.current + (state.target - state.current) * (1 - keep ** (dt * 60));
      if (Math.abs(state.target - state.current) < 1e-4) state.current = state.target;
      apply(state.current);
      if (visible && (state.current !== state.target || state.intro > 0)) raf = requestAnimationFrame(tick);
      else last = 0;
    };
    const wake = () => {
      if (visible && !raf) raf = requestAnimationFrame(tick);
    };
    const nudge = (dp: number) => {
      state.intro = -1;
      state.target = Math.min(MAX, Math.max(0, state.target + dp));
      wake();
    };

    const onWheel = (e: WheelEvent) => {
      const px = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * root.clientHeight : e.deltaY;
      // at either end the page scrolls on instead of trapping the wheel
      if ((px > 0 && state.target >= MAX) || (px < 0 && state.target <= 0)) return;
      e.preventDefault();
      // stops smooth-scroll libraries from also scrolling the page
      e.stopPropagation();
      nudge(px / (heights * root.clientHeight));
    };
    let dragY: number | null = null;
    const onDown = (e: PointerEvent) => {
      dragY = e.clientY;
      root.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (dragY === null) return;
      const dy = dragY - e.clientY;
      dragY = e.clientY;
      nudge((dy * DRAG_GAIN) / (heights * root.clientHeight));
    };
    const onUp = () => {
      dragY = null;
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) {
        cancelAnimationFrame(raf);
        raf = 0;
        last = 0;
        return;
      }
      if (state.intro === 0) state.intro = performance.now();
      wake();
    });
    const ro = new ResizeObserver(() => {
      k = root.clientHeight / 900;
      apply(state.current);
    });

    apply(state.current);
    io.observe(root);
    ro.observe(root);
    if (interactive) {
      root.addEventListener("wheel", onWheel, { passive: false });
      root.addEventListener("pointerdown", onDown);
      root.addEventListener("pointermove", onMove);
      root.addEventListener("pointerup", onUp);
      root.addEventListener("pointercancel", onUp);
    }
    return () => {
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onUp);
    };
  }, [dark, palette, start, dome1, rest, blur, textBlur, smoothing, introMs, scrollHeights, interactive]);

  return (
    <div
      ref={rootRef}
      data-slot="rising-glow"
      className={cn("relative size-full overflow-hidden select-none", interactive && "touch-none", className)}
      style={{ containerType: "size", backgroundColor: start, ...style }}
      {...props}
    >
      {/* the glow grows up from the bottom edge and its contents hang from its top */}
      <div
        ref={shapeRef}
        aria-hidden
        className="absolute inset-x-0 bottom-0 z-[1] overflow-hidden"
        style={{ height: 0, maxHeight: "100%", opacity: glowOpacity, transformOrigin: "50% 0" }}
      >
        <div ref={darkRef} className="absolute z-10" style={{ ...domeStyle, top: "20cqh", backgroundImage: dome(2000, 833, darkShape, dome1) }} />
        <div ref={lightRef} className="relative z-0" style={{ ...domeStyle, backgroundImage: dome(2300, 1042, lightShape, dome2) }} />
        <div className="relative" style={{ height: "40cqh", top: "15cqh", background: dome1 }} />
        <div className="relative z-[-5]" style={{ height: "40cqh", top: "-41.3cqh", background: dome2 }} />
      </div>

      {(lines.length > 0 || emphasis) && (
        <h2
          className="pointer-events-none absolute inset-0 z-[2] m-auto flex h-fit flex-col items-center text-center font-sans font-normal"
          style={{ width: "min(66.7cqh, 92cqw)", fontSize: "min(8.89cqh, 9cqw)", lineHeight: 1, color: textColor }}
        >
          <span ref={linesRef} style={{ willChange: "filter" }}>
            {lines.map((line, i) => (
              <span key={i} className="block">
                {line}
              </span>
            ))}
          </span>
          {emphasis && (
            <span className="block font-serif italic" style={{ lineHeight: 0.9 }}>
              {emphasis}
            </span>
          )}
        </h2>
      )}
      {children && <div className="relative z-[3] size-full">{children}</div>}
    </div>
  );
}
