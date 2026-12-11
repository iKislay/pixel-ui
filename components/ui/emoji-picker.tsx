"use client";

import {
  useEffect,
  useRef,
  type ComponentProps,
  type KeyboardEvent,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type EmojiPickerFeedback = "select";

export type EmojiPickerProps = Omit<
  ComponentProps<"div">,
  "onSelect" | "onAnimationStart" | "onDrag" | "onDragStart" | "onDragEnd"
> & {
  emojis?: string[];
  selected?: string;
  columns?: number;
  onSelect?: (emoji: string, from: DOMRect) => void;
  onClose?: () => void;
  onFeedback?: (event: EmojiPickerFeedback) => void;
};

export const EMOJIS = [
  "❤️",
  "😂",
  "😮",
  "😢",
  "🔥",
  "👍",
  "👏",
  "🎉",
  "😍",
  "🥹",
  "😅",
  "🤯",
  "😎",
  "🤔",
  "🙏",
  "💯",
  "✨",
  "🚀",
  "👀",
  "🫶",
  "😴",
  "🤝",
  "🍕",
  "☕️",
];

export function EmojiPicker({
  emojis = EMOJIS,
  selected,
  columns = 8,
  onSelect,
  onClose,
  onFeedback,
  className,
  ...props
}: EmojiPickerProps) {
  const reduce = useReducedMotion() ?? false;
  const grid = useRef<HTMLDivElement>(null);

  useEffect(() => {
    grid.current
      ?.querySelector<HTMLElement>('[tabindex="0"]')
      ?.focus({ preventScroll: true });
  }, []);

  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = [
      ...event.currentTarget.querySelectorAll<HTMLElement>("button"),
    ];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const move = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowDown: columns,
      ArrowUp: -columns,
    }[event.key];
    if (move) {
      event.preventDefault();
      items[Math.min(Math.max(at + move, 0), items.length - 1)]?.focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      onClose?.();
    }
  };

  const start = Math.max(emojis.indexOf(selected ?? ""), 0);

  return (
    <motion.div
      data-slot="emoji-picker"
      role="dialog"
      aria-label="Pick a reaction"
      initial={
        reduce
          ? { opacity: 0 }
          : { opacity: 0, scale: 0.6, filter: "blur(8px)" }
      }
      animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
      exit={
        reduce
          ? { opacity: 0 }
          : {
              opacity: 0,
              scale: 0.7,
              filter: "blur(6px)",
              transition: { duration: 0.14 },
            }
      }
      transition={
        reduce
          ? { duration: 0.15 }
          : { type: "spring", stiffness: 520, damping: 32 }
      }
      className={cn(
        "rounded-[22px] bg-popover p-1.5 text-popover-foreground shadow-[0_18px_40px_-12px_rgba(0,0,0,0.35),0_0_0_1px_rgba(0,0,0,0.06)] [corner-shape:squircle] dark:shadow-[0_18px_40px_-12px_rgba(0,0,0,0.7),0_0_0_1px_rgba(255,255,255,0.08)]",
        className,
      )}
      {...props}
    >
      <div
        ref={grid}
        role="grid"
        onKeyDown={keys}
        className="grid gap-0.5"
        style={{ gridTemplateColumns: `repeat(${columns}, 2.25rem)` }}
      >
        {emojis.map((emoji, i) => (
          <motion.button
            key={emoji}
            type="button"
            role="gridcell"
            aria-label={emoji}
            aria-selected={emoji === selected}
            tabIndex={i === start ? 0 : -1}
            initial={reduce ? false : { opacity: 0, scale: 0.3, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{
              type: "spring",
              stiffness: 600,
              damping: 24,
              delay: reduce
                ? 0
                : (Math.floor(i / columns) + (i % columns)) * 0.018,
            }}
            whileHover={reduce ? undefined : { scale: 1.35, y: -3 }}
            whileTap={reduce ? undefined : { scale: 0.8 }}
            onClick={(event) => {
              onFeedback?.("select");
              onSelect?.(emoji, event.currentTarget.getBoundingClientRect());
            }}
            className={cn(
              "grid size-9 cursor-pointer place-items-center rounded-[12px] text-[22px] leading-none outline-hidden transition-colors [corner-shape:squircle] hover:bg-foreground/[0.06] focus-visible:bg-foreground/[0.08] focus-visible:ring-2 focus-visible:ring-brand/60",
              emoji === selected && "bg-brand/15",
            )}
          >
            {emoji}
          </motion.button>
        ))}
      </div>
    </motion.div>
  );
}
