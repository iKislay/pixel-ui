"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type CSSProperties, type RefObject } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useAnimate,
  useMotionValue,
  useReducedMotion,
  type AnimationPlaybackControls,
  type AnimationSequence,
  type MotionValue,
} from "motion/react";
import useMeasure from "react-use-measure";
import { cn } from "@/lib/utils";

export type ArchiveButtonFeedback = "archive" | "undo" | "commit";
type Phase = "idle" | "pending" | "done";

export type ArchiveButtonProps = Omit<ComponentProps<typeof motion.button>, "children" | "color"> & {
  label?: string;
  archivedLabel?: string;
  undoLabel?: string;
  undoWindow?: number;
  pauseOnHover?: boolean;
  resetAfter?: number;
  color?: string;
  size?: "sm" | "md" | "lg";
  onArchive?: () => void;
  onUndo?: () => void;
  onCommit?: () => void;
  onFeedback?: (event: ArchiveButtonFeedback) => void;
};

const SIZES = {
  sm: { box: "h-9 rounded-[14px] text-[13px]", pad: "gap-2 pl-3 pr-3.5", icon: 16 },
  md: { box: "h-11 rounded-[18px] text-sm", pad: "gap-2.5 pl-4 pr-5", icon: 18 },
  lg: { box: "h-13 rounded-[22px] text-[15px]", pad: "gap-3 pl-5 pr-6", icon: 20 },
};

const SPRING = { type: "spring", stiffness: 420, damping: 32 } as const;
const NONE = { duration: 0 } as const;

type Ease = [number, number, number, number];
// a flick of the wrist: away fast, long soft settle
const FLICK: Ease = [0.12, 0.8, 0.2, 1];
// falling under its own weight, still speeding up at impact
const FALL: Ease = [0.4, 0, 0.9, 0.5];
// thrown up and out, still moving as it leaves
const TOSS: Ease = [0.15, 0.6, 0.4, 1];
const BACK: Ease = [0.34, 1.56, 0.64, 1];
const DRAW: Ease = [0.65, 0, 0.25, 1];

// the sheet starts above the button's top edge, which clips it, so it falls through the whole pill
const SKY = -20;
const IN = 15;

// the label waits for the beat where the icon's story lands
const LABEL_AT: Record<Phase, number> = { pending: 0.62, idle: 0.5, done: 0.16 };

type Beat = AnimationSequence[number];

const open = (at: number): Beat => ["[data-lid]", { rotate: [0, -122, -110], y: [0, -1, -0.6] }, { duration: 0.34, times: [0, 0.6, 1], ease: [FLICK, "easeInOut"], at }];
// it drops shut and bounces twice, each smaller
const shut = (at: number): Beat => [
  "[data-lid]",
  { rotate: [-110, 0, -10, 0, -3, 0], y: [-0.6, 0, -0.4, 0, 0, 0] },
  { duration: 0.46, times: [0, 0.4, 0.58, 0.74, 0.87, 1], ease: [FALL, "easeOut", "easeIn", "easeOut", "easeIn"], at },
];
const thud = (at: number, depth: number): Beat => [
  "[data-box]",
  { scaleY: [1, depth, 1.03, 1], scaleX: [1, 2.04 - depth, 0.99, 1] },
  { duration: 0.28, times: [0, 0.3, 0.65, 1], ease: ["easeOut", "easeInOut", "easeInOut"], at },
];

function story(from: Phase, to: Phase): AnimationSequence {
  if (from === "idle" && to === "pending")
    return [
      open(0),
      ["[data-sheet]", { y: [SKY, IN], opacity: [1, 1] }, { duration: 0.3, ease: FALL, at: 0.1 }],
      // air catches the sheet on the way down
      ["[data-sheet]", { rotate: [-26, 6, -12, -4] }, { duration: 0.3, times: [0, 0.45, 0.8, 1], ease: "easeInOut", at: 0.1 }],
      thud(0.38, 0.86),
      shut(0.42),
      thud(0.6, 0.94),
      ["[data-ring]", { opacity: [0, 1], scale: [0.6, 1] }, { duration: 0.4, ease: BACK, at: 0.66 }],
    ];
  if (from === "pending" && to === "idle")
    return [
      ["[data-ring]", { opacity: 0, scale: 0.7 }, { duration: 0.16, ease: "easeIn", at: 0 }],
      open(0.02),
      // the box kicks to throw the sheet back out
      ["[data-box]", { scaleY: [1, 1.1, 0.96, 1] }, { duration: 0.26, times: [0, 0.3, 0.65, 1], ease: ["easeOut", "easeInOut", "easeInOut"], at: 0.14 }],
      ["[data-sheet]", { y: [IN, SKY], rotate: [-4, 22], opacity: [1, 1] }, { duration: 0.3, ease: TOSS, at: 0.14 }],
      shut(0.34),
      thud(0.52, 0.94),
    ];
  if (to === "done")
    return [
      ["[data-ring]", { opacity: 0, scale: 1.2 }, { duration: 0.22, ease: "easeOut", at: 0 }],
      ["[data-handle]", { scaleX: 0, opacity: 0 }, { duration: 0.12, ease: "easeIn", at: 0.02 }],
      ["[data-box]", { scale: [1, 1.1, 0.98, 1] }, { duration: 0.4, times: [0, 0.35, 0.7, 1], ease: [BACK, "easeInOut", "easeInOut"], at: 0.1 }],
      ["[data-check]", { pathLength: [0, 1], opacity: [1, 1] }, { duration: 0.3, ease: DRAW, at: 0.14 }],
    ];
  return [
    // round caps leave a dot at zero length, so the check also fades
    ["[data-check]", { pathLength: 0, opacity: [1, 1, 0] }, { duration: 0.16, ease: "easeIn", at: 0 }],
    ["[data-handle]", { scaleX: [0, 1], opacity: [1, 1] }, { duration: 0.3, ease: BACK, at: 0.12 }],
  ];
}

// with reduced motion every beat lands on its end state at once
const instant = (seq: AnimationSequence) => seq.map((b) => [(b as unknown[])[0], (b as unknown[])[1], { duration: 0, at: 0 }]) as AnimationSequence;

export function ArchiveButton({
  label = "Archive",
  archivedLabel = "Archived",
  undoLabel = "Undo",
  undoWindow = 5,
  pauseOnHover = true,
  resetAfter = 2,
  color = "#f59e0b",
  size = "md",
  onArchive,
  onUndo,
  onCommit,
  onFeedback,
  disabled,
  className,
  style,
  onClick,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  ...props
}: ArchiveButtonProps) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("idle");
  const [shown, setShown] = useState<Phase>("idle");
  const prev = useRef<Phase>("idle");
  const left = useMotionValue(1);
  const timer = useRef<AnimationPlaybackControls>(undefined);
  const held = useRef({ hover: false, focus: false });
  const [scope, play] = useAnimate<HTMLSpanElement>();
  const [measure, bounds] = useMeasure({ offsetSize: true });
  const s = SIZES[size];

  // latest callbacks, so a parent re-render never restarts the countdown
  const commit = useRef(() => {});
  useEffect(() => {
    commit.current = () => {
      onCommit?.();
      onFeedback?.("commit");
    };
  });

  useEffect(() => () => timer.current?.stop(), []);

  useEffect(() => {
    const from = prev.current;
    prev.current = phase;
    if (from === phase) return;
    const seq = story(from, phase);
    const run = play(reduce ? instant(seq) : seq);
    const t = setTimeout(() => setShown(phase), reduce ? 0 : LABEL_AT[phase] * 1000);
    return () => {
      clearTimeout(t);
      run.complete();
    };
  }, [phase, play, reduce]);

  useEffect(() => {
    if (phase !== "done" || !resetAfter) return;
    const t = setTimeout(() => setPhase("idle"), resetAfter * 1000);
    return () => clearTimeout(t);
  }, [phase, resetAfter]);

  // the window holds while you point at it or tab to it, so there is time to decide
  const sync = () => {
    const t = timer.current;
    if (!t) return;
    if (pauseOnHover && (held.current.hover || held.current.focus)) t.pause();
    else t.play();
  };
  const hold = (key: "hover" | "focus", on: boolean) => {
    held.current[key] = on;
    sync();
  };

  const press = () => {
    if (phase === "idle") {
      setPhase("pending");
      onArchive?.();
      onFeedback?.("archive");
      left.jump(1);
      // the press itself does not hold the ring; pointing back at it or tabbing to it does
      held.current = { hover: false, focus: false };
      timer.current = animate(left, 0, {
        duration: undoWindow,
        ease: "linear",
        onComplete: () => {
          timer.current = undefined;
          setPhase("done");
          commit.current();
        },
      });
      sync();
    } else if (phase === "pending") {
      timer.current?.stop();
      timer.current = undefined;
      setPhase("idle");
      onUndo?.();
      onFeedback?.("undo");
    }
  };

  const tone = shown !== "idle";

  return (
    <motion.button
      type="button"
      data-slot="archive-button"
      data-state={phase}
      disabled={disabled}
      aria-label={phase === "pending" ? `${archivedLabel}. Press to ${undoLabel.toLowerCase()}.` : undefined}
      aria-disabled={phase === "done" || undefined}
      initial={false}
      animate={bounds.width ? { width: bounds.width } : undefined}
      whileTap={disabled || reduce || phase === "done" ? undefined : { scale: 0.95 }}
      transition={{ width: reduce ? NONE : SPRING, scale: { type: "spring", stiffness: 700, damping: 28 } }}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) press();
      }}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        if (event.pointerType === "mouse") hold("hover", true);
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        hold("hover", false);
      }}
      onFocus={(event) => {
        onFocus?.(event);
        if (event.currentTarget.matches(":focus-visible")) hold("focus", true);
      }}
      onBlur={(event) => {
        onBlur?.(event);
        hold("focus", false);
      }}
      className={cn(
        "relative inline-flex shrink-0 select-none items-center overflow-hidden font-medium whitespace-nowrap outline-hidden transition-colors duration-300 [-webkit-tap-highlight-color:transparent] [corner-shape:squircle] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none",
        tone
          ? "bg-[color-mix(in_oklab,var(--tone)_14%,transparent)] text-[color-mix(in_oklab,var(--tone),var(--foreground)_25%)]"
          : "bg-foreground/[0.06] text-foreground hover:bg-foreground/[0.1]",
        shown === "pending" && "hover:bg-[color-mix(in_oklab,var(--tone)_20%,transparent)]",
        phase === "done" ? "cursor-default" : "cursor-pointer",
        s.box,
        className,
      )}
      // motion mangles color-mix in style, so the tone goes through a variable
      style={{ "--tone": color, ...style } as CSSProperties}
      {...props}
    >
      <span ref={measure} className={cn("relative inline-flex h-full shrink-0 items-center", s.pad)}>
        <Glyph scope={scope} left={left} size={s.icon} />
        <span className="relative inline-flex">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={shown}
              initial={reduce ? false : { opacity: 0, y: 8, filter: "blur(3px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={reduce ? { opacity: 0, transition: NONE } : { opacity: 0, y: -8, filter: "blur(3px)" }}
              transition={{ type: "spring", stiffness: 500, damping: 36 }}
              className="inline-flex"
            >
              {shown === "pending" ? (
                <>
                  <span className="opacity-60">{archivedLabel}</span>
                  <span className="mx-1.5 opacity-30" aria-hidden>
                    ·
                  </span>
                  {undoLabel}
                </>
              ) : shown === "done" ? (
                archivedLabel
              ) : (
                label
              )}
            </motion.span>
          </AnimatePresence>
        </span>
      </span>
      <span className="sr-only" aria-live="polite">
        {phase === "idle" ? "" : archivedLabel}
      </span>
    </motion.button>
  );
}

function Glyph({ scope, left, size }: { scope: RefObject<HTMLSpanElement | null>; left: MotionValue<number>; size: number }) {
  const ring = size + 12;
  const clip = `archive-${useId().replace(/[^\w-]/g, "")}`;
  return (
    <span ref={scope} className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="overflow-visible" aria-hidden>
        {/* the sheet only shows above the mouth of the box, so it reads as dropping inside */}
        <clipPath id={clip}>
          <rect x="-12" y="-40" width="48" height="50" />
        </clipPath>
        <g clipPath={`url(#${clip})`}>
          <g transform="translate(12 0)">
            <motion.g data-sheet initial={{ y: SKY, opacity: 0 }} style={{ originX: 0.5, originY: 0.5 }}>
              <rect x="-3.5" y="-4.5" width="7" height="9" rx="1.2" />
              <path d="M-1.4 -1h2.8" />
            </motion.g>
          </g>
        </g>

        <motion.g data-box style={{ originX: 0.5, originY: 1 }}>
          <path d="M5 9v9a2.5 2.5 0 0 0 2.5 2.5h9A2.5 2.5 0 0 0 19 18V9" />
          <motion.path data-handle d="M10 13h4" style={{ originX: 0.5, originY: 0.5 }} />
          <motion.path data-check d="m9.2 14 2 2 3.6-3.8" initial={{ pathLength: 0, opacity: 0 }} />
        </motion.g>

        {/* the lid hinges on its left corner */}
        <motion.rect data-lid x="3" y="4" width="18" height="5" rx="1.5" style={{ originX: 0, originY: 1 }} />
      </svg>

      {/* the undo window: a ring that drains back to twelve o'clock */}
      <motion.svg data-ring width={ring} height={ring} viewBox="0 0 24 24" fill="none" className="pointer-events-none absolute" initial={{ opacity: 0 }} aria-hidden>
        <circle cx="12" cy="12" r="11" stroke="currentColor" strokeOpacity={0.15} strokeWidth={1.25} />
        <motion.circle cx="12" cy="12" r="11" stroke="var(--tone)" strokeWidth={1.25} strokeLinecap="round" style={{ pathLength: left }} transform="rotate(-90 12 12)" />
      </motion.svg>
    </span>
  );
}
