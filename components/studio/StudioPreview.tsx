"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, type Transition } from "motion/react";
import { ChevronLeft, ChevronRight, Monitor, RotateCcw, Smartphone, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { screenName } from "@/components/studio/catalog";
import { Live, Surface, placeAt } from "@/components/studio/live";
import { BACK, reverse, type StudioEasing, type StudioItem, type StudioLink, type StudioSection, type StudioTransition } from "@/lib/studio";

export type Move = { transition: StudioTransition; duration: number; easing: StudioEasing };

const INSTANT: Move = { transition: "instant", duration: 0, easing: "linear" };
const STEP: Move = { transition: "dissolve", duration: 300, easing: "ease-out" };

const EASE: Record<StudioEasing, Transition> = {
  "ease-out": { ease: [0.16, 1, 0.3, 1] },
  "ease-in-out": { ease: [0.83, 0, 0.17, 1] },
  linear: { ease: "linear" },
  spring: { type: "spring", bounce: 0.25 },
};

export const timing = (m: Move): Transition =>
  m.transition === "instant" ? { duration: 0 } : { ...EASE[m.easing], duration: m.duration / 1000 };

const OFF: Partial<Record<StudioTransition, { x?: string; y?: string }>> = {
  "slide-left": { x: "100%" },
  "slide-right": { x: "-100%" },
  "slide-up": { y: "100%" },
  "slide-down": { y: "-100%" },
  "push-left": { x: "100%" },
  "push-right": { x: "-100%" },
};

// variants take the move as `custom`, so the screen leaving animates with the move that replaced it
export const SCREEN = {
  enter: ({ transition: t }: Move) =>
    OFF[t]
      ? { ...OFF[t], opacity: 1, scale: 1 }
      : { opacity: 0, x: 0, y: 0, scale: t === "zoom-in" ? 0.6 : t === "zoom-out" ? 1.4 : t === "fly-through" ? 0.9 : 1 },
  center: (m: Move) => ({ opacity: 1, x: 0, y: 0, scale: 1, zIndex: 1, transition: timing(m) }),
  exit: (m: Move) => {
    const t = m.transition;
    const out =
      t === "push-left"
        ? { x: "-100%" }
        : t === "push-right"
          ? { x: "100%" }
          : t.startsWith("slide")
            ? { opacity: 1 }
            : { opacity: 0, scale: t === "zoom-in" || t === "fly-through" ? 1.4 : t === "zoom-out" ? 0.6 : 1 };
    return { ...out, zIndex: 0, transition: timing(m) };
  },
};

const PILL_BUTTON =
  "grid size-8 cursor-pointer place-items-center rounded-full text-muted-foreground outline-none transition-[color,background-color,transform] duration-150 hover:text-foreground focus-visible:ring-1 focus-visible:ring-brand/60 active:scale-95 aria-pressed:bg-foreground/[0.07] aria-pressed:text-foreground disabled:pointer-events-none disabled:opacity-30";

const PILL = "flex items-center gap-1 rounded-full bg-popover/90 p-1 shadow-lg backdrop-blur";

function Screen({
  section,
  flash,
  onFire,
  onMiss,
}: {
  section: StudioSection;
  flash: boolean;
  onFire: (source: StudioItem, event: string) => void;
  onMiss: () => void;
}) {
  return (
    <div
      className="absolute inset-0"
      onClick={(e) => e.target instanceof Element && !e.target.closest("[data-hotspot]") && onMiss()}
    >
      <Surface section={section} onEvent={(event) => onFire(section, event)} className="size-full">
        {section.elements.map((el) => (
          <div
            key={el.id}
            data-hotspot=""
            style={placeAt(el)}
            onClick={() => onFire(el, "tap")}
            className={cn(
              "absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-2xl outline-offset-8 transition-[outline-color] duration-300",
              flash && el.links.length ? "outline-2 outline-brand/70" : "outline-2 outline-transparent",
            )}
          >
            <Live item={el} onEvent={(event) => onFire(el, event)} />
          </div>
        ))}
      </Surface>
    </div>
  );
}

export default function StudioPreview({
  sections,
  start,
  onOpenChange,
}: {
  sections: StudioSection[];
  start?: string;
  onOpenChange: (open: boolean) => void;
}) {
  const reduced = useReducedMotion();
  const [phone, setPhone] = useState(false);
  const [flash, setFlash] = useState(false);
  const first = sections.find((s) => s.id === start) ?? sections[0];
  const [stack, setStack] = useState([{ id: first.id, move: INSTANT }]);
  const [move, setMove] = useState(INSTANT);
  const timers = useRef<number[]>([]);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const current = sections.find((s) => s.id === stack.at(-1)?.id) ?? first;
  const index = sections.indexOf(current);

  const show = (m: Move) => setMove(reduced && m.transition !== "instant" ? { ...STEP, duration: 200 } : m);

  const go = (link: Pick<StudioLink, "to"> & Move) => {
    if (link.to === BACK) {
      if (stack.length < 2) return;
      const last = stack.at(-1)!.move;
      show({ ...last, transition: reverse(last.transition) });
      setStack(stack.slice(0, -1));
      return;
    }
    if (!sections.some((s) => s.id === link.to)) return;
    show(link);
    setStack([...stack, { id: link.to, move: link }]);
  };

  const run = (link: StudioLink) => timers.current.push(window.setTimeout(() => go(link), link.delay));

  const fire = (source: StudioItem, event: string) => {
    const link = source.links.find((l) => l.trigger === event);
    if (link) run(link);
  };

  // leaving a screen cancels whatever it had scheduled, then the new one starts its own timers
  useEffect(() => {
    current.links.filter((l) => l.trigger === "after-delay").forEach(run);
    const pending = timers.current;
    return () => {
      pending.forEach(clearTimeout);
      timers.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new screen restarts its timers
  }, [current.id, stack.length]);

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(false), 700);
    return () => clearTimeout(t);
  }, [flash]);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      // escape inside the hero's 3d view leaves that view, not the preview
      if (e.key === "Escape" && !panelRef.current?.querySelector("[data-lifted]")) onOpenChange(false);
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onOpenChange]);

  const step = (by: number) => {
    const next = sections[index + by];
    if (next) go({ to: next.id, ...STEP });
  };

  return (
    <motion.div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-label="Prototype preview"
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className={cn("fixed inset-0 z-[70] grid place-items-center", phone ? "bg-card" : "bg-background")}
    >
      {/* shortcut: the phone frame narrows the screen but media queries still see the real window, move to an iframe when that matters */}
      <div
        className={cn(
          "relative overflow-hidden bg-background",
          phone ? "h-[min(844px,calc(100svh-9rem))] w-[390px] max-w-full rounded-[45px] shadow-xl ring-1 ring-foreground/10" : "size-full",
        )}
      >
        <AnimatePresence initial={false} custom={move}>
          <motion.div
            key={`${current.id}-${stack.length}`}
            custom={move}
            variants={SCREEN}
            initial="enter"
            animate="center"
            exit="exit"
            className="absolute inset-0"
          >
            <Screen section={current} flash={flash} onFire={fire} onMiss={() => setFlash(true)} />
          </motion.div>
        </AnimatePresence>
      </div>

      <div className={cn(PILL, "fixed top-4 right-4 z-30")}>
        <button type="button" aria-pressed={!phone} aria-label="Desktop" onClick={() => setPhone(false)} className={PILL_BUTTON}>
          <Monitor className="size-4" />
        </button>
        <button type="button" aria-pressed={phone} aria-label="Phone" onClick={() => setPhone(true)} className={PILL_BUTTON}>
          <Smartphone className="size-4" />
        </button>
        <span className="mx-0.5 h-4 w-px bg-foreground/10" />
        <button ref={closeRef} type="button" aria-label="Close preview" onClick={() => onOpenChange(false)} className={PILL_BUTTON}>
          <X className="size-4" />
        </button>
      </div>

      <div className={cn(PILL, "fixed bottom-4 left-1/2 z-30 -translate-x-1/2")}>
        <button
          type="button"
          aria-label="Restart"
          disabled={stack.length < 2}
          onClick={() => {
            show(STEP);
            setStack([{ id: first.id, move: STEP }]);
          }}
          className={PILL_BUTTON}
        >
          <RotateCcw className="size-3.5" />
        </button>
        <button type="button" aria-label="Previous screen" disabled={index <= 0} onClick={() => step(-1)} className={PILL_BUTTON}>
          <ChevronLeft className="size-4" />
        </button>
        <span className="min-w-28 px-1 text-center text-xs font-semibold tabular-nums" aria-live="polite">
          {screenName(current, sections)}
          <span className="ml-1.5 font-medium text-muted-foreground">
            {index + 1}/{sections.length}
          </span>
        </span>
        <button
          type="button"
          aria-label="Next screen"
          disabled={index >= sections.length - 1}
          onClick={() => step(1)}
          className={PILL_BUTTON}
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </motion.div>
  );
}
