"use client";

import type { ComponentProps } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type EmptyMailboxProps = ComponentProps<"div">;

const spring = { type: "spring", stiffness: 420, damping: 26 } as const;

export function EmptyMailbox({ className, ...props }: EmptyMailboxProps) {
  const reduce = useReducedMotion();

  return (
    <div data-slot="empty-mailbox" role="img" aria-label="No mail" className={cn("relative size-20", className)} {...props}>
      <motion.svg
        viewBox="0 0 80 80"
        fill="none"
        aria-hidden
        initial={reduce ? false : { opacity: 0, y: 10, scale: 0.92 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={spring}
        className="absolute inset-0 size-full text-foreground"
      >
        <rect x="44" y="50" width="6" height="24" rx="1.5" className="fill-foreground/[0.08]" />
        <path d="M22 50V38a12 12 0 0 1 12-12h28a8 8 0 0 1 8 8v16Z" className="fill-foreground/[0.04]" stroke="currentColor" strokeOpacity="0.16" strokeWidth="2" strokeLinejoin="round" />
        <path d="M26 50V39a7 7 0 0 1 14 0v11Z" className="fill-foreground/[0.14]" />
        <path d="M56 41h12" className="stroke-orange-500" strokeWidth="2" strokeLinecap="round" />
        <rect x="66" y="35" width="6" height="7" rx="1.5" className="fill-orange-500" />
        <motion.path
          d="M26 50V39a7 7 0 0 1 14 0v11Z"
          className="fill-background"
          stroke="currentColor"
          strokeOpacity="0.4"
          strokeWidth="2"
          strokeLinejoin="round"
          style={{ originX: 0, originY: 1 }}
          initial={reduce ? false : { rotate: 0 }}
          animate={{ rotate: -100 }}
          transition={{ type: "spring", stiffness: 260, damping: 14, delay: reduce ? 0 : 0.35 }}
        />
      </motion.svg>
    </div>
  );
}
