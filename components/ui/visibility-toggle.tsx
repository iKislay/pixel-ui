"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  useVelocity,
  type MotionValue,
} from "motion/react";
import { cn } from "@/lib/utils";

export type Visibility = "private" | "team" | "link" | "public";

export type VisibilityOption = {
  value: Visibility | (string & {});
  label?: string;
  color?: string;
  hint?: string;
  icon?: ReactNode;
};

export type VisibilityToggleProps = Omit<
  ComponentProps<typeof motion.button>,
  "value" | "defaultValue" | "onChange" | "children"
> & {
  value?: VisibilityOption["value"];
  defaultValue?: VisibilityOption["value"];
  options?: (Visibility | VisibilityOption)[];
  size?: "sm" | "md" | "lg";
  wheel?: boolean;
  onChange?: (value: VisibilityOption["value"]) => void;
};

const PRESETS: Record<Visibility, Required<Omit<VisibilityOption, "value" | "icon">>> = {
  private: { label: "Private", color: "var(--muted-foreground)", hint: "Only you can see it." },
  team: { label: "Team", color: "#8b5cf6", hint: "Everyone on your team can see it." },
  link: { label: "Anyone with link", color: "#f59e0b", hint: "Anyone who has the link can see it." },
  public: { label: "Public", color: "#10b981", hint: "Anyone on the web can see it." },
};

const SIZES = {
  sm: { h: 28, icon: 14, cls: "gap-1.5 px-2.5 text-xs" },
  md: { h: 36, icon: 16, cls: "gap-2 px-3.5 text-sm" },
  lg: { h: 44, icon: 18, cls: "gap-2.5 px-4 text-base" },
};

// each row sits 30 degrees further round the drum
const STEP = Math.PI / 6;
const ROLL = { type: "spring", stiffness: 420, damping: 32 } as const;
const POP = { type: "spring", stiffness: 600, damping: 16 } as const;
const BOX = { transformBox: "fill-box", originX: 0.5, originY: 0.5 } as const;

const mod = (k: number, n: number) => ((k % n) + n) % n;

const resolve = (o: Visibility | VisibilityOption) => {
  const option = typeof o === "string" ? { value: o } : o;
  const preset = PRESETS[option.value as Visibility];
  return {
    ...option,
    label: option.label ?? preset?.label ?? option.value,
    color: option.color ?? preset?.color ?? "var(--muted-foreground)",
    hint: option.hint ?? preset?.hint,
  };
};

type Resolved = ReturnType<typeof resolve>;

export function VisibilityToggle({
  value,
  defaultValue,
  options = ["private", "team", "link", "public"],
  size = "md",
  wheel = true,
  disabled,
  onChange,
  className,
  style,
  ...props
}: VisibilityToggleProps) {
  const opts = options.map(resolve);
  const n = opts.length;
  const indexOf = (v?: string) => Math.max(0, opts.findIndex((o) => o.value === v));
  const reduce = useReducedMotion();
  const { h, icon, cls } = SIZES[size];
  const radius = h / 2 / Math.tan(STEP / 2);

  const [inner, setInner] = useState(defaultValue ?? opts[0].value);
  const current = value ?? inner;
  const pos = useMotionValue(indexOf(current));
  const peek = useMotionValue(0);
  const target = useRef(indexOf(current));
  const [center, setCenter] = useState(() => indexOf(current));
  const [armed, setArmed] = useState(false);
  const widths = useRef<number[]>([]);
  const width = useMotionValue<number | "auto">("auto");
  const ref = useRef<HTMLButtonElement>(null);
  const measure = useRef<HTMLSpanElement>(null);
  const drag = useRef<{ y: number; from: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  const hovered = useRef(false);
  const smear = useRef<SVGFEGaussianBlurElement>(null);
  const blurId = `vt-blur-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const speed = useVelocity(pos);

  // vertical-only blur, so fast rolls streak along the direction of travel
  useMotionValueEvent(speed, "change", (v) => {
    smear.current?.setAttribute("stdDeviation", `0 ${Math.min(Math.abs(v) * h * 0.012, 4).toFixed(2)}`);
  });

  // the pill widens for a label before it reaches the middle and narrows only once it has left
  const fit = (p: number) => {
    const w = widths.current;
    if (!w.length) return;
    const c = Math.round(p);
    const reach = (k: number) => w[mod(k, n)] * Math.min(1, Math.max(0, (1 - Math.abs(k - p)) / 0.5));
    width.set(Math.max(reach(c - 1), reach(c), reach(c + 1)));
  };

  useMotionValueEvent(pos, "change", (p) => {
    setCenter(Math.round(p));
    fit(p);
  });

  const roll = (k: number) => {
    target.current = k;
    if (reduce) pos.set(k);
    else animate(pos, k, ROLL);
  };

  const commit = (k: number) => {
    setArmed(true);
    roll(k);
    const next = opts[mod(k, n)].value;
    if (next === current) return;
    if (value === undefined) setInner(next);
    onChange?.(next);
  };

  const step = (dir: number) => commit(target.current + dir);
  const stepRef = useRef(step);
  useLayoutEffect(() => {
    stepRef.current = step;
  });

  // a value set from outside rolls the short way round to it
  useEffect(() => {
    const k = target.current;
    const to = indexOf(current);
    if (mod(k, n) === to) return;
    const base = k - mod(k, n) + to;
    roll([base - n, base, base + n].reduce((a, b) => (Math.abs(b - k) < Math.abs(a - k) ? b : a)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, n]);

  useLayoutEffect(() => {
    const el = measure.current;
    if (!el) return;
    const read = () => {
      widths.current = Array.from(el.children, (c) => (c as HTMLElement).offsetWidth);
      fit(pos.get());
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, n]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !wheel || disabled) return;
    let sum = 0;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      sum += Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(sum) < 40) return;
      stepRef.current(Math.sign(sum));
      sum = 0;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [wheel, disabled]);

  const setPeek = (on: boolean) => {
    if (reduce) peek.set(on ? 0.5 : 0);
    else animate(peek, on ? 0.5 : 0, { duration: 0.2 });
  };

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    drag.current = { y: e.clientY, from: target.current, moved: false };
    // synthetic presses from recordings have no real pointer to capture
    if (e.isTrusted) e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.abs(dy) < 4) return;
    if (!d.moved) {
      d.moved = true;
      setArmed(true);
      setPeek(true);
    }
    pos.stop();
    pos.set(d.from - dy / h);
  };

  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    dragged.current = true;
    if (!hovered.current) setPeek(false);
    commit(Math.round(pos.get()));
  };

  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    step(e.shiftKey ? -1 : 1);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const dir = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    step(dir);
  };

  const shown = opts[mod(center, n)];
  const selected = opts[indexOf(current)];

  return (
    <motion.button
      ref={ref}
      type="button"
      data-slot="visibility-toggle"
      data-value={selected.value}
      disabled={disabled}
      aria-label={`Visibility: ${selected.label}`}
      aria-description={selected.hint}
      whileTap={reduce || disabled ? undefined : { scale: 0.96 }}
      onClick={onClick}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse") return;
        hovered.current = true;
        setPeek(true);
      }}
      onPointerLeave={() => {
        hovered.current = false;
        if (!drag.current?.moved) setPeek(false);
      }}
      className={cn(
        "relative inline-flex shrink-0 cursor-pointer touch-pan-x select-none items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--tone)_14%,transparent)] font-medium text-foreground shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--tone)_30%,transparent)] outline-none transition-[background-color,box-shadow] duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      // motion mangles color-mix in style, so the tone goes through a variable
      style={{ height: h, width, "--tone": shown.color, ...style } as VisibilityToggleProps["style"]}
      {...props}
    >
      <svg aria-hidden className="pointer-events-none absolute size-0">
        <filter id={blurId} x="-10%" y="-60%" width="120%" height="220%">
          <feGaussianBlur ref={smear} stdDeviation="0 0" />
        </filter>
      </svg>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 [transform-style:preserve-3d]"
        style={{ perspective: radius * 2.6 }}
      >
        {[-2, -1, 0, 1, 2].map((o) => (
          <Row
            key={center + o}
            k={center + o}
            pos={pos}
            peek={peek}
            speed={reduce ? undefined : speed}
            blurId={blurId}
            radius={radius}
            option={opts[mod(center + o, n)]}
            play={armed && o === 0 && !reduce}
            icon={icon}
            cls={cls}
          />
        ))}
      </span>
      {/* shades the top and bottom of the pill so it reads as the face of a cylinder */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-full bg-[linear-gradient(to_bottom,rgb(0_0_0/0.16),transparent_38%,transparent_62%,rgb(0_0_0/0.16))]"
      />
      <span aria-hidden ref={measure} className="pointer-events-none invisible absolute left-0 top-0 flex">
        {opts.map((o) => (
          <span key={o.value} className={cn("flex shrink-0 items-center whitespace-nowrap", cls)}>
            <span style={{ width: icon, height: icon }} />
            {o.label}
          </span>
        ))}
      </span>
      <span className="sr-only" aria-live="polite">
        {selected.label}
      </span>
    </motion.button>
  );
}

function Row({
  k,
  pos,
  peek,
  speed,
  blurId,
  radius,
  option,
  play,
  icon,
  cls,
}: {
  k: number;
  pos: MotionValue<number>;
  peek: MotionValue<number>;
  speed?: MotionValue<number>;
  blurId: string;
  radius: number;
  option: Resolved;
  play: boolean;
  icon: number;
  cls: string;
}) {
  const transform = useTransform(pos, (p) => {
    const a = (k - p) * STEP;
    return `translate3d(0, ${radius * Math.sin(a)}px, ${radius * (Math.cos(a) - 1)}px) rotateX(${-a}rad)`;
  });
  const opacity = useTransform([pos, peek], ([p, s]: number[]) => {
    const d = Math.abs(k - p);
    return d < 1 ? 1 - (1 - s) * d : s * Math.max(0, 1 - (d - 1) / 1.3);
  });
  // rows soften as they turn away, and pick up the shared streak only while the drum moves
  const filter = useTransform(speed ? [pos, speed] : [pos], ([p, v = 0]: number[]) => {
    const depth = Math.min(Math.abs(k - p), 2) * 0.9;
    const moving = Math.abs(v) > 0.05;
    if (depth < 0.05 && !moving) return "none";
    return `blur(${speed ? depth.toFixed(2) : 0}px)${moving ? ` url(#${blurId})` : ""}`;
  });

  return (
    <motion.span
      className={cn("absolute inset-0 flex items-center justify-center whitespace-nowrap [backface-visibility:hidden]", cls)}
      style={{ transform, opacity, filter }}
    >
      <span className="flex shrink-0 items-center justify-center" style={{ width: icon, height: icon, color: option.color }}>
        <Icon key={String(play)} option={option} play={play} size={icon} />
      </span>
      {option.label}
    </motion.span>
  );
}

function Icon({ option, play, size }: { option: Resolved; play: boolean; size: number }) {
  if (option.icon || !(option.value in PRESETS)) {
    return (
      <motion.span className="flex" initial={play ? { scale: 0.4, opacity: 0 } : false} animate={{ scale: 1, opacity: 1 }} transition={POP}>
        {option.icon}
      </motion.span>
    );
  }

  const from = <T,>(v: T) => (play ? v : false);

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="overflow-visible">
      {option.value === "private" && (
        <>
          {/* the shackle drops shut, the body takes the knock, then the keyhole appears */}
          <motion.path d="M8 11V7a4 4 0 0 1 8 0v4" initial={from({ y: -4 })} animate={{ y: 0 }} transition={{ ...POP, stiffness: 800, damping: 14 }} />
          <motion.rect
            x="5"
            y="11"
            width="14"
            height="10"
            rx="2"
            style={{ ...BOX, originY: 1 }}
            animate={play ? { scaleY: [1, 0.84, 1], scaleX: [1, 1.06, 1] } : undefined}
            transition={{ duration: 0.28, delay: 0.1 }}
          />
          <motion.circle cx="12" cy="16" r="1" fill="currentColor" stroke="none" style={BOX} initial={from({ scale: 0 })} animate={{ scale: 1 }} transition={{ ...POP, delay: 0.24 }} />
        </>
      )}
      {option.value === "team" && (
        <>
          {/* one person pops up, then a teammate steps in beside them */}
          <motion.g style={{ ...BOX, originY: 1 }} initial={from({ scale: 0.4, opacity: 0 })} animate={{ scale: 1, opacity: 1 }} transition={POP}>
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
          </motion.g>
          <motion.g initial={from({ x: -6, opacity: 0 })} animate={{ x: 0, opacity: 1 }} transition={{ ...POP, delay: 0.14 }}>
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </motion.g>
        </>
      )}
      {option.value === "link" && (
        <motion.g style={BOX} initial={from({ rotate: -25 })} animate={{ rotate: 0 }} transition={{ ...POP, delay: 0.12 }}>
          {/* two halves snap together, then the chain settles with a twist */}
          <motion.path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" initial={from({ x: 4, y: -4 })} animate={{ x: 0, y: 0 }} transition={{ ...POP, stiffness: 900, damping: 22 }} />
          <motion.path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" initial={from({ x: -4, y: 4 })} animate={{ x: 0, y: 0 }} transition={{ ...POP, stiffness: 900, damping: 22 }} />
        </motion.g>
      )}
      {option.value === "public" && (
        <>
          {/* the globe spins once and the equator draws round it */}
          <circle cx="12" cy="12" r="10" />
          <motion.ellipse cx="12" cy="12" ry="10" initial={{ rx: 4.5 }} animate={play ? { rx: [10, 0.5, 4.5] } : undefined} transition={{ duration: 0.6, ease: "easeOut" }} />
          <motion.path d="M2 12h20" initial={from({ pathLength: 0 })} animate={{ pathLength: 1 }} transition={{ duration: 0.4, delay: 0.15, ease: "easeOut" }} />
        </>
      )}
    </svg>
  );
}
