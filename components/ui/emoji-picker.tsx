"use client";

import { useEffect, useId, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Apple, Flag, Hand, Heart, Lightbulb, PawPrint, Plane, Search, SearchX, Smile, Volleyball, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { EMOJI_CDN, Emoji } from "@/components/ui/pixel/emoji";

export type EmojiPickerFeedback = "open" | "select";

export type EmojiPickerProps = Omit<ComponentProps<"button">, "onSelect" | "children"> & {
  onSelect?: (emoji: string) => void;
  onFeedback?: (event: EmojiPickerFeedback) => void;
  children?: ReactNode;
};

type Item = { emoji: string; name: string; short: string; terms: string };
type Group = { label: string; icon: LucideIcon; items: Item[] };
type Source = { unified: string; name: string; short_names: string[]; category: string; sort_order: number; has_img_apple: boolean };

const GROUPS: [string, LucideIcon][] = [
  ["Smileys & Emotion", Smile],
  ["People & Body", Hand],
  ["Animals & Nature", PawPrint],
  ["Food & Drink", Apple],
  ["Travel & Places", Plane],
  ["Activities", Volleyball],
  ["Objects", Lightbulb],
  ["Symbols", Heart],
  ["Flags", Flag],
];

const COLS = 9;
const CELL = 36;
const PAD = 8;
const WIDTH = COLS * CELL + PAD * 2;
const HEIGHT = 384;
const OFFSET = 8;

let cache: Promise<Group[]> | undefined;

const load = () =>
  (cache ??= fetch(`${EMOJI_CDN}/emoji.json`)
    .then((res) => res.json() as Promise<Source[]>)
    .then((all) =>
      GROUPS.map(([label, icon]) => ({
        label,
        icon,
        items: all
          .filter((e) => e.category === label && e.has_img_apple)
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((e) => {
            const name = e.name.charAt(0) + e.name.slice(1).toLowerCase();
            return {
              emoji: String.fromCodePoint(...e.unified.split("-").map((hex) => parseInt(hex, 16))),
              name,
              short: e.short_names[0],
              terms: `${name} ${e.short_names.join(" ")}`.toLowerCase(),
            };
          }),
      })),
    )
    .catch((error) => {
      cache = undefined;
      throw error;
    }));

function useEmojis(open: boolean) {
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open || groups) return;
    let live = true;
    load().then(
      (data) => live && setGroups(data),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [open, groups]);

  return { groups, failed: failed && !groups };
}

function cell(item: Item) {
  return (
    <button
      key={item.emoji}
      type="button"
      tabIndex={-1}
      data-emoji={item.emoji}
      aria-label={item.name}
      className="group/cell grid h-9 w-full cursor-pointer place-items-center rounded-[10px] outline-hidden transition-colors duration-150 hover:bg-foreground/[0.07] focus-visible:bg-foreground/[0.07] focus-visible:ring-2 focus-visible:ring-brand/60"
    >
      <Emoji
        emoji={item.emoji}
        loading="lazy"
        className="block size-[26px] transition-transform duration-200 ease-[cubic-bezier(0.22,1.3,0.36,1)] group-hover/cell:scale-[1.18] group-active/cell:scale-90 motion-reduce:transition-none"
      />
    </button>
  );
}

export function EmojiPicker({ onSelect, onFeedback, className, children, "aria-label": label = "Add emoji", ...props }: EmojiPickerProps) {
  const reduce = useReducedMotion() ?? false;
  const uid = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState<{ left: number; top: number; below: boolean; origin: number } | null>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [hover, setHover] = useState<Item | null>(null);
  const { groups, failed } = useEmojis(!!spot);

  const q = query.trim().toLowerCase();
  const results = useMemo(() => (q && groups ? groups.flatMap((g) => g.items).filter((e) => e.terms.includes(q)) : null), [q, groups]);

  const close = (refocus = false) => {
    setSpot(null);
    if (refocus) trigger.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (!spot) return;
    // a touch keyboard would cover the grid, so only jump to search with a mouse
    if (matchMedia("(pointer: fine)").matches) panel.current?.querySelector("input")?.focus({ preventScroll: true });
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !trigger.current?.contains(target)) setSpot(null);
    };
    // the panel is pinned to the screen, so a scroll would leave it floating away from its button
    const onMove = (event: Event) => {
      if (!(event.target instanceof Node) || !panel.current?.contains(event.target)) setSpot(null);
    };
    document.addEventListener("pointerdown", onPointer);
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
  }, [spot]);

  const toggle = () => {
    if (spot) return close();
    const box = trigger.current!.getBoundingClientRect();
    const below = box.top < HEIGHT + OFFSET * 2 && window.innerHeight - box.bottom > box.top;
    const left = Math.min(Math.max(box.left + box.width / 2 - WIDTH / 2, 8), window.innerWidth - WIDTH - 8);
    onFeedback?.("open");
    setQuery("");
    setActive(0);
    setHover(null);
    const top = Math.min(Math.max(below ? box.bottom + OFFSET : box.top - HEIGHT - OFFSET, 8), window.innerHeight - HEIGHT - 8);
    setSpot({ left, top, below, origin: box.left + box.width / 2 - left });
  };

  const pick = (emoji: string) => {
    onFeedback?.("select");
    close(true);
    onSelect?.(emoji);
  };

  const jump = (index: number) => {
    setQuery("");
    setActive(index);
    // waits a tick so clearing a search has rendered the sections back
    setTimeout(() => {
      const section = scroller.current?.querySelector<HTMLElement>(`[data-group="${index}"]`);
      scroller.current?.scrollTo({ top: section?.offsetTop ?? 0, behavior: reduce ? "auto" : "smooth" });
    });
  };

  const track = () => {
    const box = scroller.current;
    if (!box || results) return;
    const sections = [...box.querySelectorAll<HTMLElement>("[data-group]")];
    const at = sections.findLastIndex((s) => s.offsetTop <= box.scrollTop + 8);
    setActive(Math.max(at, 0));
  };

  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      // react bubbles portal events to the trigger's parents, which may use escape too
      event.stopPropagation();
      return close(true);
    }
    if (!event.key.startsWith("Arrow")) return;
    const cells = [...(scroller.current?.querySelectorAll<HTMLElement>("button") ?? [])];
    const at = cells.indexOf(document.activeElement as HTMLElement);
    if (at < 0) {
      if (event.key === "ArrowDown" && document.activeElement?.tagName === "INPUT") {
        event.preventDefault();
        cells[0]?.focus();
      }
      return;
    }
    event.preventDefault();
    const here = cells[at].getBoundingClientRect();
    let next: HTMLElement | undefined;
    if (event.key === "ArrowRight") next = cells[at + 1];
    else if (event.key === "ArrowLeft") next = cells[at - 1];
    else {
      const down = event.key === "ArrowDown";
      // rows break at each section, so find the nearest cell in the next row by position
      const rows = cells.filter((c) => {
        const top = c.getBoundingClientRect().top;
        return down ? top > here.top + 4 : top < here.top - 4;
      });
      const row = down ? rows[0]?.getBoundingClientRect().top : rows.at(-1)?.getBoundingClientRect().top;
      next = rows
        .filter((c) => Math.abs(c.getBoundingClientRect().top - (row ?? 0)) < 4)
        .sort((a, b) => Math.abs(a.getBoundingClientRect().left - here.left) - Math.abs(b.getBoundingClientRect().left - here.left))[0];
      if (!next && !down) panel.current?.querySelector("input")?.focus();
    }
    next?.focus();
    next?.scrollIntoView({ block: "nearest" });
  };

  // hovering and scrolling re-render the panel, so the ~1900 cells must not rebuild with it
  const grid = useMemo(
    () =>
      failed ? (
        <p className="grid h-full place-items-center text-[13px] text-foreground/45">Couldn&apos;t load emoji. Try again.</p>
      ) : !groups ? (
        <p className="grid h-full place-items-center text-[13px] text-foreground/45 motion-safe:animate-pulse">Loading emoji…</p>
      ) : results ? (
        results.length ? (
          <div className="grid grid-cols-9 pt-1 pb-2">{results.map(cell)}</div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-[13px] text-foreground/45">
            <SearchX className="size-5" />
            No emoji for &ldquo;{query.trim()}&rdquo;
          </div>
        )
      ) : (
        groups.map((group, i) => (
          <section key={group.label} data-group={i} aria-label={group.label}>
            <h3 className="sticky top-0 z-10 bg-popover px-1.5 pt-2 pb-1 text-[11px] font-medium text-foreground/45">{group.label}</h3>
            <div className="grid grid-cols-9 pb-1">{group.items.map(cell)}</div>
          </section>
        ))
      ),
    [failed, groups, results, query],
  );
  const lookup = useMemo(() => new Map(groups?.flatMap((g) => g.items.map((item) => [item.emoji, item]))), [groups]);
  const at = (target: EventTarget) => (target as HTMLElement).closest<HTMLElement>("[data-emoji]")?.dataset.emoji;
  const preview = (target: EventTarget) => {
    const item = lookup.get(at(target) ?? "");
    if (item) setHover(item);
  };

  return (
    <>
      <button
        ref={trigger}
        data-slot="emoji-picker"
        data-open={spot ? "" : undefined}
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={!!spot}
        onClick={toggle}
        className={cn(
          "grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-foreground/40 outline-hidden transition-[color,background-color,scale] duration-200 hover:bg-foreground/[0.06] hover:text-foreground/70 focus-visible:ring-2 focus-visible:ring-brand/60 active:scale-90 data-open:bg-foreground/[0.06] data-open:text-foreground/70 motion-reduce:transition-none [&_svg]:size-4 [&_svg]:transition-transform [&_svg]:duration-300 [&_svg]:ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:[&_svg]:-rotate-12 hover:[&_svg]:scale-110 data-open:[&_svg]:scale-110 motion-reduce:[&_svg]:transition-none",
          className,
        )}
        {...props}
      >
        {children ?? <Smile />}
      </button>
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {spot && (
              <motion.div
                ref={panel}
                role="dialog"
                aria-label={label}
                onKeyDown={keys}
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, y: spot.below ? -10 : 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.8, y: spot.below ? -6 : 6, transition: { duration: 0.14, ease: [0.4, 0, 1, 1] } }}
                transition={reduce ? { duration: 0.15 } : { type: "spring", stiffness: 480, damping: 34 }}
                style={{ left: spot.left, top: spot.top, width: WIDTH, height: HEIGHT, transformOrigin: `${spot.origin}px ${spot.below ? "0%" : "100%"}` }}
                className="fixed z-[100] flex flex-col overflow-hidden rounded-[22px] bg-popover text-popover-foreground shadow-[0_1px_0_rgba(255,255,255,0.6)_inset,0_16px_36px_-12px_rgba(0,0,0,0.3),0_2px_6px_-2px_rgba(0,0,0,0.08),0_0_0_1px_rgba(0,0,0,0.05)] [corner-shape:squircle] dark:shadow-[0_1px_0_rgba(255,255,255,0.07)_inset,0_16px_36px_-12px_rgba(0,0,0,0.75),0_0_0_1px_rgba(255,255,255,0.08)]"
              >
                <div className="p-2 pb-1">
                  <label className="flex h-9 items-center gap-2 rounded-full bg-foreground/[0.05] px-3 text-foreground/40 ring-1 ring-inset ring-transparent transition-shadow focus-within:ring-brand/50">
                    <Search className="size-4 shrink-0" />
                    <input
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Search emoji"
                      aria-label="Search emoji"
                      className="min-w-0 flex-1 bg-transparent text-[13px] text-foreground outline-hidden placeholder:text-foreground/40"
                    />
                  </label>
                </div>
                <div role="tablist" aria-label="Categories" className="flex justify-between px-2 pb-1">
                  {GROUPS.map(([name, Icon], i) => {
                    const on = !results && active === i;
                    return (
                      <button
                        key={name}
                        type="button"
                        role="tab"
                        aria-label={name}
                        aria-selected={on}
                        onClick={() => jump(i)}
                        className={cn(
                          "relative grid size-8 cursor-pointer place-items-center rounded-full text-foreground/35 outline-hidden transition-colors duration-200 hover:text-foreground/70 focus-visible:ring-2 focus-visible:ring-brand/60",
                          on && "text-foreground",
                        )}
                      >
                        {on && (
                          <motion.span
                            layoutId={`${uid}-tab`}
                            className="absolute inset-0 rounded-full bg-foreground/[0.07]"
                            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 36 }}
                          />
                        )}
                        <Icon className="relative size-4" strokeWidth={2.25} />
                      </button>
                    );
                  })}
                </div>
                <div
                  ref={scroller}
                  onScroll={track}
                  onClick={(event) => {
                    const emoji = at(event.target);
                    if (emoji) pick(emoji);
                  }}
                  onPointerOver={(event) => preview(event.target)}
                  onFocus={(event) => preview(event.target)}
                  className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 [scrollbar-width:thin]">
                  {grid}
                </div>
                <div className="flex h-12 shrink-0 items-center gap-2.5 border-t border-foreground/[0.06] px-3.5">
                  {hover ? (
                    <>
                      <Emoji emoji={hover.emoji} className="block size-7" />
                      <div className="min-w-0 leading-tight">
                        <p className="truncate text-[13px] font-medium text-foreground">{hover.name}</p>
                        <p className="truncate text-[11px] text-foreground/45">:{hover.short}:</p>
                      </div>
                    </>
                  ) : (
                    <p className="text-[13px] text-foreground/40">Pick an emoji</p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
