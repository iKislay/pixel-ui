"use client";

import type { ComponentProps } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type TypingIndicatorProps = ComponentProps<"span"> & {
  label?: string;
};

export function TypingIndicator({ label = "Typing", className, ...props }: TypingIndicatorProps) {
  const reduce = useReducedMotion() ?? false;

  return (
    <span
      data-slot="typing-indicator"
      role="status"
      aria-label={label}
      className={cn("inline-flex h-[1.25em] items-center gap-[0.22em] align-middle", className)}
      {...props}
    >
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="size-[0.36em] rounded-full bg-current opacity-50"
          animate={reduce ? undefined : { y: ["0em", "-0.28em", "0em"], opacity: [0.35, 0.9, 0.35] }}
          transition={{ duration: 0.9, delay: i * 0.14, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
    </span>
  );
}
