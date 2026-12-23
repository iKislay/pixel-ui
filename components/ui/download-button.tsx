"use client";

import { useEffect, useRef, useState, type ComponentProps, type CSSProperties } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  type AnimationPlaybackControls,
} from "motion/react";
import useMeasure from "react-use-measure";
import { cn } from "@/lib/utils";

export type DownloadButtonFeedback = "start" | "cancel" | "done" | "open";
type Phase = "idle" | "loading" | "done";

export type DownloadButtonProps = Omit<ComponentProps<typeof motion.button>, "children" | "color"> & {
  label?: string;
  doneLabel?: string;
  progress?: number;
  duration?: number;
  resetAfter?: number;
  color?: string;
  size?: "sm" | "md" | "lg";
  onDownload?: () => void;
  onCancel?: () => void;
  onOpen?: () => void;
  onFeedback?: (event: DownloadButtonFeedback) => void;
};

const SIZES = {
  sm: { box: "h-9 rounded-[14px] text-[13px]", pad: "gap-1.5 pl-3 pr-3.5", icon: 16 },
  md: { box: "h-11 rounded-[18px] text-sm", pad: "gap-2 pl-4 pr-5", icon: 18 },
  lg: { box: "h-13 rounded-[22px] text-[15px]", pad: "gap-2.5 pl-5 pr-6", icon: 20 },
};

const SPRING = { type: "spring", stiffness: 420, damping: 32 } as const;
const OUT = [0.23, 1, 0.32, 1] as const;
const NONE = { duration: 0 } as const;

// a real download is never even: it bursts, stalls on a slow chunk, then runs home
const SIM = { values: [0, 0.24, 0.47, 0.52, 0.86, 1], times: [0, 0.16, 0.4, 0.58, 0.84, 1] };
// one drop of the arrow, and the moment the tray takes it
const DROP = 0.9;
const LAND = 0.72;

export function DownloadButton({
  label = "Download",
  doneLabel = "Open",
  progress,
  duration = 3,
  resetAfter = 3,
  color = "#10b981",
  size = "md",
  onDownload,
  onCancel,
  onOpen,
  onFeedback,
  disabled,
  className,
  style,
  onClick,
  onPointerEnter,
  onPointerLeave,
  ...props
}: DownloadButtonProps) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("idle");
  const [pct, setPct] = useState(0);
  const [hover, setHover] = useState(false);
  const value = useMotionValue(0);
  const run = useRef<AnimationPlaybackControls>(undefined);
  const [measure, bounds] = useMeasure({ offsetSize: true });
  const s = SIZES[size];

  // only a new whole percent re-renders, not every frame
  useMotionValueEvent(value, "change", (v) => setPct(Math.round(v * 100)));
  useEffect(() => () => run.current?.stop(), []);

  const finish = () => {
    setPhase("done");
    onFeedback?.("done");
  };
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  });

  // controlled: glide to each reported value and finish once it reaches 1
  useEffect(() => {
    if (progress === undefined || phase !== "loading") return;
    const to = Math.min(1, Math.max(0, progress));
    run.current = animate(value, to, reduce ? NONE : { duration: 0.35, ease: OUT });
    if (to < 1) return;
    const t = setTimeout(() => finishRef.current(), reduce ? 0 : 360);
    return () => clearTimeout(t);
  }, [progress, phase, value, reduce]);

  useEffect(() => {
    if (phase !== "done" || !resetAfter) return;
    const t = setTimeout(() => setPhase("idle"), resetAfter * 1000);
    return () => clearTimeout(t);
  }, [phase, resetAfter]);

  const press = () => {
    if (phase === "idle") {
      // the pointer that just pressed is still on it, so cancel waits until it comes back
      setHover(false);
      run.current?.stop();
      value.jump(0);
      setPhase("loading");
      onDownload?.();
      onFeedback?.("start");
      if (progress !== undefined) return;
      run.current = animate(value, SIM.values, {
        duration: reduce ? 0.6 : duration,
        times: SIM.times,
        ease: "easeInOut",
        onComplete: () => finishRef.current(),
      });
    } else if (phase === "loading") {
      run.current?.stop();
      // the fill drains back rather than vanishing
      run.current = animate(value, 0, reduce ? NONE : { duration: 0.3, ease: OUT });
      setPhase("idle");
      onCancel?.();
      onFeedback?.("cancel");
    } else {
      onOpen?.();
      onFeedback?.("open");
    }
  };

  const cancelling = phase === "loading" && hover;
  const key = phase === "loading" ? (cancelling ? "cancel" : "pct") : phase;
  const swap = reduce
    ? { initial: false as const, animate: { opacity: 1 }, exit: { opacity: 0, transition: NONE } }
    : {
        initial: { opacity: 0, y: 8, filter: "blur(3px)" },
        animate: { opacity: 1, y: 0, filter: "blur(0px)" },
        exit: { opacity: 0, y: -8, filter: "blur(3px)" },
        transition: { type: "spring" as const, stiffness: 500, damping: 36 },
      };

  return (
    <motion.button
      type="button"
      data-slot="download-button"
      data-state={phase}
      disabled={disabled}
      aria-label={phase === "loading" ? `Downloading, ${pct}%. Press to cancel.` : undefined}
      initial={false}
      animate={bounds.width ? { width: bounds.width } : undefined}
      whileTap={disabled || reduce ? undefined : { scale: 0.95 }}
      transition={{ width: reduce ? NONE : SPRING, scale: { type: "spring", stiffness: 700, damping: 28 } }}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) press();
      }}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        if (event.pointerType === "mouse") setHover(true);
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        setHover(false);
      }}
      className={cn(
        "group/dl relative inline-flex shrink-0 cursor-pointer select-none items-center overflow-hidden font-medium whitespace-nowrap outline-hidden transition-colors duration-300 [-webkit-tap-highlight-color:transparent] [corner-shape:squircle] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none",
        phase === "done"
          ? "bg-[color-mix(in_oklab,var(--tone)_14%,transparent)] text-[color-mix(in_oklab,var(--tone),var(--foreground)_25%)]"
          : "bg-foreground/[0.06] text-foreground hover:bg-foreground/[0.1]",
        s.box,
        className,
      )}
      // motion mangles color-mix in style, so the tone goes through a variable
      style={{ "--tone": color, ...style } as CSSProperties}
      {...props}
    >
      {/* the fill is the same wash the finished button wears, so reaching 100% hands straight over */}
      <motion.span
        aria-hidden
        className="pointer-events-none absolute inset-0 origin-left bg-[color-mix(in_oklab,var(--tone)_14%,transparent)] shadow-[inset_-1.5px_0_0_color-mix(in_oklab,var(--tone)_45%,transparent)]"
        style={{ scaleX: value }}
        initial={false}
        animate={{ opacity: phase === "loading" ? 1 : 0 }}
        transition={{ duration: reduce || phase === "loading" ? 0 : 0.3 }}
      />
      <span ref={measure} className={cn("relative inline-flex h-full shrink-0 items-center", s.pad)}>
        <Glyph phase={phase} cancelling={cancelling} size={s.icon} reduce={!!reduce} />
        <span className="relative inline-flex tabular-nums">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span key={key} {...swap} className="inline-flex">
              {key === "pct" ? (
                <span className="inline-flex min-w-[4ch]" aria-hidden>
                  <Digits value={`${pct}%`} reduce={!!reduce} />
                </span>
              ) : key === "cancel" ? (
                "Cancel"
              ) : key === "done" ? (
                doneLabel
              ) : (
                label
              )}
            </motion.span>
          </AnimatePresence>
        </span>
      </span>
      <span className="sr-only" aria-live="polite">
        {phase === "done" ? "Download complete" : ""}
      </span>
    </motion.button>
  );
}

// each place rolls on its own, so 19% to 20% only turns the two digits that change
function Digits({ value, reduce }: { value: string; reduce: boolean }) {
  return (
    <>
      {[...value].map((ch, i, all) => (
        <span key={all.length - i} className="relative inline-flex">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={ch}
              initial={reduce ? false : { y: "70%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reduce ? { opacity: 0, transition: NONE } : { y: "-70%", opacity: 0 }}
              transition={{ type: "spring", stiffness: 600, damping: 40 }}
            >
              {ch}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </>
  );
}

function Glyph({ phase, cancelling, size, reduce }: { phase: Phase; cancelling: boolean; size: number; reduce: boolean }) {
  const t = (n: number) => (reduce ? 0 : n);
  const looping = phase === "loading" && !cancelling && !reduce;
  const arrow =
    phase === "idle"
      ? { y: 0, opacity: 1 }
      : looping
        ? { y: [-7, 2.5], opacity: [0, 1, 1, 0] }
        : { y: phase === "done" ? 4 : 0, opacity: 0 };

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="shrink-0 overflow-visible" aria-hidden>
      {/* the tray dips each time an arrow lands in it, and pops once when the file is in */}
      <motion.path
        key={phase === "done" ? "done" : "tray"}
        d="M4 14.5v3a2.5 2.5 0 0 0 2.5 2.5h11a2.5 2.5 0 0 0 2.5-2.5v-3"
        style={{ originX: 0.5, originY: 1 }}
        initial={phase === "done" && !reduce ? { scale: 1 } : false}
        animate={
          looping
            ? { scaleY: [1, 1, 0.8, 1], scaleX: [1, 1, 1.05, 1] }
            : phase === "done" && !reduce
              ? { scale: [1, 1.1, 0.97, 1] }
              : { scaleY: 1, scaleX: 1 }
        }
        transition={
          looping
            ? { duration: DROP, times: [0, LAND, LAND + 0.1, 1], ease: "easeOut", repeat: Infinity }
            : { duration: t(0.42), times: [0, 0.35, 0.7, 1], ease: "easeInOut" }
        }
      />
      {/* the arrow nudges down on hover at rest, then keeps dropping into the tray while it downloads */}
      <g className={cn("transition-transform duration-200 ease-out motion-reduce:transition-none", phase === "idle" && "group-hover/dl:translate-y-0.5")}>
        <motion.g
          initial={false}
          animate={arrow}
          transition={
            looping
              ? { duration: DROP, ease: [0.5, 0, 0.75, 0], repeat: Infinity, opacity: { duration: DROP, times: [0, 0.2, LAND, 1], repeat: Infinity } }
              : reduce
                ? NONE
                : { ...SPRING, opacity: { duration: 0.15 } }
          }
        >
          <path d="M12 3.5v9.5" />
          <path d="m7.5 8.5 4.5 4.5 4.5-4.5" />
        </motion.g>
      </g>
      {/* hovering a download in flight turns it into a cross, so cancelling is never a guess */}
      {[["M8.5 5.5l7 7", 0], ["M15.5 5.5l-7 7", 1]].map(([d, i]) => (
        <motion.path
          key={d}
          d={d as string}
          initial={false}
          animate={{ pathLength: cancelling ? 1 : 0, opacity: cancelling ? 1 : 0 }}
          transition={{ pathLength: { duration: t(0.18), ease: OUT, delay: t(cancelling ? (i as number) * 0.05 : 0) }, opacity: { duration: t(0.04), delay: t(cancelling ? 0 : 0.14) } }}
        />
      ))}
      <motion.path
        d="m7.5 8.5 3 3 6-6"
        stroke="var(--tone)"
        initial={false}
        animate={{ pathLength: phase === "done" ? 1 : 0, opacity: phase === "done" ? 1 : 0 }}
        transition={{ pathLength: { duration: t(0.32), ease: OUT, delay: t(phase === "done" ? 0.1 : 0) }, opacity: { duration: t(0.04), delay: t(phase === "done" ? 0.1 : 0.12) } }}
      />
    </svg>
  );
}
