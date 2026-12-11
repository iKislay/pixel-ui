"use client";

import type { ComponentProps } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type ShimmerTextProps = ComponentProps<"span"> & {
  color?: string;
  duration?: number;
};

export function ShimmerText({ color = "currentColor", duration = 1.4, className, children, ...props }: ShimmerTextProps) {
  const reduce = useReducedMotion() ?? false;
  const dim = "color-mix(in oklab, currentColor 45%, transparent)";

  return (
    <span data-slot="shimmer-text" className={cn("inline-block", className)} {...props}>
      <motion.span
        className="inline-block bg-clip-text [-webkit-text-fill-color:transparent]"
        // text fill is cleared instead of color so currentColor still reaches the gradient
        style={{
          backgroundImage: `linear-gradient(90deg, ${dim} 35%, ${color} 50%, ${dim} 65%)`,
          backgroundSize: "250% 100%",
          backgroundPosition: "100% 0",
        }}
        animate={reduce ? undefined : { backgroundPosition: ["100% 0", "0% 0"] }}
        transition={{ duration, ease: "easeInOut", repeat: Infinity, repeatDelay: 0.3 }}
      >
        {children}
      </motion.span>
    </span>
  );
}
