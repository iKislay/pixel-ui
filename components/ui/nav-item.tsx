"use client";

import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type NavItemFeedback = "press";

export type NavItemProps = ComponentProps<"button"> & {
  icon?: ReactNode;
  trailing?: ReactNode;
  active?: boolean;
  tone?: "default" | "brand";
  onFeedback?: (event: NavItemFeedback) => void;
};

export function NavItem({ icon, trailing, active = false, tone = "default", className, children, onClick, onFeedback, ...props }: NavItemProps) {
  return (
    <button
      data-slot="nav-item"
      type="button"
      aria-current={active ? "page" : undefined}
      onClick={(event) => {
        onFeedback?.("press");
        onClick?.(event);
      }}
      className={cn(
        "flex h-9 w-full cursor-pointer select-none items-center gap-2.5 rounded-[12px] px-3 text-left text-[13px] font-medium outline-hidden transition-[background-color,color,scale] duration-200 [corner-shape:squircle] focus-visible:outline-2 focus-visible:outline-brand active:scale-[0.98] motion-reduce:transition-none [&_svg]:size-4 [&_svg]:shrink-0",
        tone === "brand"
          ? "bg-brand/10 text-brand hover:bg-brand/15"
          : active
            ? "bg-foreground/[0.07] text-foreground"
            : "text-foreground/60 hover:bg-foreground/[0.05] hover:text-foreground",
        className,
      )}
      {...props}
    >
      {icon}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {trailing && <span className="shrink-0 text-xs tabular-nums opacity-80">{trailing}</span>}
    </button>
  );
}
