"use client";

import { createContext, useContext, useEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion, type Transition as Timing } from "motion/react";
import { ChevronLeft, ChevronRight, Monitor, RotateCcw, Smartphone, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { play } from "@/components/studio/sound";
import { theme } from "@/components/studio/theme";
import { NodeView, ViewProvider, type ChromeProps } from "@/components/studio/view";
import { actionOf, BACK, reverse, type Easing, type Interaction, type Transition } from "@/lib/design/interaction";
import { find, resolved, type Node } from "@/lib/design/node";

export type Move = { transition: Transition; duration: number; easing: Easing };

const INSTANT: Move = { transition: "instant", duration: 0, easing: "linear" };
const STEP: Move = { transition: "dissolve", duration: 300, easing: "ease-out" };

const EASE: Record<Easing, Timing> = {
  "ease-out": { ease: [0.16, 1, 0.3, 1] },
  "ease-in-out": { ease: [0.83, 0, 0.17, 1] },
  linear: { ease: "linear" },
  spring: { type: "spring", bounce: 0.25 },
};

const timing = (m: Move): Timing => (m.transition === "instant" ? { duration: 0 } : { ...EASE[m.easing], duration: m.duration / 1000 });

const OFF: Partial<Record<Transition, { x?: string; y?: string }>> = {
  "slide-left": { x: "100%" },
  "slide-right": { x: "-100%" },
  "slide-up": { y: "100%" },
  "slide-down": { y: "-100%" },
  "push-left": { x: "100%" },
  "push-right": { x: "-100%" },
};

// variants take the move as `custom`, so the page leaving animates with the move that replaced it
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

type PlayState = { flash: boolean; fire: (node: Node, event: string) => void; shown: (node: Node) => boolean };
const Play = createContext<PlayState>({ flash: false, fire: () => {}, shown: () => true });

// how a part arrives as it scrolls into view, from the same opacity, rise, blur and scale the components use
const ENTER: Record<string, { opacity: number; y?: number; scale?: number; filter?: string }> = {
  fade: { opacity: 0 },
  rise: { opacity: 0, y: 24 },
  blur: { opacity: 0, filter: "blur(8px)" },
  pop: { opacity: 0, scale: 0.92 },
};

const SHAKE = [0, -8, 8, -6, 6, -3, 0].map((x) => ({ transform: `translateX(${x}px)` }));

// in play, anything with an interaction answers a tap and lights up when the visitor clicks somewhere dead
function PlayChrome({ node, def, className, style, children }: ChromeProps) {
  const p = useContext(Play);
  const reduced = useReducedMotion();
  const hot = node.links.length > 0;
  const shown = p.shown(node);
  const enter = ENTER[String(resolved(node).enter)];
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { once: true, amount: 0.3 });
  return (
    <div
      data-play={node.id}
      data-hotspot={hot ? "" : undefined}
      aria-hidden={!shown || undefined}
      style={style}
      onClick={(e) => {
        if (def.level !== "primitive") return;
        e.stopPropagation();
        p.fire(node, "tap");
      }}
      className={cn(
        className,
        "outline-2 transition-[outline-color,opacity,scale] duration-300",
        !shown && "pointer-events-none scale-95 opacity-0",
        def.level === "primitive" ? "rounded-xl outline-offset-4" : "-outline-offset-2",
        p.flash && hot ? "outline-brand/70" : "outline-transparent",
      )}
    >
      {enter ? (
        // driven by animate, since the page transition turns off initial states inside it
        <motion.div
          ref={box}
          animate={seen ? { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" } : reduced ? { opacity: 0 } : enter}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          {children}
        </motion.div>
      ) : (
        children
      )}
    </div>
  );
}

export default function StudioPreview({ root, start, onOpenChange }: { root: Node; start?: string; onOpenChange: (open: boolean) => void }) {
  const reduced = useReducedMotion();
  const pages = root.slots.pages ?? [];
  const first = pages.find((p) => p.id === start) ?? pages[0];
  const [phone, setPhone] = useState(false);
  const look = theme(root);
  const [flash, setFlash] = useState(false);
  const [stack, setStack] = useState([{ id: first.id, move: INSTANT }]);
  const [move, setMove] = useState(INSTANT);
  // a page shown on top of the current one, closed by close, back or a click outside it
  const [overlay, setOverlay] = useState<string | null>(null);
  // elements shown or hidden by an interaction, over what they start as
  const [visible, setVisible] = useState<Record<string, boolean>>({});
  const timers = useRef<number[]>([]);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const current = pages.find((p) => p.id === stack.at(-1)?.id) ?? first;
  const index = pages.indexOf(current);

  const show = (m: Move) => setMove(reduced && m.transition !== "instant" ? { ...STEP, duration: 200 } : m);

  const shown = (node: Node) => visible[node.id] ?? !resolved(node).hidden;

  const act = (link: Interaction) => {
    const action = actionOf(link);
    const el = panelRef.current?.querySelector<HTMLElement>(`[data-play="${link.to}"]`);
    if (action === "overlay") return pages.some((p) => p.id === link.to) && setOverlay(link.to);
    if (action === "close" || (link.to === BACK && overlay)) return setOverlay(null);
    if (action === "scroll") return el?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    if (action === "shake") return !reduced && el?.animate(SHAKE, { duration: 420, easing: "ease-out" });
    if (action === "show" || action === "hide" || action === "toggle") {
      const target = find(root, link.to)?.node;
      if (!target) return;
      return setVisible((v) => ({ ...v, [link.to]: action === "toggle" ? !(v[link.to] ?? !resolved(target).hidden) : action === "show" }));
    }
    setOverlay(null);
    go(link);
  };

  const go = (link: Pick<Interaction, "to"> & Move) => {
    setVisible({});
    if (link.to === BACK) {
      if (stack.length < 2) return;
      const last = stack.at(-1)!.move;
      show({ ...last, transition: reverse(last.transition) });
      setStack(stack.slice(0, -1));
      return;
    }
    if (!pages.some((p) => p.id === link.to)) return;
    show(link);
    setStack([...stack, { id: link.to, move: link }]);
  };

  const run = (link: Interaction) => timers.current.push(window.setTimeout(() => act(link), link.delay));

  // one event can do several things at once, like shake and play a sound
  const fire = (node: Node, event: string) => {
    play(node.sounds[event]);
    node.links.filter((l) => l.trigger === event).forEach(run);
  };

  const overlayPage = pages.find((p) => p.id === overlay);

  // leaving a page cancels whatever it had scheduled, then the new one starts its own timers
  useEffect(() => {
    current.links.filter((l) => l.trigger === "after-delay").forEach(run);
    const pending = timers.current;
    return () => {
      pending.forEach(clearTimeout);
      timers.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new page restarts its timers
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
    const next = pages[index + by];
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
      {/* shortcut: the phone frame narrows the page but media queries still see the real window, move to an iframe when that matters */}
      <div
        data-scheme={look["data-scheme"]}
        style={{ ...look.style, "--screen": phone ? "min(844px, calc(100svh - 9rem))" : "100svh" } as CSSProperties}
        className={cn(
          "relative h-[var(--screen)] overflow-hidden bg-background text-foreground",
          phone ? "w-[390px] max-w-full rounded-[45px] shadow-xl ring-1 ring-foreground/10" : "w-full",
        )}
      >
        <Play.Provider value={{ flash, fire, shown }}>
          <ViewProvider value={{ Chrome: PlayChrome, fire }}>
            <AnimatePresence initial={false} custom={move}>
              <motion.div
                key={`${current.id}-${stack.length}`}
                custom={move}
                variants={SCREEN}
                initial="enter"
                animate="center"
                exit="exit"
                onClick={(e) => e.target instanceof Element && !e.target.closest("[data-hotspot]") && setFlash(true)}
                className="no-scrollbar absolute inset-0 overflow-y-auto"
              >
                <NodeView node={current} />
              </motion.div>
            </AnimatePresence>

            <AnimatePresence>
              {overlayPage && (
                <motion.div
                  key={overlayPage.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduced ? 0 : 0.2 }}
                  onClick={(e) => e.target === e.currentTarget && setOverlay(null)}
                  className="absolute inset-0 z-20 grid place-items-center bg-black/40 p-6 backdrop-blur-sm"
                >
                  <motion.div
                    role="dialog"
                    aria-label={String(overlayPage.props.name ?? "Overlay")}
                    initial={{ opacity: 0, scale: 0.96, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: 12 }}
                    transition={reduced ? { duration: 0 } : { type: "spring", bounce: 0.2, duration: 0.4 }}
                    style={{ "--screen": "min(480px, 70svh)" } as CSSProperties}
                    className="no-scrollbar relative max-h-full w-[min(640px,100%)] overflow-y-auto rounded-3xl bg-background shadow-2xl ring-1 ring-foreground/10"
                  >
                    <NodeView node={overlayPage} />
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </ViewProvider>
        </Play.Provider>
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
        <button type="button" aria-label="Previous page" disabled={index <= 0} onClick={() => step(-1)} className={PILL_BUTTON}>
          <ChevronLeft className="size-4" />
        </button>
        <span className="min-w-28 px-1 text-center text-xs font-semibold tabular-nums" aria-live="polite">
          {String(current.props.name ?? "Page")}
          <span className="ml-1.5 font-medium text-muted-foreground">
            {index + 1}/{pages.length}
          </span>
        </span>
        <button type="button" aria-label="Next page" disabled={index >= pages.length - 1} onClick={() => step(1)} className={PILL_BUTTON}>
          <ChevronRight className="size-4" />
        </button>
      </div>
    </motion.div>
  );
}
