"use client";

import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type IconTileFeedback = "press";

const TONES = {
  plain: "text-foreground/60 hover:bg-foreground/[0.06] hover:text-foreground",
  neutral: "bg-foreground/[0.05] text-foreground/60 hover:bg-foreground/[0.09]",
  dark: "bg-foreground text-background",
  brand: "bg-brand text-brand-foreground",
  violet: "bg-violet-500 text-white",
  sky: "bg-sky-500 text-white",
  amber: "bg-amber-400 text-white",
  emerald: "bg-emerald-500 text-white",
};

const SIZES = {
  sm: "size-8 rounded-[10px] [&_svg]:size-4",
  md: "size-10 rounded-[13px] [&_svg]:size-5",
};

export type IconTileProps = ComponentProps<"button"> & {
  label: string;
  tone?: keyof typeof TONES;
  size?: keyof typeof SIZES;
  onFeedback?: (event: IconTileFeedback) => void;
};

export function IconTile({ label, tone = "neutral", size = "sm", className, onClick, onFeedback, ...props }: IconTileProps) {
  return (
    <button
      data-slot="icon-tile"
      type="button"
      aria-label={label}
      title={label}
      onClick={(event) => {
        onFeedback?.("press");
        onClick?.(event);
      }}
      className={cn(
        "inline-grid shrink-0 cursor-pointer place-items-center outline-hidden transition-[background-color,color,scale] duration-200 [corner-shape:squircle] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand active:scale-90 motion-reduce:transition-none",
        SIZES[size],
        TONES[tone],
        className,
      )}
      {...props}
    />
  );
}
