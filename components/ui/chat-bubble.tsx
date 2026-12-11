"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  animate,
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";
import { Check, CheckCheck } from "lucide-react";
import { EmojiPicker } from "@/components/ui/emoji-picker";
import { TypingIndicator } from "@/components/ui/typing-indicator";
import { cn } from "@/lib/utils";

export type ChatBubbleStatus = "sending" | "sent" | "read";
export type ChatBubbleGroup = "single" | "first" | "middle" | "last";

export type ChatBubbleProps = Omit<
  ComponentProps<"div">,
  "children" | "onAnimationStart" | "onDrag" | "onDragStart" | "onDragEnd"
> & {
  from?: "me" | "them";
  group?: ChatBubbleGroup;
  typing?: boolean;
  time?: string;
  status?: ChatBubbleStatus;
  reaction?: string;
  onReact?: (emoji: string) => void;
  enterFrom?: DOMRect;
  children?: ReactNode;
};

const SPRING = {
  type: "spring",
  stiffness: 520,
  damping: 34,
  mass: 0.8,
} as const;

// the corner nearest the next bubble from the same sender tightens, so a run reads as one voice
const CORNERS: Record<"me" | "them", Record<ChatBubbleGroup, string>> = {
  me: {
    single: "rounded-[20px] rounded-br-[6px]",
    first: "rounded-[20px] rounded-br-[6px]",
    middle: "rounded-[20px] rounded-r-[6px]",
    last: "rounded-[20px] rounded-tr-[6px]",
  },
  them: {
    single: "rounded-[20px] rounded-bl-[6px]",
    first: "rounded-[20px] rounded-bl-[6px]",
    middle: "rounded-[20px] rounded-l-[6px]",
    last: "rounded-[20px] rounded-tl-[6px]",
  },
};

export function ChatBubble({
  from = "them",
  group = "single",
  typing = false,
  time,
  status,
  reaction,
  onReact,
  enterFrom,
  className,
  children,
  ...props
}: ChatBubbleProps) {
  const reduce = useReducedMotion() ?? false;
  const mine = from === "me";
  const tail = group === "single" || group === "last";
  const root = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const [entry] = useState(reduce ? undefined : enterFrom);

  useLayoutEffect(() => {
    if (!entry || !root.current || !bubble.current) return;
    const box = bubble.current.getBoundingClientRect();
    // line the bubble's text up with the words where they sat in the composer, then let it fly home
    animate(
      root.current,
      { x: [entry.left - 14 - box.left, 0], y: [entry.top - 2 - box.top, 0] },
      { type: "spring", stiffness: 300, damping: 30, mass: 0.9 },
    );
  }, [entry]);
  const flyer = useRef<HTMLSpanElement>(null);
  const [flight, setFlight] = useState<{
    emoji: string;
    from: [number, number];
    to: [number, number];
  } | null>(null);

  useEffect(() => {
    if (!flight || !flyer.current) return;
    const [fx, fy] = flight.from;
    const [tx, ty] = flight.to;
    const run = animate(
      flyer.current,
      {
        x: [fx, (fx + tx) / 2, tx],
        y: [fy, Math.min(fy, ty) - 70, ty],
        scale: [1, 1.9, 0.6],
        rotate: [0, mine ? -25 : 25, 0],
      },
      { duration: 0.62, ease: [0.45, 0, 0.2, 1], times: [0, 0.45, 1] },
    );
    let live = true;
    run.then(() => {
      if (!live) return;
      onReact?.(flight.emoji);
      setFlight(null);
    });
    return () => {
      live = false;
      run.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flight]);

  const pick = (emoji: string, rect: DOMRect) => {
    const box = bubble.current?.getBoundingClientRect();
    if (reduce || !box || emoji === reaction) return onReact?.(emoji);
    // lands where the reaction badge sits: hanging off the bubble's bottom outer corner
    setFlight({
      emoji,
      from: [rect.left + rect.width / 2, rect.top + rect.height / 2],
      to: [mine ? box.left + 4 : box.right - 4, box.bottom],
    });
  };

  return (
    <motion.div
      ref={root}
      data-slot="chat-bubble"
      layout={reduce ? false : "position"}
      initial={
        entry
          ? false
          : reduce
          ? { opacity: 0 }
          : { opacity: 0, y: 24, scale: 0.6, filter: "blur(6px)" }
      }
      // the flight owns y, so the enter animation must not pin it back to 0
      animate={entry ? undefined : { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
      exit={
        reduce
          ? { opacity: 0 }
          : {
              opacity: 0,
              scale: 0.6,
              filter: "blur(6px)",
              transition: { duration: 0.18 },
            }
      }
      transition={reduce ? { duration: 0.15 } : SPRING}
      style={{ originX: mine ? 1 : 0, originY: 1 }}
      className={cn(
        "flex w-full flex-col",
        mine ? "items-end" : "items-start",
        tail && "mb-1.5",
        reaction && !tail && "mb-3",
        className,
      )}
      {...props}
    >
      <div
        className={cn(
          "group/bubble flex max-w-[78%] items-center gap-1.5",
          mine && "flex-row-reverse",
        )}
      >
        <motion.div
          ref={bubble}
          layout={!reduce}
          transition={SPRING}
          className={cn(
            "relative min-w-0 px-3.5 py-2 text-[14px] leading-[1.4] break-words whitespace-pre-wrap [corner-shape:squircle]",
            CORNERS[from][group],
            mine
              ? "bg-brand text-brand-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_6px_16px_-8px_rgb(var(--brand-rgb)/0.7)]"
              : "bg-foreground/[0.06] text-foreground ring-1 ring-inset ring-foreground/[0.04]",
          )}
        >
          {/* typing dots and the message share one bubble, so the reply grows out of the dots */}
          <AnimatePresence mode="popLayout" initial={false}>
            {typing ? (
              <motion.span
                key="dots"
                className="block"
                exit={{ opacity: 0, scale: 0.5, filter: "blur(4px)" }}
                transition={{ duration: 0.15 }}
              >
                <TypingIndicator className="flex h-5 px-0.5 text-base" />
              </motion.span>
            ) : (
              <motion.span
                key="text"
                layout="position"
                className="block"
                initial={{ opacity: 0, filter: "blur(4px)" }}
                animate={{ opacity: 1, filter: "blur(0px)" }}
                transition={{ duration: 0.25, delay: 0.05 }}
              >
                {children}
              </motion.span>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {reaction && (
              <motion.button
                key={reaction}
                type="button"
                disabled={!onReact}
                onClick={() => onReact?.(reaction)}
                aria-label={
                  onReact
                    ? `Remove reaction ${reaction}`
                    : `Reaction ${reaction}`
                }
                initial={
                  reduce
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0, rotate: -30 }
                }
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                // removing puffs the badge up before it pops away
                exit={
                  reduce
                    ? { opacity: 0 }
                    : {
                        scale: [1, 1.5, 0],
                        opacity: [1, 1, 0],
                        rotate: [0, mine ? -12 : 12, 0],
                        transition: {
                          duration: 0.32,
                          times: [0, 0.4, 1],
                          ease: "easeOut",
                        },
                      }
                }
                whileHover={onReact && !reduce ? { scale: 1.15 } : undefined}
                whileTap={onReact && !reduce ? { scale: 0.85 } : undefined}
                transition={{ type: "spring", stiffness: 600, damping: 18 }}
                className={cn(
                  "absolute -bottom-3 flex cursor-pointer outline-hidden focus-visible:ring-2 focus-visible:ring-brand/60 disabled:cursor-default h-6 min-w-6 items-center justify-center rounded-full bg-background px-1 text-[13px] leading-none shadow-[0_2px_8px_-2px_rgba(0,0,0,0.25),0_0_0_1px_rgba(0,0,0,0.05)] dark:shadow-[0_2px_8px_-2px_rgba(0,0,0,0.6),0_0_0_1px_rgba(255,255,255,0.08)]",
                  mine ? "-left-2" : "-right-2",
                )}
              >
                {reaction}
              </motion.button>
            )}
          </AnimatePresence>
        </motion.div>
        {onReact && !typing && (
          <EmojiPicker
            selected={reaction}
            onSelect={pick}
            className="scale-75 opacity-0 group-hover/bubble:scale-100 group-hover/bubble:opacity-100 focus-visible:scale-100 focus-visible:opacity-100 data-open:scale-100 data-open:opacity-100"
          />
        )}
      </div>
      {flight &&
        createPortal(
          <span
            ref={flyer}
            aria-hidden
            className="pointer-events-none fixed top-0 left-0 z-[101] text-[22px] leading-none"
            style={{
              marginLeft: "-0.5em",
              marginTop: "-0.5em",
              transform: `translate(${flight.from[0]}px, ${flight.from[1]}px)`,
            }}
          >
            {flight.emoji}
          </span>,
          document.body,
        )}
      {tail && !typing && (time || status) && (
        <motion.span
          layout="position"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className={cn(
            "relative mt-1 flex items-center gap-1 px-1 text-[11px] text-foreground/40 tabular-nums",
            reaction && "mt-3.5",
          )}
        >
          {time}
          {mine && status && (
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={status}
                aria-label={
                  status === "sending"
                    ? "Sending"
                    : status === "sent"
                      ? "Sent"
                      : "Read"
                }
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4 }}
                transition={{ type: "spring", stiffness: 600, damping: 26 }}
                className={cn("inline-flex", status === "read" && "text-brand")}
              >
                {status === "sending" ? (
                  <span className="size-3 rounded-full border-[1.5px] border-current border-t-transparent motion-safe:animate-spin" />
                ) : status === "sent" ? (
                  <Check className="size-3.5" />
                ) : (
                  <CheckCheck className="size-3.5" />
                )}
              </motion.span>
            </AnimatePresence>
          )}
        </motion.span>
      )}
    </motion.div>
  );
}
