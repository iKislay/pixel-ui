"use client";

import type { ComponentProps } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type MailSentProps = ComponentProps<"div">;

const spring = { type: "spring", stiffness: 420, damping: 26 } as const;

export function MailSent({ className, ...props }: MailSentProps) {
  const reduce = useReducedMotion();

  return (
    <div data-slot="mail-sent" role="img" aria-label="Email sent" className={cn("relative size-20", className)} {...props}>
      <motion.svg
        viewBox="0 0 80 80"
        fill="none"
        aria-hidden
        initial={reduce ? false : { opacity: 0, y: 10, scale: 0.92 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={spring}
        className="absolute inset-0 size-full text-foreground"
      >
        <rect x="8" y="18" width="64" height="46" rx="10" className="fill-foreground/[0.04]" stroke="currentColor" strokeOpacity="0.16" strokeWidth="2" />
        <motion.path
          d="M10 24 37 44a5 5 0 0 0 6 0l27-20"
          stroke="currentColor"
          strokeOpacity="0.4"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.5, delay: 0.15, ease: [0.2, 0.8, 0.2, 1] }}
        />
      </motion.svg>
      <motion.span
        initial={reduce ? false : { opacity: 0, scale: 0.3 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ ...spring, delay: reduce ? 0 : 0.45 }}
        className="absolute right-1 bottom-2 grid size-7 place-items-center rounded-full bg-emerald-500 text-white ring-4 ring-background"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-3.5">
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      </motion.span>
    </div>
  );
}
