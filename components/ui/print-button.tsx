"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type CSSProperties, type RefObject } from "react";
import { AnimatePresence, motion, useAnimate, useReducedMotion, type AnimationSequence } from "motion/react";
import useMeasure from "react-use-measure";
import { cn } from "@/lib/utils";

export type PrintButtonFeedback = "print" | "page" | "done" | "cancel";
type Phase = "idle" | "printing" | "done";

export type PrintButtonProps = Omit<ComponentProps<typeof motion.button>, "children" | "color"> & {
  label?: string;
  printingLabel?: string;
  doneLabel?: string;
  pages?: number;
  printed?: number;
  pageDuration?: number;
  resetAfter?: number;
  color?: string;
  size?: "sm" | "md" | "lg";
  onPrint?: () => void;
  onCancel?: () => void;
  onDone?: () => void;
  onFeedback?: (event: PrintButtonFeedback) => void;
};

const SIZES = {
  sm: { box: "h-9 rounded-[14px] text-[13px]", pad: "gap-2 pl-3 pr-3.5", icon: 16 },
  md: { box: "h-11 rounded-[18px] text-sm", pad: "gap-2.5 pl-4 pr-5", icon: 18 },
  lg: { box: "h-13 rounded-[22px] text-[15px]", pad: "gap-3 pl-5 pr-6", icon: 20 },
};

const SPRING = { type: "spring", stiffness: 420, damping: 32 } as const;
const NONE = { duration: 0 } as const;

type Ease = [number, number, number, number];
// the line feed motor: a sharp tick with no lead in
const TICK: Ease = [0.55, 0, 0.1, 1];
// the tiny spring back after a part overshoots its stop
const SETTLE: Ease = [0.3, 0, 0.2, 1];
const INHALE: Ease = [0.6, 0, 0.4, 1];
const BACK: Ease = [0.34, 1.56, 0.64, 1];
const DRAW: Ease = [0.65, 0, 0.25, 1];

// the sheet in icon units: hidden inside the body, a blank lip at rest, and fully out
const HIDDEN = -8;
const LIP = -4;
const LINES = 3;
// a finished page takes this long to drop clear before the next one starts
const FALL = 0.42;

type Beat = AnimationSequence[number];

function print(at: number, feed: number): Beat[] {
  const step = feed / LINES;
  const beats: Beat[] = [
    // the rollers grab the next sheet off the stack on top
    ["[data-stack]", { y: [0, 1.4, -0.2, 0] }, { duration: 0.34, times: [0, 0.4, 0.8, 1], ease: [INHALE, "easeOut", SETTLE], at }],
  ];
  for (let k = 0; k < LINES; k++) {
    const t = at + k * step;
    const y = HIDDEN + ((k + 1) * -HIDDEN) / LINES;
    beats.push(
      // the light flickers while a line prints, then the motor ticks the paper out a hair past and back
      ["[data-light]", { opacity: [1, 0.3, 1] }, { duration: step * 0.45, ease: "linear", at: t }],
      ["[data-sheet]", { y: [null, y + 0.4, y] }, { duration: step * 0.55, times: [0, 0.6, 1], ease: [TICK, SETTLE], at: t + step * 0.45 }],
      ["[data-body]", { y: [0, 0.35, -0.1, 0] }, { duration: step * 0.55, times: [0, 0.3, 0.65, 1], ease: ["easeOut", SETTLE, SETTLE], at: t + step * 0.45 }],
    );
  }
  return beats;
}

// the page tips off the rollers and drops out of the button, sides alternating, then a fresh one waits inside
function fall(at: number, page: number): Beat[] {
  const d = page % 2 ? 1 : -1;
  return [
    ["[data-sheet]", { y: [0, 1.5, 13], x: [0, 0.6 * d, 3 * d], rotate: [0, 3 * d, 16 * d], opacity: [1, 1, 0] }, { duration: FALL, times: [0, 0.25, 1], ease: [SETTLE, [0.4, 0, 0.9, 0.5]], at }],
    ["[data-sheet]", { y: HIDDEN, x: 0, rotate: 0, opacity: 1 }, { duration: 0, at: at + FALL }],
  ];
}

const lip = (at: number): Beat => ["[data-sheet]", { y: [HIDDEN, LIP + 0.5, LIP] }, { duration: 0.32, times: [0, 0.65, 1], ease: [TICK, SETTLE], at }];

function story(from: Phase, to: Phase, page: number, feed: number): AnimationSequence {
  if (from === "idle" && to === "printing")
    return [
      ["[data-light]", { opacity: 1, scale: [0.3, 1] }, { duration: 0.3, ease: BACK, at: 0 }],
      // the blank lip gives a little before the rollers draw it back in
      ["[data-sheet]", { y: [LIP, LIP + 0.6, HIDDEN] }, { duration: 0.24, times: [0, 0.3, 1], ease: [SETTLE, INHALE], at: 0 }],
      ...print(0.24, feed),
    ];
  if (to === "printing") return page > 1 ? [...fall(0, page - 1), ...print(FALL, feed)] : [];
  if (to === "done")
    return [
      ...fall(0, page),
      ["[data-light]", { opacity: 0, scale: 0.3 }, { duration: 0.14, ease: "easeIn", at: 0.28 }],
      ["[data-slot]", { opacity: 0 }, { duration: 0.14, ease: "easeIn", at: 0.28 }],
      ["[data-body]", { scale: [1, 1.1, 0.98, 1] }, { duration: 0.4, times: [0, 0.35, 0.7, 1], ease: [BACK, "easeInOut", "easeInOut"], at: 0.38 }],
      ["[data-check]", { pathLength: [0, 1], opacity: [1, 1] }, { duration: 0.32, ease: DRAW, at: 0.42 }],
    ];
  if (from === "printing")
    return [
      ["[data-light]", { opacity: 0 }, { duration: 0.16, ease: "easeOut", at: 0 }],
      ["[data-sheet]", { y: HIDDEN, x: 0, rotate: 0, opacity: 1 }, { duration: 0.22, ease: INHALE, at: 0 }],
      lip(0.26),
    ];
  return [
    // round caps leave a dot at zero length, so the check also fades
    ["[data-check]", { pathLength: 0, opacity: [1, 1, 0] }, { duration: 0.16, ease: "easeIn", at: 0 }],
    ["[data-slot]", { opacity: 1 }, { duration: 0.14, ease: "easeOut", at: 0.12 }],
    lip(0.14),
  ];
}

// with reduced motion every beat lands on its end state at once
const instant = (seq: AnimationSequence) => seq.map((b) => [(b as unknown[])[0], (b as unknown[])[1], { duration: 0, at: 0 }]) as AnimationSequence;

const LABEL_AT: Record<Phase, number> = { printing: 0.1, done: 0.42, idle: 0.14 };

export function PrintButton({
  label = "Print",
  printingLabel = "Printing",
  doneLabel = "Printed",
  pages = 3,
  printed,
  pageDuration = 1.2,
  resetAfter = 3,
  color = "#10b981",
  size = "md",
  onPrint,
  onCancel,
  onDone,
  onFeedback,
  disabled,
  className,
  style,
  onClick,
  ...props
}: PrintButtonProps) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("idle");
  const [shown, setShown] = useState<Phase>("idle");
  const [sim, setSim] = useState(0);
  const [scope, play] = useAnimate<SVGSVGElement>();
  const prev = useRef({ phase: "idle" as Phase, page: 0 });
  const [measure, bounds] = useMeasure({ offsetSize: true });
  const s = SIZES[size];
  const total = Math.max(1, Math.round(pages));
  const count = Math.min(total, Math.max(0, Math.floor(printed ?? sim)));
  const current = Math.min(total, count + 1);
  const page = phase === "printing" ? current : 0;

  const finish = useRef(() => {});
  useEffect(() => {
    finish.current = () => {
      onDone?.();
      onFeedback?.("done");
    };
  });

  useEffect(() => {
    if (printed !== undefined || phase !== "printing") return;
    const t = setInterval(() => setSim((n) => n + 1), pageDuration * 1000);
    return () => clearInterval(t);
  }, [printed, phase, pageDuration]);

  useEffect(() => {
    if (phase !== "printing" || count < total) return;
    // a beat after the last tick, so the final page has settled before it drops
    const t = setTimeout(() => {
      setPhase("done");
      finish.current();
    }, 120);
    return () => clearTimeout(t);
  }, [phase, count, total]);

  useEffect(() => {
    if (phase !== "done" || !resetAfter) return;
    const t = setTimeout(() => setPhase("idle"), resetAfter * 1000);
    return () => clearTimeout(t);
  }, [phase, resetAfter]);

  useEffect(() => {
    const from = prev.current;
    prev.current = { phase, page };
    if (from.phase === phase && from.page === page) return;
    if (from.phase === "printing" && phase === "printing") onFeedback?.("page");
    // a page has to print in the time it is given, after the last one has dropped clear
    const feed = Math.max(0.3, Math.min(0.9, pageDuration - FALL - 0.1));
    const seq = story(from.phase, phase, page, feed);
    const run = play(reduce ? instant(seq) : seq);
    const t = from.phase !== phase ? setTimeout(() => setShown(phase), reduce ? 0 : LABEL_AT[phase] * 1000) : undefined;
    return () => {
      clearTimeout(t);
      run.complete();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, page, play, reduce, pageDuration]);

  const press = () => {
    if (phase === "idle") {
      setSim(0);
      setPhase("printing");
      onPrint?.();
      onFeedback?.("print");
    } else if (phase === "printing") {
      setPhase("idle");
      onCancel?.();
      onFeedback?.("cancel");
    }
  };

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
      data-slot="print-button"
      data-state={phase}
      disabled={disabled}
      aria-label={phase === "printing" ? `${printingLabel || "Printing"} page ${current} of ${total}. Press to cancel.` : undefined}
      aria-disabled={phase === "done" || undefined}
      initial={false}
      animate={bounds.width ? { width: bounds.width } : undefined}
      whileTap={disabled || reduce || phase === "done" ? undefined : { scale: 0.95 }}
      transition={{ width: reduce ? NONE : SPRING, scale: { type: "spring", stiffness: 700, damping: 28 } }}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) press();
      }}
      className={cn(
        "relative inline-flex shrink-0 select-none items-center overflow-hidden font-medium whitespace-nowrap outline-hidden transition-colors duration-300 [-webkit-tap-highlight-color:transparent] [corner-shape:squircle] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none",
        shown === "done"
          ? "cursor-default bg-[color-mix(in_oklab,var(--tone)_14%,transparent)] text-[color-mix(in_oklab,var(--tone),var(--foreground)_25%)]"
          : "cursor-pointer bg-foreground/[0.06] text-foreground hover:bg-foreground/[0.1]",
        s.box,
        className,
      )}
      // motion mangles color-mix in style, so the tone goes through a variable
      style={{ "--tone": color, ...style } as CSSProperties}
      {...props}
    >
      <span ref={measure} className={cn("relative inline-flex h-full shrink-0 items-center", s.pad)}>
        <Glyph scope={scope} size={s.icon} />
        <span className="relative inline-flex tabular-nums">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span key={shown} {...swap} className="inline-flex items-baseline">
              {shown === "printing" ? (
                <>
                  {printingLabel && <span className="mr-1.5">{printingLabel}</span>}
                  <span className="inline-flex justify-end" style={{ minWidth: `${String(total).length}ch` }} aria-hidden>
                    <Digits value={String(current)} reduce={!!reduce} />
                  </span>
                  <span className="mx-0.5 opacity-35" aria-hidden>
                    /
                  </span>
                  <span className="opacity-55" aria-hidden>
                    {total}
                  </span>
                </>
              ) : shown === "done" ? (
                doneLabel
              ) : (
                label
              )}
            </motion.span>
          </AnimatePresence>
        </span>
      </span>
      <span className="sr-only" aria-live="polite">
        {phase === "done" ? doneLabel : ""}
      </span>
    </motion.button>
  );
}

// each place rolls on its own, so 9 to 10 only turns what changes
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

function Glyph({ scope, size }: { scope: RefObject<SVGSVGElement | null>; size: number }) {
  const clip = `print-${useId().replace(/[^\w-]/g, "")}`;
  return (
    <svg ref={scope} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="shrink-0 overflow-visible" aria-hidden>
      {/* paper only shows once it is out of the slot */}
      <clipPath id={clip}>
        <rect x="-12" y="14" width="48" height="40" />
      </clipPath>

      <motion.path data-stack d="M7 8V4.5A1.5 1.5 0 0 1 8.5 3h7A1.5 1.5 0 0 1 17 4.5V8" />

      <g clipPath={`url(#${clip})`}>
        <motion.g data-sheet initial={{ y: LIP }} style={{ originX: 0.5, originY: 0 }}>
          <rect x="7" y="13" width="10" height="8" rx="1" />
          <path d="M9.5 16.5h5M9.5 18.6h3" strokeWidth={1.6} />
        </motion.g>
      </g>

      <motion.g data-body style={{ originX: 0.5, originY: 0.5 }}>
        <path d="M7 17H5.5A2.5 2.5 0 0 1 3 14.5v-4A2.5 2.5 0 0 1 5.5 8h13a2.5 2.5 0 0 1 2.5 2.5v4a2.5 2.5 0 0 1-2.5 2.5H17" />
        {/* the slot closes once done, so the check has the whole face */}
        <motion.path data-slot d="M7 14h10" />
        <motion.circle data-light cx="17.6" cy="11" r="1.1" fill="var(--tone)" stroke="none" initial={{ opacity: 0 }} style={{ originX: 0.5, originY: 0.5 }} />
        <motion.path data-check d="m9.4 12 1.9 1.9 3.6-3.8" stroke="var(--tone)" initial={{ pathLength: 0, opacity: 0 }} />
      </motion.g>
    </svg>
  );
}
