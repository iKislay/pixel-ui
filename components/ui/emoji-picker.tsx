"use client";

import { useEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SmilePlus } from "lucide-react";
import { cn } from "@/lib/utils";

export type EmojiPickerFeedback = "open" | "select";

export type EmojiPickerProps = Omit<ComponentProps<"button">, "onSelect" | "children"> & {
  emojis?: string[];
  selected?: string;
  columns?: number;
  onSelect?: (emoji: string, from: DOMRect) => void;
  onFeedback?: (event: EmojiPickerFeedback) => void;
  children?: ReactNode;
};

export const EMOJIS = ["❤️", "😂", "😮", "😢", "🔥", "👍"];

const CELL = 36;
const GAP = 2;
const PAD = 6;
const OFFSET = 8;

export function EmojiPicker({
  emojis = EMOJIS,
  selected,
  columns = 6,
  onSelect,
  onFeedback,
  className,
  children,
  "aria-label": label = "Add reaction",
  ...props
}: EmojiPickerProps) {
  const reduce = useReducedMotion() ?? false;
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState<{ left: number; top: number; below: boolean } | null>(null);

  const cols = Math.min(columns, emojis.length);
  const width = cols * CELL + (cols - 1) * GAP + PAD * 2;
  const rows = Math.ceil(emojis.length / cols);
  const height = rows * CELL + (rows - 1) * GAP + PAD * 2;

  const close = (refocus = false) => {
    setSpot(null);
    if (refocus) trigger.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (!spot) return;
    panel.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true });
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !trigger.current?.contains(target)) setSpot(null);
    };
    // the panel is pinned to the screen, so a scroll would leave it floating away from its button
    const onMove = (event: Event) => {
      if (!(event.target instanceof Node) || !panel.current?.contains(event.target)) setSpot(null);
    };
    document.addEventListener("pointerdown", onPointer);
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
  }, [spot]);

  const toggle = () => {
    if (spot) return close();
    const box = trigger.current!.getBoundingClientRect();
    const below = box.top < height + OFFSET * 2;
    onFeedback?.("open");
    setSpot({
      left: Math.min(Math.max(box.left + box.width / 2 - width / 2, 8), window.innerWidth - width - 8),
      top: below ? box.bottom + OFFSET : box.top - height - OFFSET,
      below,
    });
  };

  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>("button")];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const move = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[event.key];
    if (move) {
      event.preventDefault();
      items[Math.min(Math.max(at + move, 0), items.length - 1)]?.focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      close(true);
    } else if (event.key === "Tab") {
      close();
    }
  };

  const start = Math.max(emojis.indexOf(selected ?? ""), 0);

  return (
    <>
      <button
        ref={trigger}
        data-slot="emoji-picker"
        data-open={spot ? "" : undefined}
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={!!spot}
        onClick={toggle}
        className={cn(
          "grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-foreground/40 outline-hidden transition-[opacity,scale,color,background-color] duration-200 ease-[cubic-bezier(0.22,1.3,0.36,1)] hover:bg-foreground/[0.06] hover:text-foreground/70 focus-visible:ring-2 focus-visible:ring-brand/60 data-open:bg-foreground/[0.06] data-open:text-foreground/70 motion-reduce:transition-none [&_svg]:size-4",
          className,
        )}
        {...props}
      >
        {children ?? <SmilePlus />}
      </button>
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {spot && (
              <motion.div
                ref={panel}
                role="dialog"
                aria-label={label}
                onKeyDown={keys}
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, y: spot.below ? -6 : 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.7, transition: { duration: 0.12 } }}
                transition={reduce ? { duration: 0.15 } : { type: "spring", stiffness: 560, damping: 32 }}
                style={{ left: spot.left, top: spot.top, padding: PAD, gap: GAP, gridTemplateColumns: `repeat(${cols}, ${CELL}px)` }}
                className={cn(
                  "fixed z-[100] grid rounded-full bg-popover text-popover-foreground shadow-[0_14px_32px_-12px_rgba(0,0,0,0.35),0_0_0_1px_rgba(0,0,0,0.06)] dark:shadow-[0_14px_32px_-12px_rgba(0,0,0,0.7),0_0_0_1px_rgba(255,255,255,0.08)]",
                  rows > 1 && "rounded-[22px] [corner-shape:squircle]",
                  spot.below ? "origin-top" : "origin-bottom",
                )}
              >
                {emojis.map((emoji, i) => (
                  <motion.button
                    key={emoji}
                    type="button"
                    aria-label={emoji}
                    aria-pressed={emoji === selected}
                    tabIndex={i === start ? 0 : -1}
                    initial={reduce ? false : { opacity: 0, scale: 0.3, y: 6 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ type: "spring", stiffness: 600, damping: 22, delay: reduce ? 0 : (Math.floor(i / cols) + (i % cols)) * 0.03 }}
                    whileHover={reduce ? undefined : { scale: 1.3, y: -3 }}
                    whileTap={reduce ? undefined : { scale: 0.8 }}
                    onClick={(event) => {
                      const from = event.currentTarget.getBoundingClientRect();
                      onFeedback?.("select");
                      close(true);
                      onSelect?.(emoji, from);
                    }}
                    className={cn(
                      "grid size-9 cursor-pointer place-items-center rounded-full text-[22px] leading-none outline-hidden transition-colors hover:bg-foreground/[0.06] focus-visible:bg-foreground/[0.08] focus-visible:ring-2 focus-visible:ring-brand/60",
                      emoji === selected && "bg-brand/15",
                    )}
                  >
                    {emoji}
                  </motion.button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
