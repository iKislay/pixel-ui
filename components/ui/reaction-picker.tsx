"use client";

import { useEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { SmilePlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Emoji } from "@/components/ui/pixel/emoji";

export type ReactionPickerFeedback = "open" | "select";

export type ReactionPickerProps = Omit<ComponentProps<"button">, "onSelect" | "children"> & {
  reactions?: string[];
  selected?: string;
  columns?: number;
  onSelect?: (emoji: string, from: DOMRect) => void;
  onFeedback?: (event: ReactionPickerFeedback) => void;
  children?: ReactNode;
};

export const REACTIONS = ["❤️", "😂", "😮", "😢", "🔥", "👍"];

const CELL = 36;
const GAP = 2;
const PAD = 6;
const OFFSET = 8;
const REACH = 70;

type ItemProps = {
  emoji: string;
  index: number;
  cols: number;
  selected: boolean;
  focusable: boolean;
  reduce: boolean;
  pointer: { x: MotionValue<number>; y: MotionValue<number> };
  onPick: (emoji: string, from: DOMRect) => void;
};

function Item({ emoji, index, cols, selected, focusable, reduce, pointer, onPick }: ItemProps) {
  const cx = PAD + (index % cols) * (CELL + GAP) + CELL / 2;
  const cy = PAD + Math.floor(index / cols) * (CELL + GAP) + CELL / 2;
  const near = useTransform(() => Math.max(0, 1 - Math.hypot(pointer.x.get() - cx, pointer.y.get() - cy) / REACH));
  const scale = useSpring(useTransform(near, [0, 1], [1, reduce ? 1 : 1.5]), { stiffness: 500, damping: 28 });
  const y = useSpring(useTransform(near, [0, 1], [0, reduce ? 0 : -9]), { stiffness: 500, damping: 28 });

  return (
    <motion.button
      type="button"
      aria-label={emoji}
      aria-pressed={selected}
      tabIndex={focusable ? 0 : -1}
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 520, damping: 26, delay: reduce ? 0 : (Math.floor(index / cols) + (index % cols)) * 0.025 }}
      whileTap={reduce ? undefined : { scale: 0.85 }}
      onFocus={() => {
        pointer.x.set(cx);
        pointer.y.set(cy);
      }}
      onClick={(event) => onPick(emoji, event.currentTarget.getBoundingClientRect())}
      className="relative grid size-9 cursor-pointer place-items-center rounded-full outline-hidden focus-visible:ring-2 focus-visible:ring-brand/60"
    >
      <motion.span style={{ scale, y }} className="block origin-bottom will-change-transform">
        <Emoji emoji={emoji} className="block size-6" />
      </motion.span>
      {selected && (
        <span className="absolute bottom-0 size-1 rounded-full bg-foreground/50" />
      )}
    </motion.button>
  );
}

export function ReactionPicker({
  reactions: emojis = REACTIONS,
  selected,
  columns = 6,
  onSelect,
  onFeedback,
  className,
  children,
  "aria-label": label = "Add reaction",
  ...props
}: ReactionPickerProps) {
  const reduce = useReducedMotion() ?? false;
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState<{ left: number; top: number; below: boolean; origin: number } | null>(null);
  const pointer = { x: useMotionValue(-REACH), y: useMotionValue(-REACH) };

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
    const left = Math.min(Math.max(box.left + box.width / 2 - width / 2, 8), window.innerWidth - width - 8);
    onFeedback?.("open");
    pointer.x.set(-REACH);
    pointer.y.set(-REACH);
    setSpot({
      left,
      top: below ? box.bottom + OFFSET : box.top - height - OFFSET,
      below,
      origin: box.left + box.width / 2 - left,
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
        data-slot="reaction-picker"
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
                onPointerMove={(event) => {
                  const box = event.currentTarget.getBoundingClientRect();
                  pointer.x.set(event.clientX - box.left);
                  pointer.y.set(event.clientY - box.top);
                }}
                onPointerLeave={() => {
                  pointer.x.set(-REACH);
                  pointer.y.set(-REACH);
                }}
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4, y: spot.below ? -10 : 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, y: spot.below ? -6 : 6, transition: { duration: 0.14, ease: [0.4, 0, 1, 1] } }}
                transition={reduce ? { duration: 0.15 } : { type: "spring", stiffness: 520, damping: 34 }}
                style={{
                  left: spot.left,
                  top: spot.top,
                  padding: PAD,
                  gap: GAP,
                  gridTemplateColumns: `repeat(${cols}, ${CELL}px)`,
                  transformOrigin: `${spot.origin}px ${spot.below ? "0%" : "100%"}`,
                }}
                className={cn(
                  "fixed z-[100] grid rounded-full bg-popover text-popover-foreground shadow-[0_1px_0_rgba(255,255,255,0.6)_inset,0_12px_28px_-10px_rgba(0,0,0,0.3),0_2px_6px_-2px_rgba(0,0,0,0.08),0_0_0_1px_rgba(0,0,0,0.05)] dark:shadow-[0_1px_0_rgba(255,255,255,0.07)_inset,0_12px_28px_-10px_rgba(0,0,0,0.75),0_0_0_1px_rgba(255,255,255,0.08)]",
                  rows > 1 && "rounded-[22px] [corner-shape:squircle]",
                )}
              >
                {emojis.map((emoji, i) => (
                  <Item
                    key={emoji}
                    emoji={emoji}
                    index={i}
                    cols={cols}
                    selected={emoji === selected}
                    focusable={i === start}
                    reduce={reduce}
                    pointer={pointer}
                    onPick={(picked, from) => {
                      onFeedback?.("select");
                      close(true);
                      onSelect?.(picked, from);
                    }}
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
