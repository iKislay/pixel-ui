"use client";

import { useLayoutEffect, useRef, useState, type DragEvent } from "react";
import { Box, Component, Frame, Link2, Play, Shapes, Sparkles, Square } from "lucide-react";
import SidebarHeader from "@/components/Sidebar/SidebarHeader";
import { cn } from "@/lib/utils";
import { ENTRIES, entry, screenName, type StudioEntry, type StudioGroup } from "@/components/studio/catalog";
import { Live, SOUND_NAMES, play } from "@/components/studio/live";
import { Segmented } from "@/components/studio/StudioInspector";
import type { Selection } from "@/components/studio/StudioCanvas";
import type { StudioSection } from "@/lib/studio";

export const DRAG = {
  section: "application/x-studio-section",
  element: "application/x-studio-element",
  sound: "application/x-studio-sound",
};

type Filter = "all" | StudioGroup | "Sounds";
const FILTERS: Filter[] = ["all", "Sections", "Components", "Primitives", "Sounds"];
const FILTER_LABELS: Record<string, string> = { all: "All", Sections: "Screens" };

const SCENE_ICONS: Record<string, typeof Box> = { "3D scenes": Box, Ambient: Sparkles, Basic: Square };

const ROW =
  "group flex w-full cursor-pointer items-center gap-2 rounded-xl border border-transparent px-3 py-1.5 text-left text-[13.5px] font-medium text-foreground/60 outline-none transition-all duration-150 select-none hover:border-foreground/[0.06] hover:bg-foreground/[0.04] hover:text-foreground focus-visible:ring-1 focus-visible:ring-brand/60 dark:text-zinc-400 dark:hover:border-white/[0.08] dark:hover:bg-white/[0.06] dark:hover:text-zinc-100";

const ACTIVE = "border-foreground/[0.06] bg-foreground/[0.05] text-foreground dark:border-white/[0.08] dark:bg-white/[0.08] dark:text-zinc-100";

const TILE =
  "group flex cursor-grab flex-col gap-1.5 rounded-2xl p-1 text-left outline-none transition-transform duration-150 select-none focus-visible:ring-1 focus-visible:ring-brand/60 active:cursor-grabbing active:scale-[0.97]";

function Label({ children }: { children: string }) {
  return (
    <span className="px-1 pb-2 text-[11px] font-semibold tracking-[0.14em] text-foreground/40 uppercase select-none">{children}</span>
  );
}

// the real component, shrunk to fit its tile and made inert so a click on it means "add"
function Thumb({ e }: { e: StudioEntry }) {
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);

  useLayoutEffect(() => {
    const n = inner.current;
    if (!n) return;
    const ro = new ResizeObserver(() => setScale(Math.min(0.75, 100 / n.scrollWidth, 52 / n.scrollHeight)));
    ro.observe(n);
    return () => ro.disconnect();
  }, []);

  return (
    <div inert className="relative h-[72px] overflow-hidden rounded-xl bg-muted/60 transition-colors group-hover:bg-muted">
      <div
        ref={inner}
        style={{ transform: `translate(-50%, -50%) scale(${scale})` }}
        className="pointer-events-none absolute top-1/2 left-1/2 w-max"
      >
        <Live item={{ id: e.id, entry: e.id, props: {}, sounds: {}, links: [] }} />
      </div>
    </div>
  );
}

function SceneThumb({ e }: { e: StudioEntry }) {
  const Icon = SCENE_ICONS[e.category] ?? Square;
  return (
    <div
      className={cn(
        "grid h-[72px] place-items-center rounded-xl transition-colors",
        e.category === "3D scenes"
          ? "bg-[radial-gradient(circle_at_50%_120%,#1d2b4a,#08090a_70%)] text-white/70"
          : e.category === "Ambient"
            ? "bg-[radial-gradient(circle_at_50%_0%,rgb(var(--brand-rgb)/0.18),transparent_70%)] bg-muted/60 text-brand"
            : "bg-muted/60 text-muted-foreground group-hover:bg-muted",
      )}
    >
      <Icon className="size-5" strokeWidth={1.6} />
    </div>
  );
}

function Assets({
  onAdd,
  onDragging,
}: {
  onAdd: (entryId: string) => void;
  onDragging: (kind: keyof typeof DRAG | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const q = query.trim().toLowerCase();

  const start = (e: DragEvent, kind: keyof typeof DRAG, value: string) => {
    e.dataTransfer.setData(DRAG[kind], value);
    e.dataTransfer.effectAllowed = "copy";
    onDragging(kind);
  };

  const matches = (e: StudioEntry) =>
    (filter === "all" || filter === e.group) &&
    [e.name, e.category, e.group].some((t) => t.toLowerCase().includes(q));

  const groups = (["Sections", "Components", "Primitives"] as StudioGroup[]).flatMap((group) => {
    const items = ENTRIES.filter((e) => e.group === group && matches(e));
    const categories = [...new Set(items.map((e) => e.category))];
    return categories.map((category) => ({ group, category, items: items.filter((e) => e.category === category) }));
  });

  const sounds = filter === "all" || filter === "Sounds" ? SOUND_NAMES.filter((n) => n.includes(q)) : [];

  return (
    <>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search screens, components, sounds"
        aria-label="Search the library"
        className="mt-3 h-10 w-full shrink-0 rounded-full border border-black/[0.06] bg-muted px-4 text-sm shadow-sm outline-none placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-brand/60 dark:border-transparent"
      />

      <div role="radiogroup" aria-label="Show" className="mt-3 flex flex-wrap gap-1">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            role="radio"
            aria-checked={filter === f}
            onClick={() => setFilter(f)}
            className={cn(
              "h-7 cursor-pointer rounded-full px-2.5 text-xs font-medium outline-none transition-colors focus-visible:ring-1 focus-visible:ring-brand/60",
              filter === f ? "bg-foreground text-background" : "bg-muted/60 text-muted-foreground hover:text-foreground",
            )}
          >
            {FILTER_LABELS[f] ?? f}
          </button>
        ))}
      </div>

      <div className="no-scrollbar mt-4 flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-0.5 pb-6">
        {groups.map(({ group, category, items }) => (
          <div key={`${group}-${category}`} className="flex flex-col">
            <Label>{filter === "all" ? `${FILTER_LABELS[group] ?? group} · ${category}` : category}</Label>
            <div className="grid grid-cols-2 gap-1.5">
              {items.map((item) => (
                // a div, since the live thumbnail inside can hold buttons of its own
                <div
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  aria-label={item.name}
                  draggable
                  title={`${item.description} Click to add, or drag onto the board.`}
                  onClick={() => onAdd(item.id)}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onAdd(item.id))}
                  onDragStart={(e) => start(e, item.kind, item.id)}
                  onDragEnd={() => onDragging(null)}
                  className={TILE}
                >
                  {item.kind === "section" ? <SceneThumb e={item} /> : <Thumb e={item} />}
                  <span className="truncate px-1 text-xs font-medium text-foreground/70 group-hover:text-foreground">{item.name}</span>
                </div>
              ))}
            </div>
          </div>
        ))}

        {(filter === "all" || filter === "Sounds") && (
          <div className="flex flex-col">
            <Label>Sounds</Label>
            {!SOUND_NAMES.length ? (
              <p className="px-1 text-xs leading-relaxed text-muted-foreground">Sounds load from the Pro repo, which is not in this build.</p>
            ) : (
              <>
                <p className="px-1 pb-2 text-xs leading-relaxed text-muted-foreground">Drop one on an element to set its main sound.</p>
                <ul className="grid grid-cols-2 gap-0.5">
                  {sounds.map((name) => (
                    <li
                      key={name}
                      draggable
                      onDragStart={(e) => start(e, "sound", name)}
                      onDragEnd={() => onDragging(null)}
                      className={cn(ROW, "cursor-grab gap-1.5 px-2 text-[13px] active:cursor-grabbing")}
                    >
                      <button
                        type="button"
                        aria-label={`Play ${name}`}
                        onClick={() => play(name)}
                        className="grid size-6 shrink-0 cursor-pointer place-items-center rounded-lg text-foreground/40 outline-none transition-colors hover:bg-foreground/[0.06] hover:text-foreground focus-visible:ring-1 focus-visible:ring-brand/60"
                      >
                        <Play className="size-3" />
                      </button>
                      <span className="truncate">{name}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}

        {!groups.length && !sounds.length && (
          <p className="px-1 text-xs text-muted-foreground">Nothing matches &ldquo;{query}&rdquo;.</p>
        )}
      </div>
    </>
  );
}

function Layers({
  sections,
  selection,
  onSelect,
}: {
  sections: StudioSection[];
  selection: Selection;
  onSelect: (selection: Selection) => void;
}) {
  if (!sections.length) {
    return <p className="mt-4 px-1 text-xs leading-relaxed text-muted-foreground">Screens and what is on them show up here.</p>;
  }

  return (
    <ul className="no-scrollbar mt-3 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto pb-6">
      {sections.map((s) => (
        <li key={s.id}>
          <button
            type="button"
            onClick={() => onSelect({ section: s.id })}
            className={cn(ROW, "font-semibold", selection?.section === s.id && !selection.element && ACTIVE)}
          >
            <Frame className="size-3.5 shrink-0 text-foreground/40" />
            <span className="min-w-0 flex-1 truncate">{screenName(s, sections)}</span>
            {s.links.length > 0 && <Link2 aria-label="Has interactions" className="size-3.5 shrink-0 text-brand" />}
          </button>
          <ul className="flex flex-col gap-0.5">
            {s.elements.map((el) => {
              const e = entry(el.entry);
              const Icon = e?.group === "Components" ? Shapes : Component;
              return (
                <li key={el.id}>
                  <button
                    type="button"
                    onClick={() => onSelect({ section: s.id, element: el.id })}
                    className={cn(ROW, "pl-8 text-[13px]", selection?.element === el.id && ACTIVE)}
                  >
                    <Icon className="size-3.5 shrink-0 text-foreground/40" />
                    <span className="min-w-0 flex-1 truncate">{e?.name}</span>
                    {el.links.length > 0 && <Link2 aria-label="Has interactions" className="size-3.5 shrink-0 text-brand" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ul>
  );
}

export default function StudioLibrary({
  sections,
  selection,
  onSelect,
  onAdd,
  onDragging,
}: {
  sections: StudioSection[];
  selection: Selection;
  onSelect: (selection: Selection) => void;
  onAdd: (entryId: string) => void;
  onDragging: (kind: keyof typeof DRAG | null) => void;
}) {
  const [tab, setTab] = useState("assets");

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-3 pt-1">
        <SidebarHeader />
        <span className="font-serif text-xl italic">Studio</span>
      </div>

      <div className="mt-4">
        <Segmented label="Panel" options={["assets", "layers"]} value={tab} onChange={setTab} />
      </div>

      {tab === "assets" ? (
        <Assets onAdd={onAdd} onDragging={onDragging} />
      ) : (
        <Layers sections={sections} selection={selection} onSelect={onSelect} />
      )}
    </div>
  );
}
