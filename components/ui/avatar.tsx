"use client";

import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
  type ComponentProps,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
} from "motion/react";
import { BellOff, EyeOff, Moon, Radio } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const SIZES = {
  xs: "size-6",
  sm: "size-8",
  md: "size-11",
  lg: "size-16",
  xl: "size-22",
};

// orbit is how far the dot's centre sits from the avatar's, edge how far the frame reaches at the diagonal; both as a share of the width
const SHAPES = {
  circle: { mask: "rounded-full", dot: "right-[2%] bottom-[2%]", orbit: 0.48, edge: 0.5 },
  squircle: { mask: "rounded-[38%] [corner-shape:squircle]", dot: "-right-[3%] -bottom-[3%]", orbit: 0.55, edge: 0.56 },
  square: { mask: "rounded-[24%]", dot: "-right-[5%] -bottom-[5%]", orbit: 0.58, edge: 0.62 },
};

const STATUS = {
  online: { label: "Online", icon: Radio, fill: "bg-emerald-500", bubble: "from-emerald-400 to-emerald-600", mark: "outline-emerald-500" },
  away: { label: "Away", icon: Moon, fill: "bg-amber-400", bubble: "from-amber-300 to-amber-500", mark: "outline-amber-400" },
  busy: { label: "Busy", icon: BellOff, fill: "bg-red-500", bubble: "from-red-400 to-red-600", mark: "outline-red-500" },
  offline: {
    label: "Offline",
    icon: EyeOff,
    fill: "bg-neutral-400 dark:bg-neutral-500",
    bubble: "from-neutral-300 to-neutral-500",
    mark: "outline-neutral-400",
  },
};

export type AvatarStatus = keyof typeof STATUS;
const ORDER = Object.keys(STATUS) as AvatarStatus[];
const DIAGONAL = Math.PI / 4;
const GAP = 6;
const EASE = [0.22, 1, 0.36, 1] as const;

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

function Hint({ show, below = false, children }: { show: boolean; below?: boolean; children: ReactNode }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.span
          aria-hidden
          initial={{ opacity: 0, y: below ? -4 : 4, scale: 0.92, filter: "blur(2px)" }}
          animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: below ? -2 : 2, scale: 0.96, filter: "blur(2px)" }}
          transition={{ duration: 0.18, ease: EASE }}
          className={cn(
            "pointer-events-none absolute left-1/2 z-30 -translate-x-1/2 rounded-full bg-popover px-2 py-[3px] text-[11px] leading-none font-semibold whitespace-nowrap text-popover-foreground shadow-[0_4px_12px_-4px_rgba(0,0,0,0.25),0_0_0_1px_rgba(0,0,0,0.06)] dark:shadow-[0_4px_12px_-4px_rgba(0,0,0,0.6),0_0_0_1px_rgba(255,255,255,0.1)]",
            below ? "top-full mt-2" : "bottom-full mb-2",
          )}
        >
          {children}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

// each status idles in its own way: online pings, away rocks a crescent, busy beats, offline holds still
function StatusFace({ status, reduce }: { status: AvatarStatus; reduce: boolean }) {
  const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.25 } };

  return (
    <>
      {status === "online" &&
        !reduce &&
        [0, 0.35].map((delay) => (
          <motion.span
            key={delay}
            aria-hidden
            className="absolute inset-0 rounded-full border-[1.5px] border-emerald-500"
            initial={{ scale: 1, opacity: 0 }}
            animate={{ scale: [1, 2.6], opacity: [0.75, 0] }}
            transition={{ duration: 1.6, delay, repeat: Infinity, repeatDelay: 1.4, ease: [0.2, 0.6, 0.35, 1] }}
          />
        ))}
      <motion.span
        aria-hidden
        className={cn("relative block size-full rounded-full ring-[max(2px,5cqw)] ring-background transition-colors duration-300", STATUS[status].fill)}
        animate={!reduce && status === "busy" ? { scale: [1, 1.2, 1, 1.12, 1] } : { scale: 1 }}
        transition={
          !reduce && status === "busy"
            ? { duration: 1.1, times: [0, 0.18, 0.36, 0.54, 1], repeat: Infinity, repeatDelay: 1.3, ease: "easeInOut" }
            : { duration: 0.2 }
        }
      >
        <AnimatePresence initial={false}>
          {status === "away" && (
            <motion.span key="away" {...fade} className="absolute inset-0 overflow-hidden rounded-full">
              <motion.span
                className="absolute inset-0"
                animate={reduce ? undefined : { rotate: [-22, 22] }}
                transition={{ duration: 2.6, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" }}
              >
                <span className="absolute -top-[14%] -left-[14%] size-[70%] rounded-full bg-background" />
              </motion.span>
            </motion.span>
          )}
          {status === "busy" && (
            <motion.span key="busy" {...fade} className="absolute top-1/2 left-1/2 h-[22%] w-[56%] -translate-1/2 rounded-full bg-white" />
          )}
          {status === "offline" && <motion.span key="offline" {...fade} className="absolute inset-[27%] rounded-full bg-background" />}
        </AnimatePresence>
      </motion.span>
    </>
  );
}

type Phase = "open" | "closing" | "picking" | "landed";

function StatusOption({
  status,
  index,
  phase,
  pick,
  current,
  width,
  opt,
  shape,
  reduce,
  onPick,
  onSettled,
}: {
  status: AvatarStatus;
  index: number;
  phase: Phase;
  pick?: AvatarStatus;
  current: AvatarStatus;
  width: number;
  opt: number;
  shape: Shape;
  reduce: boolean;
  onPick: (status: AvatarStatus) => void;
  onSettled: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [hover, setHover] = useState(false);
  const s = SHAPES[shape];
  const look = STATUS[status];
  const Icon = look.icon;
  const home = { angle: DIAGONAL, radius: width * s.orbit, scale: Math.max(8, width * 0.28) / opt };
  const reach = width * s.edge + GAP + opt / 2;
  const slot = { angle: DIAGONAL - index * ((opt + GAP) / reach), radius: reach };

  const angle = useMotionValue(home.angle);
  const radius = useMotionValue(home.radius);
  const scale = useMotionValue(home.scale);
  const opacity = useMotionValue(0);
  // moving by angle and radius keeps every bubble on the curve of the frame instead of cutting across it
  const x = useTransform(() => Math.cos(angle.get()) * radius.get());
  const y = useTransform(() => Math.sin(angle.get()) * radius.get());

  useEffect(() => {
    const runs: AnimationPlaybackControls[] = [];
    const spring = (delay: number, stiffness = 260, damping = 26) =>
      reduce ? { duration: 0, delay: 0 } : { type: "spring" as const, stiffness, damping, delay };
    const go = (value: MotionValue<number>, to: number, transition: object) => {
      const run = animate(value, to, transition);
      runs.push(run);
      return run;
    };
    const travel = (to: { angle: number; radius: number; scale: number }, delay: number, stiffness?: number, damping?: number) =>
      Promise.all([
        go(angle, to.angle, spring(delay, stiffness, damping)),
        go(radius, to.radius, spring(delay, stiffness, damping)),
        go(scale, to.scale, spring(delay, stiffness, damping)),
      ]);
    const count = ORDER.length;

    if (phase === "open") {
      const delay = reduce ? 0 : index * 0.07;
      travel({ ...slot, scale: 1 }, delay);
      go(opacity, 1, { duration: 0.2, delay });
      if (status === current) ref.current?.focus({ preventScroll: true });
    } else if (phase === "closing") {
      const delay = reduce ? 0 : (count - 1 - index) * 0.06;
      travel(home, delay, 320, 30).then(() => index === 0 && onSettled());
      go(opacity, 0, { duration: 0.16, delay: delay + (reduce ? 0 : 0.14) });
    } else if (phase === "picking" && pick) {
      if (status === pick) {
        travel(home, reduce ? 0 : 0.16, 240, 26).then(onSettled);
      } else {
        const delay = reduce ? 0 : Math.abs(index - ORDER.indexOf(pick)) * 0.04;
        go(scale, 0.2, { duration: 0.22, delay, ease: EASE });
        go(opacity, 0, { duration: 0.18, delay, ease: EASE });
      }
    } else if (phase === "landed" && status === pick) {
      go(opacity, 0, { duration: 0.3, ease: EASE });
    }
    return () => runs.forEach((run) => run.stop());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const lifted = (phase === "picking" || phase === "landed") && status === pick;

  return (
    <motion.button
      ref={ref}
      type="button"
      role="menuitemradio"
      aria-checked={status === current}
      aria-label={look.label}
      tabIndex={-1}
      onClick={() => phase === "open" && onPick(status)}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={(event) => setHover(event.currentTarget.matches(":focus-visible"))}
      onBlur={() => setHover(false)}
      style={{ x, y, scale, opacity, width: opt, height: opt, marginLeft: -opt / 2, marginTop: -opt / 2, zIndex: lifted ? 20 : 5 }}
      className="pointer-events-auto absolute top-1/2 left-1/2 cursor-pointer rounded-full outline-hidden"
    >
      <motion.span
        whileHover={reduce || phase !== "open" ? undefined : { scale: 1.12 }}
        whileTap={reduce || phase !== "open" ? undefined : { scale: 0.9 }}
        transition={{ type: "spring", stiffness: 500, damping: 22 }}
        className={cn(
          "flex size-full items-center justify-center rounded-full bg-linear-to-b text-white shadow-[0_6px_16px_-6px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.35)] ring-2 ring-background",
          look.bubble,
          status === current && cn("outline-[1.5px] outline-offset-2", look.mark),
        )}
      >
        <Icon className="size-[46%]" strokeWidth={2.25} />
      </motion.span>
      <Hint show={hover && phase === "open"}>{look.label}</Hint>
    </motion.button>
  );
}

function StatusDot({
  status,
  shape,
  root,
  reduce,
  onChange,
  onOpenChange,
}: {
  status: AvatarStatus;
  shape: Shape;
  root: RefObject<HTMLSpanElement | null>;
  reduce: boolean;
  onChange?: (status: AvatarStatus) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const [hover, setHover] = useState(false);
  const [menu, setMenu] = useState<{ phase: Phase; pick?: AvatarStatus; width: number } | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const look = STATUS[status];

  const close = (refocus = false) => {
    setMenu((m) => (m?.phase === "open" ? { ...m, phase: "closing" } : m));
    if (refocus) trigger.current?.focus();
  };

  useEffect(() => {
    if (menu?.phase !== "open") return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) close();
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menu?.phase]);

  const settled = () => {
    if (menu?.phase === "picking" && menu.pick) {
      onChange?.(menu.pick);
      setMenu({ ...menu, phase: "landed" });
      setTimeout(() => {
        setMenu(null);
        onOpenChange(false);
      }, reduce ? 0 : 320);
    } else {
      setMenu(null);
      onOpenChange(false);
    }
  };

  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitemradio"]')];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const move = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (move) {
      event.preventDefault();
      items[(at + move + items.length) % items.length]?.focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      close(true);
    } else if (event.key === "Tab") {
      close();
    }
  };

  const width = menu?.width ?? 0;
  const opt = Math.min(36, Math.max(26, width * 0.44));

  return (
    <>
      {menu && (
        <div role="menu" aria-label="Set status" onKeyDown={keys} className="pointer-events-none absolute inset-0">
          {ORDER.map((option, index) => (
            <StatusOption
              key={option}
              status={option}
              index={index}
              phase={menu.phase}
              pick={menu.pick}
              current={status}
              width={width}
              opt={opt}
              shape={shape}
              reduce={reduce}
              onPick={(pick) => setMenu({ ...menu, phase: "picking", pick })}
              onSettled={settled}
            />
          ))}
        </div>
      )}
      <motion.span
        initial={reduce ? { opacity: 0 } : { scale: 0 }}
        animate={reduce ? { opacity: 1 } : { scale: 1 }}
        exit={reduce ? { opacity: 0 } : { scale: 0 }}
        whileHover={onChange && !reduce && !menu ? { scale: 1.15 } : undefined}
        whileTap={onChange && !reduce ? { scale: 0.85 } : undefined}
        transition={reduce ? { duration: 0.15 } : { type: "spring", stiffness: 520, damping: 22 }}
        onPointerEnter={() => setHover(true)}
        onPointerLeave={() => setHover(false)}
        className={cn("absolute z-10 size-[28%] min-h-2 min-w-2", SHAPES[shape].dot)}
      >
        <StatusFace status={status} reduce={reduce} />
        {onChange && (
          <button
            ref={trigger}
            type="button"
            aria-label={`Status: ${look.label}. Change status`}
            aria-haspopup="menu"
            aria-expanded={!!menu}
            onFocus={(event) => setHover(event.currentTarget.matches(":focus-visible"))}
            onBlur={() => setHover(false)}
            onClick={() => {
              if (menu) return close();
              setMenu({ phase: "open", width: root.current?.offsetWidth ?? 64 });
              onOpenChange(true);
            }}
            className="absolute -inset-1.5 cursor-pointer rounded-full outline-hidden focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-brand"
          />
        )}
        <Hint show={hover && !menu} below>
          {look.label}
        </Hint>
      </motion.span>
    </>
  );
}

export type AvatarProps = ComponentProps<"span"> & {
  name: string;
  src?: string;
  srcSet?: string;
  priority?: boolean;
  size?: Size;
  shape?: Shape;
  status?: AvatarStatus;
  onStatusChange?: (status: AvatarStatus) => void;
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
  onStatusChange,
  ring = false,
  className,
  ...props
}: AvatarProps) {
  const group = useContext(GroupContext);
  const reduce = useReducedMotion() ?? false;
  const shaped = shape ?? group.shape ?? "squircle";
  const s = SHAPES[shaped];
  const root = useRef<HTMLSpanElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  // tracking the src that loaded resets the fade whenever the photo changes
  const [loaded, setLoaded] = useState<string>();
  const [failed, setFailed] = useState<string>();
  const ready = !!src && loaded === src;

  return (
    <span
      ref={root}
      data-slot="avatar"
      className={cn(
        "group/avatar @container relative inline-flex shrink-0 select-none",
        menuOpen && "z-50",
        SIZES[size ?? group.size ?? "md"],
        className,
      )}
      {...props}
    >
      <span
        role="img"
        aria-label={status ? `${name}, ${STATUS[status].label}` : name}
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
          <StatusDot
            key="status"
            status={status}
            shape={shaped}
            root={root}
            reduce={reduce}
            onChange={onStatusChange}
            onOpenChange={setMenuOpen}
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
