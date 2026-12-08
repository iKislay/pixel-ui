"use client";

import { useEffect, useState, type ComponentProps } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type ResendTimerFeedback = "ready" | "resend";

export type ResendTimerProps = Omit<ComponentProps<"button">, "children"> & {
  seconds?: number;
  label?: string;
  onResend?: () => void;
  onFeedback?: (event: ResendTimerFeedback) => void;
};

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function ResendTimer({
  seconds = 30,
  label = "Resend",
  onResend,
  onFeedback,
  type = "button",
  className,
  onClick,
  ...props
}: ResendTimerProps) {
  const reduce = useReducedMotion();
  const [left, setLeft] = useState(seconds);
  const ready = left <= 0;

  useEffect(() => {
    if (ready) return;
    const timer = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(timer);
  }, [left, ready]);

  useEffect(() => {
    if (ready && seconds > 0) onFeedback?.("ready");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const swap = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0 } }
    : {
        initial: { opacity: 0, y: 8, filter: "blur(3px)" },
        animate: { opacity: 1, y: 0, filter: "blur(0px)" },
        exit: { opacity: 0, y: -8, filter: "blur(3px)" },
        transition: { type: "spring" as const, stiffness: 500, damping: 36 },
      };

  return (
    <button
      data-slot="resend-timer"
      data-ready={ready || undefined}
      type={type}
      disabled={!ready}
      onClick={(event) => {
        onFeedback?.("resend");
        onResend?.();
        setLeft(seconds);
        onClick?.(event);
      }}
      className={cn(
        "relative inline-flex h-8 cursor-pointer items-center overflow-hidden rounded-full px-2 text-sm font-medium whitespace-nowrap text-foreground/45 tabular-nums outline-hidden transition-colors duration-200 hover:text-foreground focus-visible:outline-2 focus-visible:outline-brand disabled:cursor-default disabled:hover:text-foreground/45 data-ready:text-foreground/80 motion-reduce:transition-none",
        className,
      )}
      {...props}
    >
      <AnimatePresence initial={false} mode="popLayout">
        {ready ? (
          <motion.span key="ready" {...swap} className="underline decoration-foreground/25 underline-offset-[3px]">
            {label}
          </motion.span>
        ) : (
          <motion.span key="waiting" {...swap} className="inline-flex">
            {label} in&nbsp;
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span key={left} {...swap} aria-hidden>
                {clock(left)}
              </motion.span>
            </AnimatePresence>
            <span className="sr-only">{left} seconds</span>
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
