"use client";

import type { ComponentProps } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type EmptyCalendarProps = ComponentProps<"div">;

const spring = { type: "spring", stiffness: 420, damping: 26 } as const;
const days = Array.from({ length: 12 }, (_, i) => ({ x: 22 + (i % 4) * 10, y: 40 + Math.floor(i / 4) * 8 }));
const sparkles = [
  { x: 9, y: 24, delay: 0.75 },
  { x: 71, y: 62, delay: 0.9 },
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
        <rect x="14" y="18" width="52" height="50" rx="9" className="fill-foreground/[0.04]" stroke="currentColor" strokeOpacity="0.16" strokeWidth="2" />
        <path d="M14 27a9 9 0 0 1 9-9h34a9 9 0 0 1 9 9v5H14Z" className="fill-sky-500" />
        <rect x="27" y="12" width="5" height="11" rx="2.5" className="fill-background" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" />
        <rect x="48" y="12" width="5" height="11" rx="2.5" className="fill-background" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" />
        {days.map((d, i) => (
          <motion.rect
            key={i}
            x={d.x}
            y={d.y}
            width="6"
            height="4"
            rx="2"
            className="fill-foreground/[0.1]"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25, delay: 0.2 + i * 0.03 }}
          />
        ))}
        {sparkles.map((s) => (
          <motion.path
            key={s.x}
            d={`M${s.x} ${s.y - 4}v8M${s.x - 4} ${s.y}h8`}
            stroke="currentColor"
            strokeOpacity="0.3"
            strokeWidth="1.6"
            strokeLinecap="round"
            initial={reduce ? false : { opacity: 0, scale: 0.3 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ ...spring, delay: reduce ? 0 : s.delay }}
          />
        ))}
      </motion.svg>
    </div>
  );
}
