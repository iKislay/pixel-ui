"use client";

import { useState, type ComponentProps } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import useMeasure from "react-use-measure";
import { cn } from "@/lib/utils";

export type MuteToggleFeedback = "mute" | "unmute";

export type MuteToggleProps = Omit<ComponentProps<typeof motion.button>, "children" | "color"> & {
  muted?: boolean;
  defaultMuted?: boolean;
  onMutedChange?: (muted: boolean) => void;
  showLabel?: boolean;
  label?: string;
  mutedLabel?: string;
  variant?: "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
  mutedColor?: string;
  onFeedback?: (event: MuteToggleFeedback) => void;
};

const SIZES = {
  sm: { box: "h-9 rounded-[14px] text-[13px]", side: 36, pad: "gap-1.5 pl-2.5 pr-3.5", icon: 18 },
  md: { box: "h-11 rounded-[18px] text-sm", side: 44, pad: "gap-2 pl-3 pr-4.5", icon: 20 },
  lg: { box: "h-13 rounded-[22px] text-[15px]", side: 52, pad: "gap-2.5 pl-3.5 pr-5.5", icon: 22 },
};

const VARIANTS = {
  secondary: "bg-foreground/[0.06] hover:bg-foreground/[0.1]",
  ghost: "hover:bg-foreground/[0.06]",
};

const SPRING = { type: "spring", stiffness: 420, damping: 32 } as const;
const POP = { type: "spring", stiffness: 600, damping: 18 } as const;
const OUT = [0.23, 1, 0.32, 1] as const;
const NONE = { duration: 0 } as const;

export function MuteToggle({
  muted,
  defaultMuted = false,
  onMutedChange,
  showLabel = false,
  label = "Sound on",
  mutedLabel = "Muted",
  variant = "secondary",
  size = "md",
  mutedColor,
  onFeedback,
  disabled,
  className,
  onClick,
  ...props
}: MuteToggleProps) {
  const reduce = useReducedMotion();
  const [own, setOwn] = useState(defaultMuted);
  const on = muted ?? own;
  // counts presses so the cone kick and the echo replay, and stay still on mount
  const [presses, setPresses] = useState(0);
  const [measure, bounds] = useMeasure({ offsetSize: true });
  const s = SIZES[size];
  const text = on ? mutedLabel : label;

  return (
    <motion.button
      type="button"
      data-slot="mute-toggle"
      data-state={on ? "muted" : "unmuted"}
      disabled={disabled}
      // a visible label already names the state, so only the bare icon reports it as pressed
      aria-pressed={showLabel ? undefined : on}
      aria-label={showLabel ? undefined : "Mute"}
      initial={false}
      animate={{ width: showLabel ? bounds.width || undefined : s.side }}
      whileTap={disabled || reduce ? undefined : { scale: 0.92 }}
      transition={{ width: reduce ? NONE : SPRING, scale: { type: "spring", stiffness: 700, damping: 28 } }}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        const next = !on;
        if (muted === undefined) setOwn(next);
        setPresses((n) => n + 1);
        onMutedChange?.(next);
        onFeedback?.(next ? "mute" : "unmute");
      }}
      className={cn(
        "relative inline-flex shrink-0 cursor-pointer select-none items-center overflow-hidden font-medium whitespace-nowrap text-foreground outline-hidden transition-colors duration-200 [-webkit-tap-highlight-color:transparent] [corner-shape:squircle] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none",
        VARIANTS[variant],
        s.box,
        className,
      )}
      {...props}
    >
      <span
        ref={measure}
        className={cn("inline-flex h-full shrink-0 items-center", showLabel ? s.pad : "justify-center")}
        style={showLabel ? undefined : { width: s.side }}
      >
        <span
          className={cn("flex shrink-0 transition-colors duration-200 motion-reduce:transition-none", on && !mutedColor && "text-foreground/55")}
          style={{ color: on ? mutedColor : undefined }}
        >
          <Speaker muted={on} presses={presses} size={s.icon} reduce={!!reduce} />
        </span>
        {showLabel && (
          <span className="relative inline-flex">
            <AnimatePresence initial={false} mode="popLayout" custom={on ? 1 : -1}>
              <motion.span
                key={text}
                custom={on ? 1 : -1}
                variants={{
                  enter: (dir: number) => ({ opacity: 0, y: 8 * dir, filter: "blur(3px)" }),
                  rest: { opacity: 1, y: 0, filter: "blur(0px)" },
                  leave: (dir: number) => ({ opacity: 0, y: -8 * dir, filter: "blur(3px)" }),
                }}
                initial={reduce ? false : "enter"}
                animate="rest"
                exit={reduce ? undefined : "leave"}
                transition={reduce ? NONE : { type: "spring", stiffness: 500, damping: 36 }}
              >
                {text}
              </motion.span>
            </AnimatePresence>
          </span>
        )}
      </span>
    </motion.button>
  );
}

// waves fold back into the cone from the mouth of the speaker
const MOUTH = { originX: "12px", originY: "12px", transformBox: "view-box" } as const;

function Speaker({ muted, presses, size, reduce }: { muted: boolean; presses: number; size: number; reduce: boolean }) {
  const t = (n: number) => (reduce ? 0 : n);
  // muting pulls the outer wave in first; unmuting lets the inner one out first
  const wave = (i: number) => ({
    style: MOUTH,
    initial: false as const,
    animate: muted ? { opacity: 0, scale: 0.35, x: -2.5 } : { opacity: 1, scale: 1, x: 0 },
    transition: reduce ? NONE : { ...SPRING, delay: muted ? (1 - i) * 0.04 : 0.06 + i * 0.07, opacity: { duration: 0.16, delay: muted ? (1 - i) * 0.04 : 0.06 + i * 0.07 } },
  });
  const stroke = (i: number) => ({
    initial: false as const,
    animate: { pathLength: muted ? 1 : 0, opacity: muted ? 1 : 0 },
    transition: {
      pathLength: { duration: t(0.2), ease: OUT, delay: t(muted ? 0.1 + i * 0.07 : 0) },
      // round caps paint a dot at zero length, so the stroke also fades
      opacity: { duration: t(0.04), delay: t(muted ? 0.1 + i * 0.07 : 0.14) },
    },
  });

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="overflow-visible" aria-hidden>
      <motion.path
        key={presses}
        d="M11 5.2 6.6 8.6H4.2a1.2 1.2 0 0 0-1.2 1.2v4.4a1.2 1.2 0 0 0 1.2 1.2h2.4l4.4 3.4Z"
        style={{ originX: "7px", originY: "12px", transformBox: "view-box" }}
        // the cone recoils when it goes quiet and thumps forward when sound comes back
        initial={presses && !reduce ? (muted ? { scale: 0.86, x: -0.8 } : { scale: 1.12, x: 0.6 }) : false}
        animate={{ scale: 1, x: 0 }}
        transition={POP}
      />
      <motion.path d="M15 9.2a4 4 0 0 1 0 5.6" {...wave(0)} />
      <motion.path d="M18 6.4a8 8 0 0 1 0 11.2" {...wave(1)} />
      {/* one faint ring travels out past the speaker each time it is unmuted */}
      {!muted && presses > 0 && !reduce && (
        <motion.path
          key={`echo-${presses}`}
          d="M20.6 4a11.4 11.4 0 0 1 0 16"
          style={MOUTH}
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: [0, 0.45, 0], scale: [0.7, 1, 1.12] }}
          transition={{ duration: 0.55, delay: 0.14, ease: "easeOut", times: [0, 0.35, 1] }}
        />
      )}
      <motion.path d="M16 9.5l5 5" {...stroke(0)} />
      <motion.path d="M21 9.5l-5 5" {...stroke(1)} />
    </svg>
  );
}
