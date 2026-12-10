"use client";

import type { ComponentProps } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type EmptyCalendarProps = ComponentProps<"div">;

const spring = { type: "spring", stiffness: 420, damping: 26 } as const;
const line = { stroke: "currentColor", strokeOpacity: 0.45, strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const sparkles = [
  { x: 15, y: 25, delay: 0.7 },
  { x: 66, y: 60, delay: 0.85 },
];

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
        <circle cx="40" cy="40" r="30" className="fill-foreground/[0.05]" />
        <g transform="rotate(-8 40 40)">
          <rect x="27" y="24" width="36" height="34" rx="5" className="fill-background" {...line} strokeOpacity={0.25} />
          <rect x="21" y="21" width="38" height="35" rx="6" className="fill-background" {...line} />
          <path d="M21 30h38" {...line} />
          {[29, 38, 47].map((x) => (
            <path key={x} d={`M${x} 26v-7a2.5 2.5 0 0 1 5 0v3`} {...line} />
          ))}
          <motion.g
            initial={reduce ? false : { opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ ...spring, delay: reduce ? 0 : 0.35 }}
          >
            <path d="M31 36.5l4 4m0-4-4 4M45 36.5l4 4m0-4-4 4M36 46h8" {...line} />
            <path d="M39 46v2a1.6 1.6 0 0 0 3.2 0v-2" {...line} />
          </motion.g>
          <rect x="15" y="51" width="30" height="9" rx="4.5" className="fill-background" {...line} />
          <circle cx="19.5" cy="55.5" r="2.2" {...line} />
        </g>
        {sparkles.map((s) => (
          <motion.path
            key={s.x}
            d={`M${s.x} ${s.y - 4}Q${s.x} ${s.y} ${s.x + 4} ${s.y}Q${s.x} ${s.y} ${s.x} ${s.y + 4}Q${s.x} ${s.y} ${s.x - 4} ${s.y}Q${s.x} ${s.y} ${s.x} ${s.y - 4}Z`}
            {...line}
            strokeWidth={1.2}
            initial={reduce ? false : { opacity: 0, scale: 0.3 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ ...spring, delay: reduce ? 0 : s.delay }}
          />
        ))}
      </motion.svg>
    </div>
  );
}
