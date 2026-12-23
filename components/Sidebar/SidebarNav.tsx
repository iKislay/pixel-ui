"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  activeComponent,
  allPrimitives,
  galleryComponents,
  type ComponentCategory,
  type ComponentItem,
} from "@/lib/components";
import { charts } from "@/lib/charts";
import { backgrounds } from "@/lib/backgrounds";
import { illustrations } from "@/lib/illustrations";
import { liveSections, sectionFor } from "@/lib/sections";
import { stepSection, type Forced } from "@/lib/sidebar-sections";
import Tag from "@/components/Tag";
import { cn } from "@/lib/utils";
import SidebarScroll, { SCROLL_FADE, SCROLL_SELECTOR } from "./SidebarScroll";

const rank = (category: ComponentCategory) => {
  const index = CATEGORY_ORDER.indexOf(category);
  return index === -1 ? CATEGORY_ORDER.length : index;
};

// bucketing keeps a category that is missing from CATEGORY_ORDER in the nav
const groupItems = (list: ComponentItem[]) => {
  const buckets = new Map<ComponentCategory, ComponentItem[]>();
  for (const item of list) {
    const bucket = buckets.get(item.category);
    if (bucket) bucket.push(item);
    else buckets.set(item.category, [item]);
  }
  return [...buckets.entries()]
    .sort(([a], [b]) => rank(a) - rank(b))
    .map(([category, items]) => ({
      category,
      label: CATEGORY_LABELS[category],
      items,
    }));
};

const sectionGroups: Record<string, ReturnType<typeof groupItems>> = {
  components: groupItems(galleryComponents),
  primitives: groupItems(allPrimitives),
  illustrations: groupItems(illustrations),
  backgrounds: groupItems(backgrounds),
  charts: groupItems(charts),
};

// switching product lands on its first item, sections without items open their index
export const firstHref = (section: { id: string; href: string }) => {
  const groups = sectionGroups[section.id];
  return groups?.[0]?.items[0]?.href ?? section.href;
};

const listed = liveSections.filter((section) => section.id in sectionGroups);
const linked = liveSections.filter((section) => !(section.id in sectionGroups));

const ROW =
  "flex w-full shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold outline-none transition-colors duration-150 select-none hover:bg-foreground/[0.04] hover:text-foreground focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-brand/60";

const ROW_HEIGHT = 42;
const MIN_LIST_HEIGHT = 160;

// how far past the end of a list to keep scrolling before the next one opens
const PULL = 80;
const GESTURE_GAP = 150;

// kept outside the component because each section has its own layout, which remounts the sidebar
let rememberedForced: Forced = {};

const canScroll = (el: Element, delta: number) =>
  delta > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0;

const SidebarGroup = ({
  label,
  items,
  activeHref,
  onNavigate,
}: {
  label: string;
  items: ComponentItem[];
  activeHref: string;
  onNavigate?: () => void;
}) => {
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const activeIndex = items.findIndex((item) => item.href === activeHref);

  // reveals the active row when landing straight on a page whose entry sits off-screen
  useEffect(() => {
    const item = itemRefs.current[activeIndex];
    const scroller = item?.closest<HTMLElement>(SCROLL_SELECTOR);
    if (!item || !scroller) return;

    const itemBox = item.getBoundingClientRect();
    const scrollBox = scroller.getBoundingClientRect();
    const above = itemBox.top - (scrollBox.top + SCROLL_FADE);
    const below = itemBox.bottom - (scrollBox.bottom - SCROLL_FADE);

    if (above < 0) scroller.scrollTop += above;
    // a list still sliding open has no height yet, so never scroll past the row itself
    else if (below > 0) scroller.scrollTop += Math.min(below, above);
  }, [activeIndex]);

  return (
    <div className="flex flex-col">
      <span className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground/40 select-none">
        {label}
      </span>

      <div className="flex flex-col gap-1">
        {items.map((item, index) => {
          const isActive = item.href === activeHref;

          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              ref={(el) => {
                itemRefs.current[index] = el;
              }}
              onClick={onNavigate}
              data-active={isActive}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "group flex items-center rounded-xl px-3.5 py-2 text-[13.5px] font-medium transition-all duration-150 outline-none select-none",
                isActive
                  ? "border border-foreground/10 bg-foreground/[0.07] text-foreground shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2),0_1px_2px_rgba(0,0,0,0.06)] dark:border-white/12 dark:bg-gradient-to-b dark:from-white/[0.12] dark:to-white/[0.05] dark:text-white dark:hover:from-white/[0.14] dark:hover:to-white/[0.07] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.16),0_1px_2px_rgba(0,0,0,0.15)]"
                  : "border border-transparent text-foreground/50 hover:border-foreground/[0.06] hover:bg-foreground/[0.04] hover:text-foreground active:scale-[0.985] dark:text-zinc-400 dark:hover:border-white/[0.08] dark:hover:bg-white/[0.06] dark:hover:text-zinc-100 motion-reduce:transform-none",
                "focus-visible:ring-1 focus-visible:ring-brand/60",
              )}
            >
              <span className="truncate">{item.name}</span>
              {item.pro && <Tag tone="pro" className="ml-auto" />}
            </Link>
          );
        })}
      </div>
    </div>
  );
};

const SidebarSection = ({
  sectionId,
  label,
  groups,
  open,
  onToggle,
  activeHref,
  onNavigate,
}: {
  sectionId: string;
  label: string;
  groups: ReturnType<typeof groupItems>;
  open: boolean;
  onToggle: () => void;
  activeHref: string;
  onNavigate?: () => void;
}) => {
  const id = useId();
  const count = groups.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={onToggle}
        className={cn(ROW, open ? "text-foreground" : "text-foreground/60")}
      >
        <span className="truncate">{label}</span>
        <span className="ml-auto text-xs font-medium tabular-nums text-foreground/40">{count}</span>
        <ChevronDown
          aria-hidden
          className={cn(
            "size-3.5 shrink-0 text-foreground/40 transition-transform duration-300 motion-reduce:transition-none",
            !open && "-rotate-90",
          )}
        />
      </button>
      {/* shrinks to the space the pinned rows leave, down to a floor where the whole nav scrolls instead */}
      <div
        id={id}
        data-section={sectionId}
        inert={!open}
        onTransitionEnd={(e) => {
          if (open && e.target === e.currentTarget) e.currentTarget.scrollIntoView({ block: "nearest" });
        }}
        style={{ minHeight: open ? Math.min(count * ROW_HEIGHT, MIN_LIST_HEIGHT) : 0 }}
        className={cn(
          "flex flex-col overflow-hidden transition-[height,min-height] duration-300 ease-out [interpolate-size:allow-keywords] motion-reduce:transition-none",
          open ? "h-auto" : "h-0",
        )}
      >
        <SidebarScroll>
          <div className="flex flex-col gap-6 px-0.5 pt-2 pb-4">
            {groups.map((group) => (
              <SidebarGroup
                key={group.category}
                label={group.label}
                items={group.items}
                activeHref={activeHref}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        </SidebarScroll>
      </div>
    </>
  );
};

const SidebarNav = ({
  onNavigate,
  className,
}: {
  onNavigate?: () => void;
  className?: string;
}) => {
  const pathname = usePathname();
  const currentId = activeComponent(pathname)?.primitive
    ? "primitives"
    : (sectionFor(pathname)?.id ?? "components");
  const [autoId, setAutoId] = useState<string | null>(currentId);
  const [lastId, setLastId] = useState(currentId);
  const [forced, setForced] = useState(rememberedForced);
  const navRef = useRef<HTMLElement>(null);
  const pull = useRef(0);
  const switched = useRef(false);
  const touchY = useRef(0);
  const gestureEnd = useRef<ReturnType<typeof setTimeout>>(undefined);

  if (currentId !== lastId) {
    setLastId(currentId);
    setAutoId(currentId);
  }

  useEffect(() => {
    rememberedForced = forced;
  }, [forced]);

  useEffect(() => () => clearTimeout(gestureEnd.current), []);

  const isOpen = (id: string) => forced[id] ?? autoId === id;

  const toggle = (id: string) => {
    const open = !isOpen(id);
    setForced({ ...forced, [id]: open });
    if (open) setAutoId(id);
    else if (autoId === id) setAutoId(null);
  };

  const endGesture = () => {
    pull.current = 0;
    switched.current = false;
  };

  const listOf = (id: string) =>
    navRef.current?.querySelector(`[data-section="${id}"] ${SCROLL_SELECTOR}`);

  const scrollPast = (target: Element, delta: number) => {
    const nav = navRef.current;
    const hovered = target.closest(SCROLL_SELECTOR);
    if (!nav || !delta) return;
    if ((hovered && canScroll(hovered, delta)) || canScroll(nav, delta)) {
      pull.current = 0;
      return;
    }

    const from = autoId ?? hovered?.closest<HTMLElement>("[data-section]")?.dataset.section;
    if (!from) return;
    const list = listOf(from);
    // the pointer can end up on a pinned row once the lists move, so keep the open one scrolling
    if (list && list !== hovered && canScroll(list, delta)) {
      list.scrollTop += delta;
      return;
    }

    // one gesture opens one section, or trackpad momentum would run through them all
    if (switched.current) return;
    pull.current = Math.sign(pull.current) === Math.sign(delta) ? pull.current + delta : delta;
    if (Math.abs(pull.current) < PULL) return;

    const next = stepSection(listed.map((section) => section.id), from, delta > 0 ? 1 : -1, forced);
    if (!next) return;
    switched.current = true;
    const nextList = listOf(next);
    if (nextList) nextList.scrollTop = delta > 0 ? 0 : nextList.scrollHeight;
    setAutoId(next);
  };

  return (
    <nav
      ref={navRef}
      onWheel={(e) => {
        if (e.ctrlKey) return;
        clearTimeout(gestureEnd.current);
        gestureEnd.current = setTimeout(endGesture, GESTURE_GAP);
        // firefox reports mouse wheels in lines rather than pixels
        scrollPast(e.target as Element, e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY);
      }}
      onTouchStart={(e) => {
        touchY.current = e.touches[0].clientY;
        endGesture();
      }}
      onTouchMove={(e) => {
        const y = e.touches[0].clientY;
        scrollPast(e.target as Element, touchY.current - y);
        touchY.current = y;
      }}
      aria-label="Sections"
      data-slot="sidebar-nav"
      className={cn("no-scrollbar flex flex-col overflow-y-auto", className)}
    >
      {listed.map((section) => (
        <SidebarSection
          key={section.id}
          sectionId={section.id}
          label={section.label}
          groups={sectionGroups[section.id]}
          open={isOpen(section.id)}
          onToggle={() => toggle(section.id)}
          activeHref={pathname}
          onNavigate={onNavigate}
        />
      ))}
      <div className="mx-3 my-2 h-px shrink-0 bg-foreground/[0.08]" />
      {linked.map((section) => (
        <Link
          key={section.id}
          href={section.href}
          prefetch={false}
          onClick={onNavigate}
          className={cn(ROW, "text-foreground/60")}
        >
          <span className="truncate">{section.label}</span>
          <ArrowUpRight aria-hidden className="ml-auto size-3.5 shrink-0 text-foreground/40" />
        </Link>
      ))}
    </nav>
  );
};

export default SidebarNav;
