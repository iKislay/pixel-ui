"use client";

import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const SIZES = {
  xs: "size-6",
  sm: "size-8",
  md: "size-11",
  lg: "size-16",
  xl: "size-22",
};

const SHAPES = {
  circle: { mask: "rounded-full", dot: "right-[2%] bottom-[2%]" },
  squircle: { mask: "rounded-[38%] [corner-shape:squircle]", dot: "-right-[3%] -bottom-[3%]" },
  square: { mask: "rounded-[24%]", dot: "-right-[5%] -bottom-[5%]" },
};

const STATUS = {
  online: "bg-emerald-500",
  away: "bg-amber-400",
  busy: "bg-red-500",
  offline: "bg-neutral-400 dark:bg-neutral-500",
};

const TINTS = [
  "from-sky-300/40 to-blue-500/30 text-blue-700 dark:text-blue-200",
  "from-violet-300/40 to-fuchsia-500/30 text-violet-700 dark:text-violet-200",
  "from-emerald-300/40 to-teal-500/30 text-emerald-700 dark:text-emerald-200",
  "from-amber-200/60 to-orange-400/35 text-orange-700 dark:text-orange-200",
  "from-rose-300/40 to-pink-500/30 text-rose-700 dark:text-rose-200",
  "from-slate-200/80 to-slate-400/40 text-slate-700 dark:text-slate-200",
];

type Size = keyof typeof SIZES;
type Shape = keyof typeof SHAPES;

const GroupContext = createContext<{ size?: Size; shape?: Shape; grouped: boolean }>({ grouped: false });

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");

// the same name always gets the same tint, so a fallback stays recognisable
const tint = (name: string) => TINTS[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % TINTS.length];

export type AvatarProps = ComponentProps<"span"> & {
  name: string;
  src?: string;
  srcSet?: string;
  priority?: boolean;
  size?: Size;
  shape?: Shape;
  status?: keyof typeof STATUS;
  ring?: boolean;
};

export function Avatar({
  name,
  src,
  srcSet,
  priority = false,
  size,
  shape,
  status,
  ring = false,
  className,
  ...props
}: AvatarProps) {
  const group = useContext(GroupContext);
  const reduce = useReducedMotion() ?? false;
  const s = SHAPES[shape ?? group.shape ?? "squircle"];
  // tracking the src that loaded resets the fade whenever the photo changes
  const [loaded, setLoaded] = useState<string>();
  const [failed, setFailed] = useState<string>();
  const ready = !!src && loaded === src;

  return (
    <span
      data-slot="avatar"
      className={cn("group/avatar @container relative inline-flex shrink-0 select-none", SIZES[size ?? group.size ?? "md"], className)}
      {...props}
    >
      <span
        role="img"
        aria-label={status ? `${name}, ${status}` : name}
        className={cn(
          "relative flex size-full items-center justify-center overflow-hidden bg-linear-to-br font-semibold tracking-tight transition-[outline-color,outline-offset] duration-300",
          s.mask,
          tint(name),
          ring && "outline-2 outline-offset-2 outline-brand",
          group.grouped && "ring-[max(2px,6cqw)] ring-background",
        )}
      >
        <span aria-hidden className={cn("text-[38cqw] leading-none transition-opacity duration-300", ready && "opacity-0")}>
          {initials(name)}
        </span>
        {src && failed !== src && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            srcSet={srcSet}
            alt=""
            draggable={false}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            decoding="async"
            // a cached image can finish before hydration and never fire onLoad
            ref={(img) => {
              if (img?.complete && img.naturalWidth) setLoaded(src);
            }}
            onLoad={() => setLoaded(src)}
            onError={() => setFailed(src)}
            className={cn(
              "absolute inset-0 size-full object-cover transition-[opacity,scale,filter] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
              ready ? "scale-100 opacity-100 blur-0 group-hover/avatar:scale-[1.07]" : "scale-110 opacity-0 blur-md",
            )}
          />
        )}
        <span aria-hidden className={cn("pointer-events-none absolute inset-0 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.07)] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]", s.mask)} />
      </span>
      <AnimatePresence initial={false}>
        {status && (
          <motion.span
            key={status}
            aria-hidden
            initial={reduce ? { opacity: 0 } : { scale: 0 }}
            animate={reduce ? { opacity: 1 } : { scale: 1 }}
            exit={reduce ? { opacity: 0 } : { scale: 0 }}
            transition={reduce ? { duration: 0.15 } : { type: "spring", stiffness: 600, damping: 22 }}
            className={cn(
              "absolute size-[28%] min-h-2 min-w-2 rounded-full ring-[max(2px,5cqw)] ring-background transition-colors",
              s.dot,
              STATUS[status],
            )}
          />
        )}
      </AnimatePresence>
    </span>
  );
}

// the group spaces its direct children, since a tooltip may wrap each avatar
const OVERLAP: Record<Size, string> = {
  xs: "*:not-first:-ml-1.5",
  sm: "*:not-first:-ml-2.5",
  md: "*:not-first:-ml-3.5",
  lg: "*:not-first:-ml-5",
  xl: "*:not-first:-ml-7",
};

export type AvatarGroupProps = ComponentProps<"div"> & {
  max?: number;
  size?: Size;
  shape?: Shape;
  tooltips?: boolean;
  children: ReactNode;
};

export function AvatarGroup({
  max = 4,
  size = "md",
  shape = "squircle",
  tooltips = true,
  className,
  children,
  ...props
}: AvatarGroupProps) {
  const all = Children.toArray(children).filter(isValidElement) as ReactElement<AvatarProps>[];
  const shown = all.slice(0, max);
  const extra = all.length - shown.length;
  const lift =
    "relative inline-flex transition-transform duration-300 ease-[cubic-bezier(0.22,1.3,0.36,1)] z-(--z) hover:z-50 hover:-translate-y-1 motion-reduce:transition-none";

  return (
    <GroupContext.Provider value={{ size, shape, grouped: true }}>
      <div
        data-slot="avatar-group"
        className={cn(
          "flex items-center *:transition-[margin] *:duration-500 *:ease-[cubic-bezier(0.22,1.3,0.36,1)] hover:*:not-first:ml-1 motion-reduce:*:transition-none",
          OVERLAP[size],
          className,
        )}
        {...props}
      >
        {shown.map((child, index) => {
          const span = (
            <span className={lift} style={{ "--z": shown.length - index } as CSSProperties}>
              {child}
            </span>
          );
          return tooltips ? (
            <Tooltip key={index} content={child.props.name}>
              {span}
            </Tooltip>
          ) : (
            <span key={index} className="inline-flex">
              {span}
            </span>
          );
        })}
        {extra > 0 && (
          <span className={cn("@container", lift, SIZES[size])}>
            <span
              role="img"
              aria-label={`${extra} more`}
              className={cn(
                "flex size-full items-center justify-center bg-neutral-100 font-semibold text-foreground/60 ring-[max(2px,6cqw)] ring-background dark:bg-neutral-800",
                SHAPES[shape].mask,
              )}
            >
              <span aria-hidden className="text-[34cqw] leading-none tabular-nums">
                +{extra}
              </span>
            </span>
          </span>
        )}
      </div>
    </GroupContext.Provider>
  );
}
