"use client";

import type { ComponentProps, ReactNode } from "react";
import { BadgeCheck, Pin } from "lucide-react";
import { Avatar, type AvatarProps } from "@/components/ui/pixel/avatar";
import { cn } from "@/lib/utils";

export type ListItemFeedback = "press";

export type ListItemProps = Omit<ComponentProps<"button">, "title"> & {
  name: string;
  src?: string;
  shape?: AvatarProps["shape"];
  title?: ReactNode;
  subtitle?: ReactNode;
  preview?: ReactNode;
  hint?: ReactNode;
  meta?: ReactNode;
  chips?: string[];
  trailing?: ReactNode;
  verified?: boolean;
  pinned?: boolean;
  selected?: boolean;
  onFeedback?: (event: ListItemFeedback) => void;
};

const CHIP_TONES: [RegExp, string][] = [
  [/\.pdf$/i, "text-red-500 ring-red-500/25 bg-red-500/[0.07]"],
  [/\.(jpe?g|png|gif|webp)$/i, "text-emerald-600 ring-emerald-500/25 bg-emerald-500/[0.07] dark:text-emerald-400"],
];

export function ListItem({
  name,
  src,
  shape,
  title,
  subtitle,
  preview,
  hint,
  meta,
  chips,
  trailing,
  verified = false,
  pinned = false,
  selected = false,
  className,
  onClick,
  onFeedback,
  ...props
}: ListItemProps) {
  return (
    <button
      data-slot="list-item"
      type="button"
      aria-current={selected || undefined}
      onClick={(event) => {
        onFeedback?.("press");
        onClick?.(event);
      }}
      className={cn(
        "flex w-full cursor-pointer items-start gap-3 px-3 py-3 text-left outline-hidden transition-colors duration-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand motion-reduce:transition-none",
        selected ? "bg-foreground/[0.06]" : "hover:bg-foreground/[0.03]",
        className,
      )}
      {...props}
    >
      <Avatar name={name} src={src} shape={shape} size="sm" />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-[13px] leading-5">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate font-semibold">{title ?? name}</span>
          {verified && <BadgeCheck aria-label="Verified" className="size-3.5 shrink-0 fill-brand text-background" />}
          {hint && <span className="truncate text-xs text-foreground/40">{hint}</span>}
        </span>
        {subtitle && <span className="truncate font-medium text-foreground/80">{subtitle}</span>}
        {preview && <span className="truncate text-foreground/45">{preview}</span>}
        {!!chips?.length && (
          <span className="mt-1 flex flex-wrap gap-1.5">
            {chips.map((chip, i) => (
              <span
                key={`${chip}-${i}`}
                className={cn(
                  "rounded-md px-1.5 text-[11px] font-medium ring-1 ring-inset",
                  CHIP_TONES.find(([test]) => test.test(chip))?.[1] ?? "text-foreground/50 ring-foreground/10",
                )}
              >
                {chip}
              </span>
            ))}
          </span>
        )}
      </span>
      {(meta || pinned || trailing) && (
        <span className="flex shrink-0 flex-col items-end gap-1 text-xs text-foreground/45 tabular-nums [&_svg]:size-4">
          {pinned && <Pin aria-label="Pinned" className="fill-brand text-brand" />}
          {meta}
          {trailing}
        </span>
      )}
    </button>
  );
}
