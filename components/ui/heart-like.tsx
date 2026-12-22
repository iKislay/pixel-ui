"use client";

import { useId, useRef, useState, type ComponentProps, type MouseEvent } from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type HeartLikeVariant = "liquid" | "ember" | "glitch" | "burst";

export type HeartLikeColors = {
  fill?: string;
  deep?: string;
  light?: string;
  glow?: string;
  bubble?: string;
  ink?: string;
};

export type HeartLikeProps = Omit<ComponentProps<"button">, "children"> & {
  variant?: HeartLikeVariant;
  liked?: boolean;
  onLikedChange?: (liked: boolean) => void;
  colors?: HeartLikeColors;
};

type Color = keyof HeartLikeColors;

const HEART = "M0 38C-24 22-40 5-40-14-40-29-29-38-16-38-8-38-2-34 0-27 2-34 8-38 16-38 29-38 40-29 40-14 40 5 24 22 0 38Z";
const EASE = "cubic-bezier(.42,0,.58,1)";
const SETTLE = "cubic-bezier(0,0,.58,1)";

const frames = (stops: number, at: (o: number) => Keyframe) => Array.from({ length: stops + 1 }, (_, i) => at(i / stops));
const scales = (...steps: [number, string][]) =>
  steps.map(([offset, s]) => ({ offset, transform: s })) as Keyframe[];

// liquid: two waves rise inside the outline while bubbles float up and pop
const wave = (count: number, width: number, height: number) =>
  `M-90 0${Array.from({ length: count }, (_, i) => ` q${width / 2} ${i % 2 ? height : -height} ${width} 0`).join("")} L90 220 L-90 220Z`;
const inOutCubic = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const waveRise = (o: number) => 52 - 142 * inOutCubic(o);

const WAVES = [
  { d: wave(12, 15, 7), color: "deep" as Color, opacity: 1, x: (o: number) => 10 * Math.sin(6 * Math.PI * o) },
  { d: wave(10, 19, 9), color: "fill" as Color, opacity: 0.92, x: (o: number) => 13 * Math.cos(6 * Math.PI * o + 0.4296) },
].map((w) => ({ ...w, frames: frames(48, (o) => ({ transform: `translate(${w.x(o)}px, ${waveRise(o)}px)` })) }));

// each bubble wobbles around its own x with a phase set by its order, then pops for the last 12% of its rise
const BUBBLES = [
  [24.95, 1.75, 894],
  [16.53, 2.12, 839],
  [-22.16, 2.58, 1099],
  [16.9, 2.03, 1078],
  [20.31, 2.94, 951],
  [-13.06, 2.05, 822],
  [14.17, 2.76, 959],
  [14.57, 2.62, 961],
].map(([x, r, duration], i) => ({
  r,
  delay: 500 + 110 * i,
  duration,
  frames: frames(20, (o) => ({
    opacity: 0.75,
    transform: `translate(${x + 3 * Math.sin(9 * o + i)}px, ${40 - 72 * o}px) scale(${Math.min(1, (1 - o) / 0.12)})`,
  })),
}));

// ember: three layers of flames lick upward while embers drift out of the top and flicker
const flameRise = (o: number) => 60 - 100 * (1 - (1 - Math.min(1, o / 0.7)) ** 3);
const FLAMES = (
  [
    { rx: 16, ry: 22, color: "deep", x: [-31.22, -12.3, 6.01, 31.45] },
    { rx: 13, ry: 18, color: "fill", x: [-27.53, -13.61, 10.78, 31.62] },
    { rx: 10, ry: 14, color: "glow", x: [-26.5, -13.7, 10.52, 33.22] },
  ] as const
).flatMap((layer, l) =>
  layer.x.map((x, j) => ({
    rx: layer.rx,
    ry: layer.ry,
    color: layer.color as Color,
    delay: 40 * j + 90 * l,
    frames: frames(40, (o) => ({
      transform: `translate(${x + 3 * Math.sin(14 * o + j)}px, ${flameRise(o) + 3 * Math.sin(20 * (o + 0.05 * l))}px) scale(1, ${1 + 0.15 * Math.sin(25 * o + 2 * j)})`,
    })),
  })),
);

const EMBERS = [
  [5.95, -34.22, 1.81, 1177],
  [-11.21, -31.12, 1.12, 1211],
  [20.34, -31.54, 1.17, 957],
  [25.04, -28.74, 1.32, 1436],
  [-28.62, -28.78, 0.82, 1011],
  [11.74, -30.75, 1.31, 1339],
  [-6.45, -34.57, 0.9, 1119],
  [36.4, -26.26, 1.97, 1361],
  [-7.69, -31.91, 0.8, 1254],
  [-20.97, -28.97, 1.4, 1001],
  [19, -29.32, 1.9, 1040],
  [12.17, -30.55, 1.16, 1358],
  [27.85, -26.68, 0.99, 1421],
  [32.82, -26.91, 1.45, 907],
  [10.95, -34.5, 1.65, 1294],
  [10.97, -33.88, 1.94, 1387],
].map(([x, y, r, duration], i) => ({
  r,
  color: (i % 3 ? "glow" : "fill") as Color,
  delay: 250 + 70 * i,
  duration,
  frames: frames(30, (o) => ({
    opacity: Math.min(1, o * 10) * (0.6 + 0.4 * Math.sin(40 * o + i)),
    transform: `translate(${x + 6 * (Math.sin(6 * o + i) - Math.sin(i))}px, ${y - 60 * o}px) scale(${1 - o})`,
  })),
}));

const JITTER = [
  [1.4, -0.4], [0, 0.6], [0, -0.3], [-1.3, 0.5], [1.5, 0.7], [-0.1, 0.9], [1.2, 0.9], [0.4, -0.5], [-0.1, -0.4],
  [0.8, 0.7], [0.4, 0.6], [0.9, 0.3], [-0.1, -0.9], [-0.5, -0.6], [0.8, -0.8], [-0.7, -0.9], [0.4, 0.9],
].map(([x, y]) => ({ transform: `translate(${x}px, ${y}px)` }));

// glitch: pixels of an 8x8 grid light up in this order, 10ms apart, under a passing scanline
const PIXELS = [
  43, 4, 0, 33, 25, 47, 18, 35, 16, 10, 45, 55, 23, 34, 44, 12, 1, 38, 50, 32, 36, 62, 58, 3, 48, 14, 41, 37, 24, 39, 26, 59,
  8, 52, 54, 56, 40, 6, 17, 46, 57, 51, 63, 49, 11, 60, 20, 2, 13, 42, 21, 27, 7, 53, 9, 28, 29, 5, 30, 31, 15, 61, 19, 22,
];
const DARK_PIXELS = new Set([5, 8, 16, 17, 18, 23, 24, 28, 32, 34, 41, 54, 62]);

const SLICES = [
  { band: [-38, -20], color: "deep", on: "1011010100110", x: [-4.6, -1.7, 1.2, 3.3, 1.2, -6.2, -3.3, -3.7, -2.8, -3, 7, 2, -2.8] },
  { band: [-20, -6], color: "light", on: "1011100010101", x: [-0.3, 3.7, -1.2, -5.4, 2.2, -1.2, -3.5, 6.8, -0.6, 1.9, -2.6, -2.2, 3.6] },
  { band: [-6, 14], color: "deep", on: "1000000110000", x: [2, -5.6, -2.2, -6.8, -4.9, -1.6, 0, -0.7, 0.2, 0.2, 1.4, -3.5, -6.6] },
  { band: [14, 40], color: "light", on: "1001000001100", x: [3.7, 3.5, 5.1, 0.2, 1.1, -2, 1.7, -2.7, 6, 2.7, 6.4, 5.6, 6.6] },
].map((s) => ({
  ...s,
  color: s.color as Color,
  frames: s.x.map((x, i) => ({ opacity: s.on[i] === "1" ? 0.85 : 0, transform: `translateX(${x}px)` })),
}));

const TEAR = [
  [-3, 1.8], [-2.9, 1.6], [-2.9, -1.2], [-0.4, 0.2], [-0.5, 0.2], [2.2, -3.9], [-0.3, 2.4], [0, -2.3], [-1.4, 2.6], [1.9, 2.6], [-2.7, 2.8],
].map(([x, skew]) => ({ transform: `translateX(${x}px) skewX(${skew}deg)` }));

// burst: the heart springs in from nothing while a ring flashes out and dots fly off around it
const spring = (t: number) => {
  const w = Math.sqrt(300);
  const z = 10 / (2 * w);
  const wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
};
const POP = frames(40, (o) => ({ transform: `scale(${Math.max(0, spring(o))})` }));

const DOTS = [
  ["#9EC9F5", "#9ED8C6", 0.97, 590], ["#91D3F7", "#9AE4CF", 1.08, 655], ["#DC93CF", "#E3D36B", 0.89, 520], ["#CF8EEF", "#CBEB98", 1.13, 610],
  ["#87E9C6", "#1FCC93", 0.92, 690], ["#A7ECD0", "#9AE4CF", 1.02, 540], ["#87E9C6", "#A635D9", 0.86, 630], ["#D58EB3", "#E0B6F5", 1.11, 575],
  ["#F48BA2", "#CF8EEF", 0.95, 665], ["#91D3F7", "#A635D9", 1.05, 505], ["#CF8EEF", "#CBEB98", 0.88, 600], ["#87E9C6", "#A635D9", 1.14, 560],
  ["#9EC9F5", "#9ED8C6", 0.99, 680], ["#91D3F7", "#9AE4CF", 0.9, 530],
].map(([from, to, reach, duration], i, all) => {
  const angle = ((i / all.length) * 360 + 45) * (Math.PI / 180);
  const out = angle + (13 * Math.PI) / 180;
  const far = 114 * (reach as number);
  return {
    from: from as string,
    to: to as string,
    duration: duration as number,
    path: [
      { transform: `translate(${14 * Math.cos(angle)}px, ${14 * Math.sin(angle)}px)` },
      { transform: `translate(${far * Math.cos(out)}px, ${far * Math.sin(out)}px)` },
    ],
  };
});

// when the fill lands, and how long it takes
const FILL_AT = { liquid: [1700, 320], ember: [1300, 400], glitch: [940, 250], burst: [0, 1] } as const;

export function HeartLike({
  variant = "liquid",
  liked,
  onLikedChange,
  colors,
  className,
  onClick,
  "aria-label": label = "Like",
  ...props
}: HeartLikeProps) {
  const [own, setOwn] = useState(false);
  const on = liked ?? own;
  const reduced = useReducedMotion();
  const id = `heart-${useId().replace(/[^\w-]/g, "")}`;
  const svg = useRef<SVGSVGElement>(null);
  const running = useRef<Animation[]>([]);
  const runId = useRef(0);
  const likedAt = useRef(0);

  const c = { fill: "#E60018", deep: "#A40010", light: "#FF8981", glow: "#FFBD76", bubble: "#FFECEA", ink: "currentColor", ...colors };
  const accent = { liquid: 0.5, ember: 0.55, glitch: 0, burst: 0 }[variant];

  const build = () => {
    const list: Animation[] = [];
    const parts = (name: string) => Array.from(svg.current?.querySelectorAll(`[data-part="${name}"]`) ?? []);
    const run = (name: string, keyframes: Keyframe[], options: KeyframeAnimationOptions, at = 0) => {
      const el = parts(name)[at];
      if (el) list.push(el.animate(keyframes, { fill: "both", ...options }));
    };
    const [fillAt, fillFor] = FILL_AT[variant];

    run("fill", [{ opacity: 0 }, { opacity: 1 }], { delay: fillAt, duration: fillFor });
    run("outline", [{ stroke: c.ink }, { stroke: c.fill }], { delay: fillAt, duration: fillFor });
    if (accent) run("accent", [{ opacity: 0 }, { opacity: accent }], { delay: variant === "ember" ? 1800 : fillAt, duration: variant === "ember" ? 500 : 400 });

    // forwards only: a backwards fill on the second heart move would override the first while it waits
    const heart = (keyframes: Keyframe[], options: KeyframeAnimationOptions) => run("heart", keyframes, { fill: "forwards", ...options });

    if (variant === "liquid") {
      WAVES.forEach((w, i) => {
        run("wave", w.frames, { delay: 200, duration: 1500 }, i);
        run("wave", [{ opacity: w.opacity }, { opacity: 0 }], { delay: 1700, duration: 450 }, i);
      });
      BUBBLES.forEach((b, i) => run("bubble", b.frames, { delay: b.delay, duration: b.duration }, i));
      heart(scales([0, "scale(1)"], [0.14, "scale(0.9)"], [1, "scale(1.08)"]), { duration: 1700, easing: EASE });
      heart(scales([0, "scale(1.08)"], [0.35, "scale(0.95, 1.07)"], [0.7, "scale(1.04, 0.97)"], [1, "scale(1)"]), { delay: 1700, duration: 650, easing: EASE });
    }

    if (variant === "ember") {
      run("inner", JITTER, { duration: 400, easing: "steps(16, end)", fill: "none" });
      FLAMES.forEach((f, i) => {
        run("flame", f.frames, { delay: f.delay, duration: 1300 }, i);
        run("flame", [{ opacity: 1 }, { opacity: 0 }], { delay: 1300, duration: 500 }, i);
      });
      EMBERS.forEach((e, i) => run("ember", e.frames, { delay: e.delay, duration: e.duration }, i));
      heart(
        scales([0, "scale(1) skewX(0deg)"], [0.4, "scale(1.06) skewX(2deg)"], [0.7, "scale(1.12) skewX(-2deg)"], [1, "scale(1.1) skewX(0deg)"]),
        { duration: 1300, easing: EASE },
      );
      heart([{ transform: "scale(1.1)" }, { transform: "scale(1)" }], { delay: 1300, duration: 500, easing: SETTLE });
    }

    if (variant === "burst") {
      heart(POP, { delay: 300, duration: 1000, fill: "both" });
      run("ring", [{ transform: "scale(0)", stroke: c.fill, strokeWidth: 144 }, { transform: "scale(1)", stroke: "#CC8EF5", strokeWidth: 0 }], {
        duration: 400,
        easing: "cubic-bezier(.33,1,.68,1)",
      });
      DOTS.forEach((d, i) => {
        run("dot", d.path, { delay: 300, duration: d.duration, easing: "cubic-bezier(.23,1,.32,1)" }, i);
        run("dot-fill", [{ fill: d.from, transform: "scale(1)" }, { fill: d.to, transform: "scale(0)" }], {
          delay: 300,
          duration: d.duration,
          easing: "cubic-bezier(.55,.085,.68,.53)",
        }, i);
        run("dot-fill", [{ opacity: 0, offset: 0 }, { opacity: 1, offset: 0.01 }, { opacity: 1, offset: 0.99 }, { opacity: 0, offset: 1 }], {
          delay: 400,
          duration: d.duration,
        }, i);
      });
    }

    if (variant === "glitch") {
      PIXELS.forEach((_, i) => run("pixel", [{ opacity: 1 }, { opacity: 1 }], { delay: 10 * i, duration: 1360 - 10 * i, fill: "forwards" }, i));
      run("scan", [{ opacity: 0.8, transform: "translateY(-42px)" }, { opacity: 0.8, transform: "translateY(44px)" }], { duration: 640, fill: "none" });
      SLICES.forEach((s, i) => run("slice", s.frames, { delay: 120, duration: 790, easing: "steps(12, end)", fill: "none" }, i));
      run("inner", TEAR, { delay: 120, duration: 790, easing: "steps(10, end)", fill: "none" });
      heart([{ transform: "scale(1)" }, { transform: "scale(1.14)" }], { duration: 640, easing: "steps(6, end)" });
      heart([{ transform: "scale(1.14)" }, { transform: "scale(1)" }], { delay: 940, duration: 420, easing: SETTLE });
    }
    return list;
  };

  // unliking plays the same run backward; flipping mid-run turns it around from where it is
  const play = (next: boolean) => {
    if (reduced) {
      running.current.forEach((a) => a.cancel());
      running.current = [];
      return;
    }
    const fresh = !running.current.length;
    const list = fresh ? build() : running.current;
    list.forEach((a) => {
      a.playbackRate = next ? 1 : -1;
      a.play();
    });
    // a fresh backward run starts every part from the shared end, or the shorter ones would rewind early
    if (fresh && !next) {
      const end = Math.max(...list.map((a) => Number(a.effect?.getComputedTiming().endTime ?? 0)));
      list.forEach((a) => (a.currentTime = end));
    }
    running.current = list;
    const id = ++runId.current;
    // the resting styles already show the end state, so drop the held frames once the run is over
    Promise.all(list.map((a) => a.finished)).then(
      () => {
        if (id !== runId.current) return;
        list.forEach((a) => a.cancel());
        running.current = [];
      },
      () => {},
    );
  };

  const press = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    // a quick second tap right after liking is a double tap, not an unlike
    if (on && performance.now() - likedAt.current < 500) return;
    const next = !on;
    if (next) likedAt.current = performance.now();
    if (liked === undefined) setOwn(next);
    onLikedChange?.(next);
    play(next);
  };

  return (
    <button
      type="button"
      data-slot="heart-like"
      data-variant={variant}
      aria-pressed={on}
      aria-label={label}
      onClick={press}
      className={cn(
        "inline-grid size-12 shrink-0 cursor-pointer place-items-center rounded-full text-foreground outline-hidden [-webkit-tap-highlight-color:transparent] focus-visible:ring-2 focus-visible:ring-brand/60",
        className,
      )}
      {...props}
    >
      <svg ref={svg} key={variant} viewBox="-60 -60 120 120" className="size-full overflow-visible" aria-hidden>
        <defs>
          <clipPath id={id}>
            <path d={HEART} />
          </clipPath>
          {variant === "glitch" &&
            SLICES.map((s, i) => (
              <clipPath key={i} id={`${id}-${i}`}>
                <rect x={-60} y={s.band[0]} width={120} height={s.band[1] - s.band[0]} />
              </clipPath>
            ))}
        </defs>
        {variant === "burst" && (
          <>
            <clipPath id={`${id}-ring`}>
              <circle r={80} />
            </clipPath>
            <circle data-part="ring" r={72} fill="none" stroke={c.fill} strokeWidth={0} clipPath={`url(#${id}-ring)`} />
          </>
        )}
        <g data-part="heart">
          <g data-part="inner">
            <path data-part="fill" d={HEART} fill={c.fill} opacity={on ? 1 : 0} />
            <g clipPath={`url(#${id})`}>
              {variant === "liquid" && (
                <>
                  {WAVES.map((w, i) => (
                    <path key={i} data-part="wave" d={w.d} fill={c[w.color]} opacity={w.opacity} style={{ transform: "translateY(52px)" }} />
                  ))}
                  {BUBBLES.map((b, i) => (
                    <circle key={i} data-part="bubble" r={b.r} fill={c.bubble} opacity={0} />
                  ))}
                </>
              )}
              {variant === "ember" && (
                <>
                  {FLAMES.map((f, i) => (
                    <ellipse key={i} data-part="flame" rx={f.rx} ry={f.ry} fill={c[f.color]} opacity={0} />
                  ))}
                  <ellipse data-part="accent" rx={22} ry={12} cy={28} fill={c.glow} opacity={on ? accent : 0} />
                </>
              )}
              {variant === "glitch" && (
                <>
                  {PIXELS.map((cell) => (
                    <rect
                      key={cell}
                      data-part="pixel"
                      x={(cell % 8) * 10 - 40}
                      y={Math.floor(cell / 8) * 10 - 38}
                      width={10}
                      height={10}
                      fill={DARK_PIXELS.has(cell) ? c.deep : c.fill}
                      opacity={0}
                    />
                  ))}
                  <rect data-part="scan" x={-45} y={-2} width={90} height={3} fill={c.bubble} opacity={0} />
                </>
              )}
            </g>
            <path
              data-part="outline"
              d={HEART}
              fill="none"
              stroke={on ? c.fill : c.ink}
              strokeWidth={3.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {variant === "liquid" && (
              <ellipse
                data-part="accent"
                rx={7}
                ry={3.5}
                fill={c.bubble}
                opacity={on ? accent : 0}
                style={{ transform: "translate(-17px, -22px) rotate(-35deg)" }}
              />
            )}
            {variant === "glitch" &&
              SLICES.map((s, i) => (
                <g key={i} clipPath={`url(#${id}-${i})`}>
                  <path data-part="slice" d={HEART} fill={c[s.color]} opacity={0} />
                </g>
              ))}
          </g>
        </g>
        {variant === "ember" &&
          EMBERS.map((e, i) => <circle key={i} data-part="ember" r={e.r} fill={c[e.color]} opacity={0} />)}
        {variant === "burst" &&
          DOTS.map((d, i) => (
            <g key={i} data-part="dot">
              <circle data-part="dot-fill" r={12} fill={d.from} opacity={0} />
            </g>
          ))}
      </svg>
    </button>
  );
}
