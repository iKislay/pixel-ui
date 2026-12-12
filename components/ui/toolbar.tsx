"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { Tooltip } from "@/components/ui/pixel/tooltip";
import { cn } from "@/lib/utils";

export type ToolbarFeedback = "press" | "toggle";

const SIZES = {
  sm: {
    root: "gap-0.5 rounded-[15px] p-1",
    item: "h-7 rounded-[10px] text-[13px] [&_svg]:size-4",
    radius: "rounded-[10px]",
    pad: "px-2.5 gap-1.5",
    caret: "pl-2 pr-1.5 gap-0.5",
    square: "w-7",
    collapse: "max-sm:w-7 max-sm:px-0",
    sep: { horizontal: "mx-1 h-3.5 w-px", vertical: "my-1 h-px w-3.5" },
  },
  md: {
    root: "gap-1 rounded-[20px] p-1.5",
    item: "h-9 rounded-[14px] text-[15px] [&_svg]:size-[19px]",
    radius: "rounded-[14px]",
    pad: "px-3 gap-2",
    caret: "pl-2.5 pr-2 gap-1",
    square: "w-9",
    collapse: "max-sm:w-9 max-sm:px-0",
    sep: { horizontal: "mx-1.5 h-5 w-px", vertical: "my-1.5 h-px w-5" },
  },
  lg: {
    root: "gap-1 rounded-[24px] p-2",
    item: "h-11 rounded-[17px] text-base [&_svg]:size-[22px]",
    radius: "rounded-[17px]",
    pad: "px-4 gap-2.5",
    caret: "pl-3 pr-2.5 gap-1",
    square: "w-11",
    collapse: "max-sm:w-11 max-sm:px-0",
    sep: { horizontal: "mx-2 h-6 w-px", vertical: "my-2 h-px w-6" },
  },
};

const SURFACES = {
  floating:
    "bg-popover text-popover-foreground shadow-[0_1px_1px_rgba(0,0,0,0.03),0_6px_16px_-4px_rgba(0,0,0,0.1),0_0_0_1px_rgba(0,0,0,0.06)] dark:shadow-[0_10px_28px_-8px_rgba(0,0,0,0.7),0_0_0_1px_rgba(255,255,255,0.08)]",
  flat: "bg-foreground/[0.045] text-foreground",
};

type Orientation = "horizontal" | "vertical";

const ToolbarContext = createContext<{
  size: keyof typeof SIZES;
  orientation: Orientation;
  collapse: boolean;
  onFeedback?: (event: ToolbarFeedback) => void;
}>({ size: "md", orientation: "horizontal", collapse: false });

export type ToolbarProps = Omit<ComponentProps<"div">, "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart"> & {
  orientation?: Orientation;
  size?: keyof typeof SIZES;
  variant?: keyof typeof SURFACES;
  collapse?: boolean;
  onFeedback?: (event: ToolbarFeedback) => void;
};

type Spot = { x: number; y: number; w: number; h: number; show: boolean; snap: boolean };

const ITEM = "[data-toolbar-item]";

export function Toolbar({
  orientation = "horizontal",
  size = "md",
  variant = "floating",
  collapse = false,
  onFeedback,
  className,
  children,
  onKeyDown,
  onFocus,
  onPointerOver,
  onPointerLeave,
  ...props
}: ToolbarProps) {
  const root = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState<Spot | null>(null);
  const reduce = useReducedMotion() ?? false;

  const items = () =>
    [...(root.current?.querySelectorAll<HTMLElement>(ITEM) ?? [])].filter(
      (el) => !(el as HTMLButtonElement).disabled && el.getClientRects().length > 0,
    );

  const rove = (current?: HTMLElement) => {
    const list = items();
    const keep = current ?? list.find((el) => el.tabIndex === 0) ?? list[0];
    for (const el of list) el.tabIndex = el === keep ? 0 : -1;
  };

  // one tab stop for the whole toolbar; arrows move inside it
  useEffect(() => rove());

  const track = (target: EventTarget | null) => {
    const box = root.current;
    const item = (target as HTMLElement | null)?.closest?.<HTMLButtonElement>(`button${ITEM}`);
    if (!box || !item || item.disabled || !box.contains(item)) {
      setSpot((s) => s && { ...s, show: false });
      return;
    }
    const a = item.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    setSpot((s) => ({
      x: a.left - b.left - box.clientLeft,
      y: a.top - b.top - box.clientTop,
      w: a.width,
      h: a.height,
      show: true,
      // appear in place the first time, glide after that
      snap: !s?.show,
    }));
  };

  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    const target = event.target as HTMLElement;
    if (event.defaultPrevented || !target.matches(ITEM) || target.tagName === "INPUT") return;
    const [back, forward] = orientation === "vertical" ? ["ArrowUp", "ArrowDown"] : ["ArrowLeft", "ArrowRight"];
    const list = items();
    const at = list.indexOf(target);
    const next = { [back]: at - 1, [forward]: at + 1, Home: 0, End: list.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const el = list[(next + list.length) % list.length];
    rove(el);
    el?.focus();
  };

  const glide = reduce || spot?.snap ? { duration: 0 } : { type: "spring" as const, stiffness: 520, damping: 40, mass: 0.8 };

  return (
    <ToolbarContext.Provider value={{ size, orientation, collapse, onFeedback }}>
      <motion.div
        ref={root}
        role="toolbar"
        aria-orientation={orientation}
        data-slot="toolbar"
        data-orientation={orientation}
        initial={reduce ? false : { opacity: 0, scale: 0.96, y: 4, filter: "blur(4px)" }}
        animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
        transition={{ type: "spring", stiffness: 420, damping: 32 }}
        onKeyDown={keys}
        onFocus={(event) => {
          onFocus?.(event);
          if ((event.target as HTMLElement).matches(ITEM)) rove(event.target as HTMLElement);
        }}
        onPointerOver={(event) => {
          onPointerOver?.(event);
          track(event.target);
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          track(null);
        }}
        className={cn(
          "relative inline-flex max-w-full items-center [corner-shape:squircle] focus-within:z-10 hover:z-10 [&_svg]:shrink-0 [&_svg]:stroke-[1.75]",
          orientation === "vertical" && "flex-col",
          SIZES[size].root,
          SURFACES[variant],
          className,
        )}
        {...props}
      >
        {spot && (
          <motion.span
            aria-hidden
            initial={false}
            animate={{ x: spot.x, y: spot.y, width: spot.w, height: spot.h, opacity: spot.show ? 1 : 0 }}
            transition={{ ...glide, opacity: { duration: 0.16 } }}
            className={cn(
              "pointer-events-none absolute top-0 left-0 bg-foreground/[0.055] [corner-shape:squircle] dark:bg-foreground/[0.09]",
              SIZES[size].radius,
            )}
          />
        )}
        {children}
      </motion.div>
    </ToolbarContext.Provider>
  );
}

export type ToolbarButtonProps = ComponentProps<"button"> & {
  icon?: ReactNode;
  pressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  caret?: boolean;
  tooltip?: ReactNode;
};

export function ToolbarButton({
  icon,
  pressed,
  onPressedChange,
  caret = false,
  tooltip,
  className,
  children,
  onClick,
  "aria-label": label,
  ...props
}: ToolbarButtonProps) {
  const { size, orientation, collapse, onFeedback } = useContext(ToolbarContext);
  const reduce = useReducedMotion() ?? false;
  const s = SIZES[size];
  const square = !children && !caret;

  const button = (
    <button
      type="button"
      data-slot="toolbar-button"
      data-toolbar-item=""
      aria-pressed={pressed}
      aria-label={label ?? (typeof tooltip === "string" && !children ? tooltip : undefined)}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        onFeedback?.(pressed === undefined ? "press" : "toggle");
        if (pressed !== undefined) onPressedChange?.(!pressed);
      }}
      className={cn(
        "group/toolbar-button relative isolate inline-flex shrink-0 cursor-pointer items-center justify-center font-medium whitespace-nowrap text-foreground/75 outline-hidden transition-[color,background-color,transform] duration-200 ease-out select-none [corner-shape:squircle] hover:text-foreground focus-visible:outline-2 focus-visible:outline-brand active:scale-[0.92] active:duration-75 disabled:pointer-events-none disabled:text-foreground/25 aria-expanded:text-foreground aria-pressed:text-foreground motion-reduce:transition-none motion-reduce:active:scale-100",
        s.item,
        square ? cn(s.square, "px-0") : caret ? s.caret : s.pad,
        collapse && children && !caret && s.collapse,
        className,
      )}
      {...props}
    >
      <AnimatePresence initial={false}>
        {pressed && (
          <motion.span
            key="pressed"
            aria-hidden
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.55 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.75 }}
            transition={reduce ? { duration: 0.12 } : { type: "spring", stiffness: 640, damping: 30 }}
            className={cn("absolute inset-0 -z-10 bg-foreground/[0.08] [corner-shape:squircle] dark:bg-foreground/[0.14]", s.radius)}
          />
        )}
      </AnimatePresence>
      {icon}
      {children && <span className={cn("relative inline-flex items-center gap-[inherit]", collapse && !caret && "max-sm:sr-only")}>{children}</span>}
      {caret && (
        <ChevronDown
          aria-hidden
          className="relative !size-3 opacity-45 transition-transform duration-200 group-aria-expanded/toolbar-button:rotate-180 motion-reduce:transition-none"
        />
      )}
    </button>
  );

  if (!tooltip) return button;
  return (
    <Tooltip content={tooltip} side={orientation === "vertical" ? "right" : "top"}>
      {button}
    </Tooltip>
  );
}

export function ToolbarSeparator({ className, ...props }: ComponentProps<"div">) {
  const { size, orientation } = useContext(ToolbarContext);
  const line = orientation === "vertical" ? "horizontal" : "vertical";

  return (
    <div
      role="separator"
      aria-orientation={line}
      data-slot="toolbar-separator"
      className={cn("shrink-0 rounded-full bg-foreground/[0.1]", SIZES[size].sep[orientation], className)}
      {...props}
    />
  );
}

const EASE = [0.22, 1, 0.36, 1] as const;

// letters roll one after another; the whole line stays under about half a second however long it is
function Roll({
  text,
  from = -1,
  delay = 0,
  leaving = false,
  reduce,
  className,
}: {
  text: string;
  from?: number;
  delay?: number;
  leaving?: boolean;
  reduce: boolean;
  className?: string;
}) {
  const step = reduce ? 0 : Math.min(0.03, 0.45 / Math.max(text.length, 1));
  const off = (dir: number) => (reduce ? { opacity: 0 } : { opacity: 0, y: `${dir * 110}%`, filter: "blur(3px)" });

  return (
    <motion.span
      aria-hidden
      className={className}
      initial={leaving ? "shown" : "from"}
      animate={leaving ? "gone" : "shown"}
      exit="gone"
      variants={{
        shown: { transition: { staggerChildren: step, delayChildren: delay } },
        gone: { transition: { staggerChildren: step } },
      }}
    >
      {[...text].map((char, i) => (
        <motion.span
          key={i}
          className="inline-block whitespace-pre"
          variants={{
            from: off(from),
            shown: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: reduce ? 0.15 : 0.55, ease: EASE } },
            gone: { ...off(-1), transition: { duration: reduce ? 0.12 : 0.42, ease: EASE } },
          }}
        >
          {char}
        </motion.span>
      ))}
    </motion.span>
  );
}

export function ToolbarInput({ className, placeholder, defaultValue, onChange, ...props }: ComponentProps<"input">) {
  const { size } = useContext(ToolbarContext);
  const reduce = useReducedMotion() ?? false;
  const [inner, setInner] = useState(String(defaultValue ?? ""));
  const value = props.value !== undefined ? String(props.value) : inner;
  const [seen, setSeen] = useState(value);
  const [edited, setEdited] = useState(value);
  const [sent, setSent] = useState<{ text: string; id: number } | null>(null);

  // emptied without a keystroke means it was sent or cleared, so the old text flies off
  if (seen !== value) {
    setSeen(value);
    setSent(seen && !value && edited !== value ? { text: seen, id: (sent?.id ?? 0) + 1 } : null);
  }

  const text = "pointer-events-none absolute inset-0 flex items-center overflow-hidden px-2 whitespace-nowrap";

  return (
    <span className={cn("relative flex min-w-0 flex-1 overflow-hidden", SIZES[size].item)}>
      <AnimatePresence initial={false}>
        {!value && placeholder && (
          <Roll
            key="placeholder"
            text={placeholder}
            from={sent ? 1 : -1}
            delay={sent ? 0.12 : 0}
            reduce={reduce}
            className={cn(text, "text-foreground/40")}
          />
        )}
      </AnimatePresence>
      {sent && <Roll key={sent.id} text={sent.text} leaving reduce={reduce} className={cn(text, "text-foreground")} />}
      <input
        data-slot="toolbar-input"
        data-toolbar-item=""
        aria-label={props["aria-label"] ?? placeholder}
        defaultValue={props.value === undefined ? defaultValue : undefined}
        onChange={(event) => {
          setInner(event.target.value);
          setEdited(event.target.value);
          onChange?.(event);
        }}
        className={cn("relative h-full w-full min-w-0 bg-transparent px-2 font-normal text-foreground outline-hidden", className)}
        {...props}
      />
    </span>
  );
}
