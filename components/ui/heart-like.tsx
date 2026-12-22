"use client";

import { useId, useRef, useState, type ComponentProps, type MouseEvent } from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type HeartLikeColors = {
  fill?: string;
  deep?: string;
  bubble?: string;
  ink?: string;
};

export type HeartLikeProps = Omit<ComponentProps<"button">, "children"> & {
  liked?: boolean;
  onLikedChange?: (liked: boolean) => void;
  colors?: HeartLikeColors;
};

const HEART = "M0 38C-24 22-40 5-40-14-40-29-29-38-16-38-8-38-2-34 0-27 2-34 8-38 16-38 29-38 40-29 40-14 40 5 24 22 0 38Z";
const EASE = "cubic-bezier(.42,0,.58,1)";

const wave = (count: number, width: number, height: number) =>
  `M-90 0${Array.from({ length: count }, (_, i) => ` q${width / 2} ${i % 2 ? height : -height} ${width} 0`).join("")} L90 220 L-90 220Z`;

const frames = (stops: number, at: (o: number) => Keyframe) => Array.from({ length: stops + 1 }, (_, i) => at(i / stops));

const inOutCubic = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const rise = (o: number) => 52 - 142 * inOutCubic(o);

const WAVES = [
  { d: wave(12, 15, 7), color: "deep" as const, opacity: 1, x: (o: number) => 10 * Math.sin(6 * Math.PI * o) },
  { d: wave(10, 19, 9), color: "fill" as const, opacity: 0.92, x: (o: number) => 13 * Math.cos(6 * Math.PI * o + 0.4296) },
].map((w) => ({ ...w, frames: frames(48, (o) => ({ transform: `translate(${w.x(o)}px, ${rise(o)}px)` })) }));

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

export function HeartLike({ liked, onLikedChange, colors, className, onClick, "aria-label": label = "Like", ...props }: HeartLikeProps) {
  const [own, setOwn] = useState(false);
  const on = liked ?? own;
  const reduced = useReducedMotion();
  const clip = `heart-${useId().replace(/[^\w-]/g, "")}`;
  const heart = useRef<SVGGElement>(null);
  const fill = useRef<SVGPathElement>(null);
  const outline = useRef<SVGPathElement>(null);
  const shine = useRef<SVGEllipseElement>(null);
  const waves = useRef<(SVGPathElement | null)[]>([]);
  const bubbles = useRef<(SVGCircleElement | null)[]>([]);
  const running = useRef<Animation[]>([]);
  const likedAt = useRef(0);

  const c = { fill: "#E60018", deep: "#A40010", bubble: "#FFECEA", ink: "currentColor", ...colors };

  const play = (next: boolean) => {
    running.current.forEach((a) => a.cancel());
    if (reduced) return;
    const list: Animation[] = [];
    const run = (el: Element | null | undefined, keyframes: Keyframe[], options: KeyframeAnimationOptions) => {
      const a = el?.animate(keyframes, { fill: "both", ...options });
      if (a) list.push(a);
    };
    if (next) {
      WAVES.forEach((w, i) => {
        run(waves.current[i], w.frames, { delay: 200, duration: 1500 });
        run(waves.current[i], [{ opacity: w.opacity }, { opacity: 0 }], { delay: 1700, duration: 450 });
      });
      BUBBLES.forEach((b, i) => run(bubbles.current[i], b.frames, { delay: b.delay, duration: b.duration }));
      run(fill.current, [{ opacity: 0 }, { opacity: 1 }], { delay: 1700, duration: 320 });
      run(outline.current, [{ stroke: c.ink }, { stroke: c.fill }], { delay: 1700, duration: 320 });
      run(shine.current, [{ opacity: 0 }, { opacity: 0.5 }], { delay: 1700, duration: 400 });
      // forwards only: a backwards fill on the second squash would override the first while it waits
      run(heart.current, [{ transform: "scale(1)" }, { transform: "scale(0.9)", offset: 0.14 }, { transform: "scale(1.08)" }], { duration: 1700, easing: EASE, fill: "forwards" });
      run(
        heart.current,
        [{ transform: "scale(1.08)" }, { transform: "scale(0.95, 1.07)", offset: 0.35 }, { transform: "scale(1.04, 0.97)", offset: 0.7 }, { transform: "scale(1)" }],
        { delay: 1700, duration: 650, easing: EASE, fill: "forwards" },
      );
    } else {
      run(fill.current, [{ opacity: 1 }, { opacity: 0 }], { duration: 280 });
      run(shine.current, [{ opacity: 0.5 }, { opacity: 0 }], { duration: 280 });
      run(outline.current, [{ stroke: c.fill }, { stroke: c.ink }], { duration: 280 });
      run(heart.current, [{ transform: "scale(1)" }, { transform: "scale(0.78)" }, { transform: "scale(1)" }], { duration: 380, easing: EASE });
    }
    running.current = list;
    // the resting styles already show the end state, so drop the held frames once the run is over
    Promise.all(list.map((a) => a.finished)).then(
      () => list.forEach((a) => a.cancel()),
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
      aria-pressed={on}
      aria-label={label}
      onClick={press}
      className={cn(
        "inline-grid size-12 shrink-0 cursor-pointer place-items-center rounded-full text-foreground outline-hidden [-webkit-tap-highlight-color:transparent] focus-visible:ring-2 focus-visible:ring-brand/60",
        className,
      )}
      {...props}
    >
      <svg viewBox="-60 -60 120 120" className="size-full overflow-visible" aria-hidden>
        <defs>
          <clipPath id={clip}>
            <path d={HEART} />
          </clipPath>
        </defs>
        <g ref={heart}>
          <path ref={fill} d={HEART} fill={c.fill} opacity={on ? 1 : 0} />
          <g clipPath={`url(#${clip})`}>
            {WAVES.map((w, i) => (
              <path
                key={i}
                ref={(el) => {
                  waves.current[i] = el;
                }}
                d={w.d}
                fill={c[w.color]}
                opacity={w.opacity}
                style={{ transform: "translateY(52px)" }}
              />
            ))}
            {BUBBLES.map((b, i) => (
              <circle
                key={i}
                ref={(el) => {
                  bubbles.current[i] = el;
                }}
                r={b.r}
                fill={c.bubble}
                opacity={0}
              />
            ))}
          </g>
          <path
            ref={outline}
            d={HEART}
            fill="none"
            stroke={on ? c.fill : c.ink}
            strokeWidth={3.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <ellipse
            ref={shine}
            rx={7}
            ry={3.5}
            fill={c.bubble}
            opacity={on ? 0.5 : 0}
            style={{ transform: "translate(-17px, -22px) rotate(-35deg)" }}
          />
        </g>
      </svg>
    </button>
  );
}
