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
import { Tooltip } from "@/components/ui/pixel/tooltip";
import { cn } from "@/lib/utils";

const SIZES = {
  xs: "size-6",
  sm: "size-8",
  md: "size-11",
  lg: "size-16",
  xl: "size-22",
};

// corner is each shape's corner radius as a share of the width and how round that corner is: 1 is circular, 0.5 a squircle
const SHAPES = {
  circle: { mask: "rounded-full", corner: [0.5, 1] },
  squircle: { mask: "rounded-[38%] [corner-shape:squircle]", corner: [0.38, 0.5] },
  square: { mask: "rounded-[24%]", corner: [0.24, 1] },
} as const;

const STATUS = {
  online: { label: "Online", glyph: "M12 0a12 12 0 1 0 0 24 12 12 0 1 0 0-24Z", color: "text-emerald-500" },
  away: { label: "Away", glyph: "M12 0a8 8 0 0 0 12 12A12 12 0 1 1 12 0Z", color: "text-amber-400" },
  busy: { label: "Busy", glyph: "M12 0a12 12 0 1 0 0 24 12 12 0 1 0 0-24ZM8 11a1 1 0 0 0 0 2h8a1 1 0 0 0 0-2Z", color: "text-red-500" },
  offline: { label: "Offline", glyph: "M12 0a12 12 0 1 0 0 24 12 12 0 1 0 0-24Zm0 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18Z", color: "text-neutral-400 dark:text-neutral-500" },
} as const;

export type AvatarStatus = keyof typeof STATUS;
const ORDER = Object.keys(STATUS) as AvatarStatus[];
const DIAGONAL = Math.PI / 4;
const EASE = [0.22, 1, 0.36, 1] as const;

type Shape = keyof typeof SHAPES;
type Path = { points: [number, number][]; lengths: number[] };

// the point where a ray from the centre leaves the avatar's frame, found by halving
function rim(shape: Shape, width: number, angle: number): [number, number] {
  const [share, roundness] = SHAPES[shape].corner;
  const r = share * width;
  const straight = width / 2 - r;
  const power = 2 / roundness;
  const inside = (x: number, y: number) => {
    if (Math.abs(x) > width / 2 || Math.abs(y) > width / 2) return false;
    const qx = Math.abs(x) - straight;
    const qy = Math.abs(y) - straight;
    return qx <= 0 || qy <= 0 || (qx / r) ** power + (qy / r) ** power <= 1;
  };
  let lo = 0;
  let hi = width;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (inside(Math.cos(angle) * mid, Math.sin(angle) * mid)) lo = mid;
    else hi = mid;
  }
  return [Math.cos(angle) * lo, Math.sin(angle) * lo];
}

// the frame as a polyline from the bottom right diagonal up the right side, pushed out along its normal by offset
function trace(shape: Shape, width: number, offset = 0): Path {
  const edge = Array.from({ length: 241 }, (_, i) => rim(shape, width, DIAGONAL - (i / 240) * Math.PI * 2));
  const points = edge.map(([x, y], i): [number, number] => {
    const [ax, ay] = edge[(i + 239) % 240];
    const [bx, by] = edge[(i + 1) % 240];
    let nx = by - ay;
    let ny = ax - bx;
    if (nx * x + ny * y < 0) [nx, ny] = [-nx, -ny];
    const n = Math.hypot(nx, ny) || 1;
    return [x + (nx / n) * offset, y + (ny / n) * offset];
  });
  const lengths = new Array<number>(points.length).fill(0);
  for (let i = 1; i < points.length; i++) {
    lengths[i] = lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  }
  return { points, lengths };
}

// options are a size down from the dot, which scales with the avatar, so small avatars get small options
function measure(width: number) {
  const dot = Math.max(10, width * 0.3);
  const opt = Math.max(12, dot * 0.85);
  const pad = Math.max(2, width * 0.03);
  return { dot, opt, pad, gap: Math.max(3, width * 0.06), offset: opt / 2 + pad + 1 };
}

function along({ points, lengths }: Path, distance: number): [number, number] {
  const d = Math.min(Math.max(distance, 0), lengths[lengths.length - 1]);
  let i = 1;
  while (i < lengths.length - 1 && lengths[i] < d) i++;
  const span = lengths[i] - lengths[i - 1] || 1;
  const t = (d - lengths[i - 1]) / span;
  return [points[i - 1][0] + (points[i][0] - points[i - 1][0]) * t, points[i - 1][1] + (points[i][1] - points[i - 1][1]) * t];
}

const TINTS = [
  "from-sky-300/40 to-blue-500/30 text-blue-700 dark:text-blue-200",
  "from-violet-300/40 to-fuchsia-500/30 text-violet-700 dark:text-violet-200",
  "from-emerald-300/40 to-teal-500/30 text-emerald-700 dark:text-emerald-200",
  "from-amber-200/60 to-orange-400/35 text-orange-700 dark:text-orange-200",
  "from-rose-300/40 to-pink-500/30 text-rose-700 dark:text-rose-200",
  "from-slate-200/80 to-slate-400/40 text-slate-700 dark:text-slate-200",
];

type Size = keyof typeof SIZES;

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

// one face for the dot and the picker, so they match at any size; online pings, away rocks, busy beats, offline holds still
function StatusFace({ status, reduce, idle = true }: { status: AvatarStatus; reduce: boolean; idle?: boolean }) {
  const look = STATUS[status];
  const moving = idle && !reduce;

  return (
    <span className="relative block size-full rounded-full bg-background">
      {moving &&
        status === "online" &&
        [0, 0.35].map((delay) => (
          <motion.span
            key={delay}
            aria-hidden
            className="absolute inset-[10%] rounded-full border-[1.5px] border-emerald-500"
            initial={{ scale: 1, opacity: 0 }}
            animate={{ scale: [1, 2.4], opacity: [0.7, 0] }}
            transition={{ duration: 1.6, delay, repeat: Infinity, repeatDelay: 1.4, ease: [0.2, 0.6, 0.35, 1] }}
          />
        ))}
      <AnimatePresence initial={false}>
        <motion.span
          key={status}
          aria-hidden
          className="absolute inset-[10%]"
          initial={{ opacity: 0, scale: reduce ? 1 : 0.6 }}
          animate={
            moving && status === "busy"
              ? { opacity: 1, scale: [1, 1.16, 1, 1.1, 1] }
              : moving && status === "away"
                ? { opacity: 1, scale: 1, rotate: [-16, 16] }
                : { opacity: 1, scale: 1, rotate: 0 }
          }
          exit={{ opacity: 0, scale: reduce ? 1 : 0.6 }}
          transition={
            moving && status === "busy"
              ? { opacity: { duration: 0.2 }, scale: { duration: 1.1, times: [0, 0.18, 0.36, 0.54, 1], repeat: Infinity, repeatDelay: 1.3, ease: "easeInOut" } }
              : moving && status === "away"
                ? { opacity: { duration: 0.2 }, scale: { duration: 0.3 }, rotate: { duration: 2.6, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" } }
                : { duration: 0.3, ease: EASE }
          }
        >
          <svg viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" className={cn("absolute inset-0 size-full", look.color)}>
            <path d={look.glyph} />
          </svg>
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

type Phase = "open" | "closing" | "picking" | "landed";

// a capsule along the outside track that draws out behind the options and back in with them
function Track({
  path,
  phase,
  reach,
  thickness,
  count,
  reduce,
}: {
  path: Path;
  phase: Phase;
  reach: number;
  thickness: number;
  count: number;
  reduce: boolean;
}) {
  const length = useMotionValue(0);
  const opacity = useMotionValue(0);
  const d = useTransform(() => {
    const end = length.get();
    const inner = path.points.filter((_, i) => path.lengths[i] < end);
    const [x, y] = along(path, end);
    return `M${[...inner, [x, y]].map((p) => p.join(",")).join("L")}`;
  });

  useEffect(() => {
    const time = (base: number) => (reduce ? 0 : base);
    const runs =
      phase === "open"
        ? [
            animate(opacity, 1, { duration: time(0.18), delay: time(0.08) }),
            animate(length, reach, { duration: time(0.32 + (count - 2) * 0.08), delay: time(0.16), ease: EASE }),
          ]
        : phase === "closing" || phase === "picking"
          ? [
              animate(length, 0, { duration: time(0.3 + (phase === "closing" ? (count - 2) * 0.07 : 0)), ease: EASE }),
              animate(opacity, 0, { duration: time(0.18), delay: time(phase === "closing" ? (count - 1) * 0.08 + 0.1 : 0.3) }),
            ]
          : [];
    return () => runs.forEach((run) => run.stop());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  return (
    <svg aria-hidden width="0" height="0" className="absolute top-1/2 left-1/2 overflow-visible drop-shadow-[0_3px_8px_rgba(0,0,0,0.18)]">
      <motion.path
        d={d}
        style={{ opacity }}
        fill="none"
        strokeWidth={thickness}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-popover"
      />
    </svg>
  );
}

function StatusOption({
  status,
  slot,
  count,
  phase,
  pick,
  path,
  origin,
  dot,
  opt,
  gap,
  reduce,
  onPick,
  onSettled,
}: {
  status: AvatarStatus;
  slot: number;
  count: number;
  phase: Phase;
  pick?: AvatarStatus;
  path: Path;
  origin: [number, number];
  dot: number;
  opt: number;
  gap: number;
  reduce: boolean;
  onPick: (status: AvatarStatus) => void;
  onSettled: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [hover, setHover] = useState(false);
  const home = dot / opt;
  // the current status starts as the dot and shrinks to the list size; the rest wait under it at that size
  const distance = useMotionValue(0);
  const scale = useMotionValue(slot === 0 ? home : 1);
  const opacity = useMotionValue(slot === 0 ? 1 : 0);
  // lift 0 is the dot on the frame, 1 is the track just outside it, so nothing covers the photo
  const lift = useMotionValue(slot === 0 ? 0 : 1);
  const x = useTransform(() => origin[0] + (along(path, distance.get())[0] - origin[0]) * lift.get());
  const y = useTransform(() => origin[1] + (along(path, distance.get())[1] - origin[1]) * lift.get());

  useEffect(() => {
    const runs: AnimationPlaybackControls[] = [];
    const spring = (delay: number, stiffness = 240, damping = 26) =>
      reduce ? { duration: 0, delay: 0 } : { type: "spring" as const, stiffness, damping, delay };
    const go = (value: MotionValue<number>, to: number, transition: object) => {
      const run = animate(value, to, transition);
      runs.push(run);
      return run;
    };
    const slide = (to: number, delay: number, stiffness?: number, damping?: number) => go(distance, to, spring(delay, stiffness, damping));
    const resize = (to: number, delay: number) => go(scale, to, spring(delay, 420, 30));
    const settle = (out: boolean, delay: number) =>
      Promise.all([resize(out ? 1 : home, delay), go(lift, out ? 1 : 0, spring(delay, 380, 30))]);
    const shrink = reduce ? 0 : 0.16;
    const step = reduce ? 0 : 0.08;

    // the dot shrinks first, then the others leave it one by one; picking runs it backwards: slide home small, then grow
    if (phase === "open") {
      if (slot === 0) {
        settle(true, 0);
        ref.current?.focus({ preventScroll: true });
      } else {
        const delay = shrink + (slot - 1) * step;
        slide(slot * (opt + gap), delay);
        go(opacity, 1, { duration: 0.18, delay });
      }
    } else if (phase === "closing") {
      if (slot === 0) {
        settle(false, (count - 1) * step + shrink).then(onSettled);
      } else {
        const delay = (count - 1 - slot) * step;
        slide(0, delay, 300, 30);
        go(opacity, 0, { duration: 0.16, delay: delay + (reduce ? 0 : 0.14) });
      }
    } else if (phase === "picking") {
      if (status === pick) {
        slide(0, reduce ? 0 : 0.14, 240, 28)
          .then(() => settle(false, 0))
          .then(onSettled);
      } else {
        go(scale, 0.2, { duration: 0.22, ease: EASE });
        go(opacity, 0, { duration: 0.2, ease: EASE });
      }
    } else if (phase === "landed" && status === pick) {
      go(opacity, 0, { duration: 0.28, ease: EASE });
    }
    return () => runs.forEach((run) => run.stop());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  return (
    <motion.button
      ref={ref}
      type="button"
      role="menuitemradio"
      aria-checked={slot === 0}
      aria-label={STATUS[status].label}
      tabIndex={-1}
      onClick={() => phase === "open" && onPick(status)}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={(event) => setHover(event.currentTarget.matches(":focus-visible"))}
      onBlur={() => setHover(false)}
      style={{
        x,
        y,
        scale,
        opacity,
        width: opt,
        height: opt,
        marginLeft: -opt / 2,
        marginTop: -opt / 2,
        zIndex: status === pick ? count + 1 : count - slot,
      }}
      className="pointer-events-auto absolute top-1/2 left-1/2 cursor-pointer rounded-full outline-hidden focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand"
    >
      <motion.span
        whileHover={reduce || phase !== "open" ? undefined : { scale: 1.1 }}
        whileTap={reduce || phase !== "open" ? undefined : { scale: 0.9 }}
        transition={{ type: "spring", stiffness: 500, damping: 22 }}
        className="block size-full rounded-full shadow-[0_4px_12px_-4px_rgba(0,0,0,0.3)]"
      >
        <StatusFace status={status} reduce={reduce} idle={false} />
      </motion.span>
      <Hint show={hover && phase === "open"}>{STATUS[status].label}</Hint>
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
  const [menu, setMenu] = useState<{
    phase: Phase;
    pick?: AvatarStatus;
    width: number;
    path: Path;
    origin: [number, number];
  } | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  // the dot sits exactly on the frame at the bottom right diagonal
  const [cx, cy] = rim(shape, 1, DIAGONAL);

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
      }, reduce ? 0 : 300);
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

  const { dot, opt, gap, pad } = measure(menu?.width ?? 0);
  const list = [status, ...ORDER.filter((option) => option !== status)];

  return (
    <>
      {menu && (
        <div role="menu" aria-label="Set status" onKeyDown={keys} className="pointer-events-none absolute inset-0 z-20">
          <Track path={menu.path} phase={menu.phase} reach={(list.length - 1) * (opt + gap)} thickness={opt + pad * 2} count={list.length} reduce={reduce} />
          {list.map((option, slot) => (
            <StatusOption
              key={option}
              status={option}
              slot={slot}
              count={list.length}
              phase={menu.phase}
              pick={menu.pick}
              path={menu.path}
              origin={menu.origin}
              dot={dot}
              opt={opt}
              gap={gap}
              reduce={reduce}
              onPick={(pick) => setMenu({ ...menu, phase: "picking", pick })}
              onSettled={settled}
            />
          ))}
        </div>
      )}
      <motion.span
        initial={reduce ? { opacity: 0 } : { scale: 0 }}
        animate={{ scale: 1, opacity: menu && menu.phase !== "landed" ? 0 : 1 }}
        exit={reduce ? { opacity: 0 } : { scale: 0 }}
        whileHover={onChange && !reduce && !menu ? { scale: 1.15 } : undefined}
        whileTap={onChange && !reduce ? { scale: 0.85 } : undefined}
        transition={reduce ? { duration: 0.15 } : { type: "spring", stiffness: 520, damping: 24, opacity: { duration: 0.12 } }}
        onPointerEnter={() => setHover(true)}
        onPointerLeave={() => setHover(false)}
        style={{ left: `${50 + cx * 100}%`, top: `${50 + cy * 100}%` }}
        className="absolute z-10 size-[30%] min-h-2.5 min-w-2.5 -translate-1/2"
      >
        <StatusFace status={status} reduce={reduce} />
        {onChange && (
          <button
            ref={trigger}
            type="button"
            aria-label={`Status: ${STATUS[status].label}. Change status`}
            aria-haspopup="menu"
            aria-expanded={!!menu}
            onFocus={(event) => setHover(event.currentTarget.matches(":focus-visible"))}
            onBlur={() => setHover(false)}
            onClick={() => {
              if (menu) return close();
              const box = root.current?.offsetWidth ?? 64;
              setMenu({
                phase: "open",
                width: box,
                path: trace(shape, box, measure(box).offset),
                origin: rim(shape, box, DIAGONAL),
              });
              onOpenChange(true);
            }}
            className="absolute -inset-1.5 cursor-pointer rounded-full outline-hidden focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-brand"
          />
        )}
        <Hint show={hover && !menu} below>
          {STATUS[status].label}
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
