"use client";

import { createContext, useContext, useEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion, type Transition as Timing } from "motion/react";
import { ArrowLeft, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { play } from "@/components/studio/sound";
import { theme } from "@/components/studio/theme";
import { NodeView, ViewProvider, type ChromeProps } from "@/components/studio/view";
import { actionOf, BACK, twoWay, type Easing, type Interaction, type Transition } from "@/lib/design/interaction";
import { find, resolved, type Node } from "@/lib/design/node";
import { isPart } from "@/lib/design/registry";
import type { Size } from "@/lib/design/responsive";

// back plays the move that led here in reverse: the page leaving retraces its entrance
export type Move = { transition: Transition; duration: number; easing: Easing; back?: boolean };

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

const enter = ({ transition: t }: Move) =>
  OFF[t]
    ? { ...OFF[t], opacity: 1, scale: 1 }
    : { opacity: 0, x: 0, y: 0, scale: t === "zoom-in" ? 0.6 : t === "zoom-out" ? 1.4 : t === "fly-through" ? 0.9 : 1 };

// a page with another on top of it stays mounted underneath, so going back finds it as it was; content-visibility pauses its scenes
const covered = (m: Move) => {
  const t = m.transition;
  const out =
    t === "push-left"
      ? { x: "-100%" }
      : t === "push-right"
        ? { x: "100%" }
        : t.startsWith("slide")
          ? { opacity: 1 }
          : { opacity: 0, scale: t === "zoom-in" || t === "fly-through" ? 1.4 : t === "zoom-out" ? 0.6 : 1 };
  return { ...out, zIndex: 0, transition: timing(m), transitionEnd: { visibility: "hidden", contentVisibility: "hidden" } };
};

// variants take the move as `custom`, so the page leaving animates with the move that replaced it
export const SCREEN = {
  enter,
  center: (m: Move) => ({ opacity: 1, x: 0, y: 0, scale: 1, zIndex: 1, visibility: "visible", contentVisibility: "visible", transition: timing(m) }),
  exit: (m: Move) => (m.back ? { ...enter(m), zIndex: 2, pointerEvents: "none", transition: timing(m) } : covered(m)),
  covered,
};

export const PILL_BUTTON =
  "grid size-8 cursor-pointer place-items-center rounded-full text-muted-foreground outline-none transition-[color,background-color,transform] duration-150 hover:text-foreground focus-visible:ring-1 focus-visible:ring-brand/60 active:scale-95 aria-pressed:bg-foreground/[0.07] aria-pressed:text-foreground disabled:pointer-events-none disabled:opacity-30";

export const PILL = "flex items-center gap-1 rounded-full bg-popover/90 p-1 shadow-lg backdrop-blur";

type PlayState = { flash: boolean; fire: (node: Node, event: string) => void; shown: (node: Node) => boolean };
// how many pages of the history stay alive, so stepping around cannot pile up live 3d scenes
const KEEP = 3;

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
        if (!isPart(def.level)) return;
        e.stopPropagation();
        p.fire(node, "tap");
      }}
      className={cn(
        className,
        "outline-2 transition-[outline-color,opacity,scale] duration-300",
        !shown && "pointer-events-none scale-95 opacity-0",
        isPart(def.level) ? "rounded-xl outline-offset-4" : "-outline-offset-2",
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

// a whole site played full screen at whatever size the window is
export default function StudioPlayer({
  root,
  start,
  size,
  onClose,
  remix,
}: {
  root: Node;
  start?: string;
  size: Size;
  onClose?: () => void;
  remix?: string;
}) {
  const reduced = useReducedMotion();
  const pages = root.slots.pages ?? [];
  const first = pages.find((p) => p.id === start) ?? pages[0];
  const look = theme(root);
  const [flash, setFlash] = useState(false);
  const [stack, setStack] = useState([{ id: first.id, move: INSTANT, returns: false, key: 0 }]);
  const keys = useRef(1);
  const [move, setMove] = useState(INSTANT);
  // a page shown on top of the current one, closed by close, back or a click outside it
  const [overlay, setOverlay] = useState<string | null>(null);
  // elements shown or hidden by an interaction, over what they start as
  const [visible, setVisible] = useState<Record<string, boolean>>({});
  const timers = useRef<number[]>([]);
  const lastWheel = useRef(0);
  const pull = useRef(0);
  const touchY = useRef<number | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const current = pages.find((p) => p.id === stack.at(-1)?.id) ?? first;
  // reached by a two way link, so the visitor can always get back the way they came
  const returns = !overlay && !!stack.at(-1)?.returns;
  const index = pages.indexOf(current);

  const show = (m: Move) => setMove(reduced && m.transition !== "instant" ? { ...STEP, duration: 200, back: m.back } : m);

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
    go(link, twoWay(link));
  };

  const go = (link: Pick<Interaction, "to"> & Move, returns = false) => {
    setVisible({});
    if (link.to === BACK) {
      if (stack.length < 2) return;
      show({ ...stack.at(-1)!.move, back: true });
      setStack(stack.slice(0, -1));
      return;
    }
    if (!pages.some((p) => p.id === link.to)) return;
    show(link);
    setStack([...stack, { id: link.to, move: link, returns, key: keys.current++ }]);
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
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName));
      if (returns && !typing && (e.key === "Backspace" || (e.altKey && e.key === "ArrowLeft"))) {
        e.preventDefault();
        return go({ to: BACK, ...INSTANT });
      }
      if (e.key !== "Escape") return;
      // escape inside the hero's 3d view leaves that view, then an overlay, then the preview
      if (panelRef.current?.querySelector("[data-top] [data-lifted]")) return;
      if (overlay) setOverlay(null);
      else onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- go reads the latest stack on each render
  }, [overlay, onClose, returns, stack]);

  const step = (by: number) => {
    const next = pages[index + by];
    if (next) go({ to: next.id, ...STEP });
  };

  return (
    <div
      ref={panelRef}
      data-scheme={look["data-scheme"]}
      style={{ ...look.style, "--screen": "100svh" } as CSSProperties}
      className="relative h-svh w-full overflow-hidden bg-background text-foreground"
    >
      <Play.Provider value={{ flash, fire, shown }}>
        <ViewProvider value={{ Chrome: PlayChrome, fire, size }}>
          <AnimatePresence initial={false} custom={move}>
            {stack.map((entry, i) => {
              if (i < stack.length - KEEP) return null;
              const top = i === stack.length - 1;
              return (
                <motion.div
                  key={entry.key}
                  custom={move}
                  variants={SCREEN}
                  initial="enter"
                  animate={top ? "center" : "covered"}
                  exit="exit"
                  inert={!top}
                  data-top={top || undefined}
                  onClick={(e) => e.target instanceof Element && !e.target.closest("[data-hotspot]") && setFlash(true)}
                  onWheel={(e) => {
                    // a fresh upward gesture at the top goes back, or a long steady pull, so a scroll that just reached the top cannot
                    const fresh = e.timeStamp - lastWheel.current > 250;
                    lastWheel.current = e.timeStamp;
                    const atTop = e.deltaY < 0 && !e.defaultPrevented && e.currentTarget.scrollTop <= 0;
                    pull.current = atTop ? pull.current - e.deltaY : 0;
                    if (atTop && (fresh || pull.current > 400) && entry.returns) {
                      pull.current = 0;
                      go({ to: BACK, ...INSTANT });
                    }
                  }}
                  // on touch, pulling down from the top of the page goes back, like the wheel does
                  onTouchStart={(e) => (touchY.current = e.currentTarget.scrollTop <= 0 ? e.touches[0].clientY : null)}
                  onTouchEnd={(e) => {
                    const from = touchY.current;
                    touchY.current = null;
                    if (from !== null && entry.returns && top && e.changedTouches[0].clientY - from > 90) go({ to: BACK, ...INSTANT });
                  }}
                  className="no-scrollbar absolute inset-0 overflow-y-auto"
                >
                  <NodeView node={pages.find((p) => p.id === entry.id) ?? first} />
                </motion.div>
              );
            })}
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

      <div className={cn(PILL, "absolute bottom-4 left-1/2 z-30 -translate-x-1/2")}>
        {returns && (
          <button
            type="button"
            aria-label="Back (Backspace)"
            title="Back (Backspace)"
            onClick={() => go({ to: BACK, ...INSTANT })}
            className={cn(PILL_BUTTON, "flex w-auto items-center gap-1 px-2.5 text-xs font-semibold text-foreground")}
          >
            <ArrowLeft className="size-3.5" />
            Back
          </button>
        )}
        <button
          type="button"
          aria-label="Restart"
          disabled={stack.length < 2}
          onClick={() => {
            show(STEP);
            setStack([{ id: first.id, move: STEP, returns: false, key: keys.current++ }]);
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
        {remix && (
          <a
            href={remix}
            className="rounded-full bg-foreground px-3 py-1.5 text-xs font-semibold text-background outline-none transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:ring-brand/60"
          >
            Remix in Studio
          </a>
        )}
      </div>
    </div>
  );
}
