"use client";

import type { ComponentProps } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type EmptyCalendarProps = ComponentProps<"div">;

const spring = { type: "spring", stiffness: 420, damping: 26 } as const;
const line = { stroke: "currentColor", strokeOpacity: 0.45, strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export function EmptyCalendar({ className, ...props }: EmptyCalendarProps) {
  const reduce = useReducedMotion();

  return (
    <div data-slot="empty-calendar" role="img" aria-label="No meetings" className={cn("relative size-20", className)} {...props}>
      <motion.svg
        viewBox="0 0 80 80"
        fill="none"
        aria-hidden
        initial={reduce ? false : { opacity: 0, y: 10, scale: 0.92 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={spring}
        className="absolute inset-0 size-full text-foreground"
      >
        <rect x="16" y="20" width="48" height="44" rx="9" className="fill-foreground/[0.04]" {...line} strokeOpacity={0.16} />
        <path d="M16 31h48M30 15v9M50 15v9" {...line} />
        <motion.g
          initial={reduce ? false : { opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...spring, delay: reduce ? 0 : 0.3 }}
        >
          <path d="M29 38.5l5 5m0-5-5 5M46 38.5l5 5m0-5-5 5M33 52h14" {...line} />
          <path d="M40 52v3a2.5 2.5 0 0 0 5 0v-3" className="fill-rose-400" {...line} />
        </motion.g>
      </motion.svg>
    </div>
  );
}
