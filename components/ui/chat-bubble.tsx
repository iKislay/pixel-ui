"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type PointerEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  animate,
  AnimatePresence,
  motion,
  useDragControls,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { Ban, Check, CheckCheck, CircleAlert, Ellipsis, Reply } from "lucide-react";
import { DropdownMenu, type DropdownMenuItem } from "@/components/ui/pixel/dropdown-menu";
import { ReactionPicker } from "@/components/ui/pixel/reaction-picker";
import { Emoji } from "@/components/ui/pixel/emoji";
import { TypingIndicator } from "@/components/ui/pixel/typing-indicator";
import { cn } from "@/lib/utils";

export type ChatBubbleStatus = "sending" | "sent" | "read" | "failed";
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
  celebrate?: boolean;
  menu?: DropdownMenuItem[];
  quote?: { name: string; text: string };
  onQuote?: () => void;
  onRetry?: () => void;
  onReply?: () => void;
  deleted?: boolean;
  edited?: boolean;
  children?: ReactNode;
};

// a message of one to three emojis and nothing else is shown big, without a bubble
const bigEmoji = (text: string) => {
  const parts = [...new Intl.Segmenter().segment(text)].map((s) => s.segment).filter((s) => s.trim());
  const emoji = (s: string) => /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(s) && !/[\p{L}\p{N}]/u.test(s);
  return parts.length > 0 && parts.length <= 3 && parts.every(emoji) ? parts : null;
};

// where each burst copy drifts to, relative to the badge: [x, y, delay]
const BURST = [
  [-18, -34, 0],
  [12, -44, 0.05],
  [-4, -58, 0.1],
  [22, -28, 0.12],
  [-24, -50, 0.16],
  [6, -70, 0.2],
] as const;

// where each confetti bit flies from the bubble's centre: [x, y, spin, colour]
const CONFETTI = [
  [-70, -34, 200, "bg-brand"],
  [64, -40, -160, "bg-amber-400"],
  [-34, -52, 120, "bg-pink-500"],
  [38, -56, -220, "bg-sky-400"],
  [-86, 6, 260, "bg-emerald-400"],
  [82, 10, -180, "bg-brand"],
  [-48, 30, 140, "bg-amber-400"],
  [52, 34, -120, "bg-pink-500"],
  [0, -64, 180, "bg-emerald-400"],
  [10, 40, -240, "bg-sky-400"],
] as const;

const SPRING = {
  type: "spring",
  stiffness: 520,
  damping: 34,
  mass: 0.8,
} as const;

// how far the bubble must travel before letting go pins it for reply
const SWIPE = 56;

// the corner nearest the next bubble from the same sender tightens, so a run reads as one voice
const CORNERS: Record<"me" | "them", Record<ChatBubbleGroup, string>> = {
  me: {
    single: "rounded-[var(--chat-radius,20px)] rounded-br-[calc(var(--chat-radius,20px)*0.3)]",
    first: "rounded-[var(--chat-radius,20px)] rounded-br-[calc(var(--chat-radius,20px)*0.3)]",
    middle: "rounded-[var(--chat-radius,20px)] rounded-r-[calc(var(--chat-radius,20px)*0.3)]",
    last: "rounded-[var(--chat-radius,20px)] rounded-tr-[calc(var(--chat-radius,20px)*0.3)]",
  },
  them: {
    single: "rounded-[var(--chat-radius,20px)] rounded-bl-[calc(var(--chat-radius,20px)*0.3)]",
    first: "rounded-[var(--chat-radius,20px)] rounded-bl-[calc(var(--chat-radius,20px)*0.3)]",
    middle: "rounded-[var(--chat-radius,20px)] rounded-l-[calc(var(--chat-radius,20px)*0.3)]",
    last: "rounded-[var(--chat-radius,20px)] rounded-tl-[calc(var(--chat-radius,20px)*0.3)]",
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
  celebrate = false,
  menu,
  quote,
  onQuote,
  onRetry,
  onReply,
  deleted = false,
  edited = false,
  className,
  style,
  children,
  ...props
}: ChatBubbleProps) {
  const reduce = useReducedMotion() ?? false;
  const mine = from === "me";
  const tail = group === "single" || group === "last";
  const root = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const [entry] = useState(reduce ? undefined : enterFrom);
  const big = typeof children === "string" && !typing && !deleted && !quote ? bigEmoji(children) : null;
  const [seen, setSeen] = useState(reaction);
  const [burst, setBurst] = useState<{ id: number; emoji: string } | null>(null);
  if (reaction !== seen) {
    setSeen(reaction);
    if (reaction && !reduce) setBurst({ id: (burst?.id ?? 0) + 1, emoji: reaction });
  }

  const [partied, setPartied] = useState(false);
  const [party, setParty] = useState(0);
  if (celebrate !== partied) {
    setPartied(celebrate);
    if (celebrate && !reduce) setParty(party + 1);
  }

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

  const swipe = onReply && !typing && !deleted;
  const drag = useDragControls();
  const x = useMotionValue(0);
  const pull = useTransform(x, (v) => Math.min(1, Math.max(0, (mine ? -v : v) / SWIPE)));
  const arrowScale = useTransform(pull, [0, 1], [0.4, 1]);
  const [armed, setArmed] = useState(false);
  useMotionValueEvent(pull, "change", (v) => {
    const on = v === 1;
    if (on === armed) return;
    setArmed(on);
    if (on) navigator.vibrate?.(8);
  });

  const down = useRef({ x: 0, y: 0 });
  const tap = useRef({ t: 0, x: 0, y: 0 });
  const press = (event: PointerEvent<HTMLDivElement>) => {
    down.current = { x: event.clientX, y: event.clientY };
    // mouse drags stay text selection; touch and pen swipe
    if (swipe && event.pointerType !== "mouse" && !(event.target as Element).closest("input, [role=slider]")) drag.start(event);
  };
  const release = (event: PointerEvent<HTMLDivElement>) => {
    const hit = event.target as Element;
    // portaled popups bubble here through react too
    if (!onReact || typing || deleted || !event.currentTarget.contains(hit) || hit.closest("a, button, input, textarea, [role=slider]")) return;
    const moved = Math.hypot(event.clientX - down.current.x, event.clientY - down.current.y) > 10;
    const last = tap.current;
    const twice = !moved && event.timeStamp - last.t < 300 && Math.hypot(event.clientX - last.x, event.clientY - last.y) < 24;
    tap.current = moved || twice ? { t: 0, x: 0, y: 0 } : { t: event.timeStamp, x: event.clientX, y: event.clientY };
    if (twice) pick("❤️", new DOMRect(event.clientX, event.clientY));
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
      style={{ ...style, originX: mine ? 1 : 0, originY: 1 }}
      className={cn(
        "flex w-full flex-col",
        mine ? "items-end" : "items-start",
        tail && "mb-1.5",
        reaction && !tail && "mb-3",
        className,
      )}
      {...props}
    >
      <AnimatePresence initial={false}>
        {edited && !deleted && (
          <motion.span
            key="edited"
            initial={{ opacity: 0, height: 0, y: 4 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 36 }}
            className="block overflow-hidden px-1 pb-0.5 text-[11px] text-foreground/40"
          >
            Edited
          </motion.span>
        )}
      </AnimatePresence>
      <div
        className={cn(
          "group/bubble relative flex max-w-[78%] items-center gap-1.5",
          mine && "flex-row-reverse",
        )}
      >
        {party > 0 && (
          <span
            key={party}
            aria-hidden
            className="pointer-events-none absolute inset-0 grid place-items-center"
          >
            {CONFETTI.map(([x, y, spin, colour], i) => (
              <motion.span
                key={i}
                className={cn("absolute h-1.5 w-1 rounded-[1px]", colour)}
                initial={{ x: 0, y: 0, rotate: 0, scale: 0.4, opacity: 0 }}
                animate={{ x, y: [0, y, y + 26], rotate: spin, scale: 1, opacity: [0, 1, 1, 0] }}
                transition={{ duration: 1.1, delay: i * 0.015, ease: [0.22, 1, 0.36, 1], opacity: { duration: 1.1, times: [0, 0.1, 0.6, 1] } }}
              />
            ))}
          </span>
        )}
        {swipe && (
          <motion.span
            aria-hidden
            style={{ opacity: pull, scale: arrowScale }}
            className={cn("pointer-events-none absolute inset-y-0 my-auto size-7", mine ? "right-1" : "left-1")}
          >
            <motion.span
              animate={{ scale: armed && !reduce ? 1.15 : 1 }}
              transition={{ type: "spring", stiffness: 700, damping: 14 }}
              className={cn(
                "grid size-full place-items-center rounded-full transition-colors duration-150 motion-reduce:transition-none [&_svg]:size-4",
                armed ? "bg-brand text-brand-foreground" : "bg-foreground/[0.06] text-foreground/50",
              )}
            >
              <Reply />
            </motion.span>
          </motion.span>
        )}
        <motion.div
          ref={bubble}
          data-bubble
          layout={!reduce}
          transition={SPRING}
          drag={swipe ? "x" : false}
          dragControls={drag}
          dragListener={false}
          dragDirectionLock
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={mine ? { left: 0.5, right: 0 } : { left: 0, right: 0.5 }}
          dragTransition={{ bounceStiffness: 600, bounceDamping: reduce ? 60 : 18 }}
          onDragEnd={() => pull.get() === 1 && onReply?.()}
          onPointerDown={press}
          onPointerUp={release}
          style={{ x }}
          className={cn(
            swipe && "touch-pan-y",
            "relative min-w-0 px-3.5 py-2 text-[14px] leading-[1.4] break-words whitespace-pre-wrap transition-[background-color,color,box-shadow] duration-300 [corner-shape:squircle] motion-reduce:transition-none",
            CORNERS[from][group],
            big
              ? "px-0.5 py-0.5"
              : deleted
              ? "text-foreground/45 ring-1 ring-inset ring-foreground/[0.12]"
              : mine
              ? "bg-brand text-brand-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_6px_16px_-8px_color-mix(in_srgb,var(--brand)_70%,transparent)]"
              : "bg-[color:var(--chat-bubble,color-mix(in_srgb,var(--foreground)_6%,transparent))] text-[color:var(--chat-bubble-foreground,var(--foreground))] ring-1 ring-inset ring-foreground/[0.04]",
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
            ) : deleted ? (
              <motion.span
                key="deleted"
                layout="position"
                className="flex items-center gap-1.5 italic"
                initial={{ opacity: 0, filter: "blur(4px)" }}
                animate={{ opacity: 1, filter: "blur(0px)" }}
                transition={{ duration: 0.3, delay: 0.1 }}
              >
                <Ban className="size-3.5 shrink-0" />
                {mine ? "You deleted this message" : "This message was deleted"}
              </motion.span>
            ) : (
              <motion.span
                key="text"
                layout="position"
                className="block"
                initial={{ opacity: 0, filter: "blur(4px)" }}
                animate={{ opacity: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, filter: "blur(6px)", transition: { duration: 0.18 } }}
                transition={{ duration: 0.25, delay: 0.05 }}
              >
                {quote && (
                  <button
                    type="button"
                    disabled={!onQuote}
                    onClick={onQuote}
                    aria-label={`Go to ${quote.name === "You" ? "your" : `${quote.name}'s`} message: ${quote.text}`}
                    className={cn(
                      "mb-1.5 block w-full cursor-pointer rounded-[10px] border-l-2 py-1 pr-2 pl-2 text-left text-[12px] leading-4 outline-hidden transition-[background-color,scale] duration-200 [corner-shape:squircle] focus-visible:ring-2 focus-visible:ring-current/40 active:scale-[0.97] disabled:cursor-default disabled:active:scale-100 motion-reduce:transition-none",
                      mine
                        ? "border-brand-foreground/70 bg-brand-foreground/15 text-brand-foreground/85 enabled:hover:bg-brand-foreground/25"
                        : "border-brand bg-foreground/[0.05] text-foreground/60 enabled:hover:bg-foreground/[0.09]",
                    )}
                  >
                    <span className="block font-semibold">{quote.name}</span>
                    <span className="line-clamp-2">{quote.text}</span>
                  </button>
                )}
                {big ? (
                  <span className="flex gap-1" role="img" aria-label={children as string}>
                    {big.map((emoji, i) => (
                      <motion.span
                        key={`${emoji}-${i}`}
                        aria-hidden
                        initial={reduce ? false : { scale: 0.3, y: 14, rotate: i % 2 ? 12 : -12 }}
                        animate={{ scale: 1, y: 0, rotate: 0 }}
                        transition={{ type: "spring", stiffness: 420, damping: 13, delay: 0.08 + i * 0.09 }}
                        className="block origin-bottom"
                      >
                        <Emoji emoji={emoji} className={cn("block", big.length === 1 ? "size-14" : "size-11")} />
                      </motion.span>
                    ))}
                  </span>
                ) : (
                  children
                )}
              </motion.span>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {reaction && !deleted && (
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
                <Emoji emoji={reaction} className="size-4" />
              </motion.button>
            )}
          </AnimatePresence>
          {burst && (
            <span
              key={burst.id}
              aria-hidden
              className={cn("pointer-events-none absolute -bottom-3 grid size-6 place-items-center", mine ? "-left-2" : "-right-2")}
            >
              {BURST.map(([x, y, delay], i) => (
                <motion.span
                  key={i}
                  className="absolute"
                  initial={{ x: 0, y: 0, scale: 0.3, opacity: 0 }}
                  animate={{ x: mine ? -x : x, y, scale: [0.3, 1, 0.7], opacity: [0, 1, 0] }}
                  transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1], opacity: { duration: 0.9, delay, times: [0, 0.2, 1] } }}
                >
                  <Emoji emoji={burst.emoji} className="block size-3.5" />
                </motion.span>
              ))}
            </span>
          )}
        </motion.div>
        {onReact && !typing && !deleted && (
          <ReactionPicker
            selected={reaction}
            onSelect={pick}
            className="scale-75 opacity-0 group-hover/bubble:scale-100 group-hover/bubble:opacity-100 focus-visible:scale-100 focus-visible:opacity-100 data-open:scale-100 data-open:opacity-100"
          />
        )}
        {menu && !typing && !deleted && (
          <DropdownMenu
            align={mine ? "start" : "end"}
            items={menu}
            className="min-w-44"
            trigger={
              <button
                type="button"
                aria-label="Message options"
                className="grid size-7 shrink-0 scale-75 cursor-pointer place-items-center rounded-full text-foreground/40 opacity-0 outline-hidden transition-[opacity,scale,color,background-color] duration-200 ease-[cubic-bezier(0.22,1.3,0.36,1)] group-hover/bubble:scale-100 group-hover/bubble:opacity-100 hover:bg-foreground/[0.06] hover:text-foreground/70 focus-visible:scale-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-brand/60 aria-expanded:scale-100 aria-expanded:bg-foreground/[0.06] aria-expanded:text-foreground/70 aria-expanded:opacity-100 motion-reduce:transition-none [&_svg]:size-4"
              >
                <Ellipsis />
              </button>
            }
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
              marginLeft: "-0.6em",
              marginTop: "-0.6em",
              transform: `translate(${flight.from[0]}px, ${flight.from[1]}px)`,
            }}
          >
            <Emoji emoji={flight.emoji} className="block" />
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
                role={status === "failed" ? "alert" : undefined}
                aria-label={
                  status === "sending"
                    ? "Sending"
                    : status === "sent"
                      ? "Sent"
                      : status === "read"
                        ? "Read"
                        : undefined
                }
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4 }}
                transition={{ type: "spring", stiffness: 600, damping: 26 }}
                className={cn("inline-flex", status === "read" && "text-brand")}
              >
                {status === "failed" ? (
                  <button
                    type="button"
                    onClick={onRetry}
                    disabled={!onRetry}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full font-medium text-red-500 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-red-500/40 disabled:cursor-default disabled:no-underline"
                  >
                    <CircleAlert className="size-3.5" />
                    {onRetry ? "Not delivered. Tap to retry" : "Not delivered"}
                  </button>
                ) : status === "sending" ? (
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
