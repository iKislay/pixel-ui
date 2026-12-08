"use client";

import { useState, type DragEvent } from "react";
import { Play, Plus } from "lucide-react";
import SidebarHeader from "@/components/Sidebar/SidebarHeader";
import { cn } from "@/lib/utils";
import { ENTRIES, type StudioGroup } from "@/components/studio/catalog";
import { SOUND_NAMES, play } from "@/components/studio/live";

export const DRAG = {
  section: "application/x-studio-section",
  element: "application/x-studio-element",
  sound: "application/x-studio-sound",
};

const GROUPS: StudioGroup[] = ["Sections", "Components", "Primitives"];

const ROW =
  "group flex cursor-grab items-center gap-2 rounded-xl border border-transparent px-3 py-1.5 text-[13.5px] font-medium text-foreground/60 transition-all duration-150 select-none hover:border-foreground/[0.06] hover:bg-foreground/[0.04] hover:text-foreground active:cursor-grabbing dark:text-zinc-400 dark:hover:border-white/[0.08] dark:hover:bg-white/[0.06] dark:hover:text-zinc-100";

const ICON_BUTTON =
  "grid size-6 shrink-0 cursor-pointer place-items-center rounded-lg text-foreground/40 outline-none transition-[color,background-color,opacity] hover:bg-foreground/[0.06] hover:text-foreground focus-visible:opacity-100 focus-visible:ring-1 focus-visible:ring-brand/60";

function Label({ children }: { children: string }) {
  return (
    <span className="px-3 pb-2 text-[11px] font-semibold tracking-[0.14em] text-foreground/40 uppercase select-none">
      {children}
    </span>
  );
}

export default function StudioLibrary({
  onAdd,
  onDragging,
}: {
  onAdd: (entryId: string) => void;
  onDragging: (kind: keyof typeof DRAG | null) => void;
}) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const start = (e: DragEvent, kind: keyof typeof DRAG, value: string) => {
    e.dataTransfer.setData(DRAG[kind], value);
    e.dataTransfer.effectAllowed = "copy";
    onDragging(kind);
  };

  const sounds = SOUND_NAMES.filter((n) => n.includes(q));

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-3 pt-1">
        <SidebarHeader />
        <span className="font-serif text-xl italic">Studio</span>
      </div>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search the library"
        aria-label="Search the library"
        className="mt-4 h-10 w-full shrink-0 rounded-full border border-black/[0.06] bg-muted px-4 text-sm shadow-sm outline-none placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-brand/60 dark:border-transparent"
      />

      <div className="no-scrollbar mt-4 flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-0.5 pb-6">
        {GROUPS.map((group) => {
          const items = ENTRIES.filter((e) => e.group === group && e.name.toLowerCase().includes(q));
          if (!items.length) return null;
          return (
            <div key={group} className="flex flex-col">
              <Label>{group}</Label>
              <ul className="flex flex-col gap-0.5">
                {items.map((item) => (
                  <li
                    key={item.id}
                    draggable
                    title={item.description}
                    onDragStart={(e) => start(e, item.kind, item.id)}
                    onDragEnd={() => onDragging(null)}
                    className={ROW}
                  >
                    <span className="flex-1 truncate">{item.name}</span>
                    <button
                      type="button"
                      aria-label={`Add ${item.name}`}
                      onClick={() => onAdd(item.id)}
                      className={cn(ICON_BUTTON, "opacity-0 group-hover:opacity-100")}
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}

        <div className="flex flex-col">
          <Label>Sounds</Label>
          {!SOUND_NAMES.length ? (
            <p className="px-3 text-xs leading-relaxed text-muted-foreground">
              Sounds load from the Pro repo, which is not in this build.
            </p>
          ) : (
            <>
              <p className="px-3 pb-2 text-xs leading-relaxed text-muted-foreground">Drop one on an element to set its main sound.</p>
              <ul className="grid grid-cols-2 gap-0.5">
                {sounds.map((name) => (
                  <li
                    key={name}
                    draggable
                    onDragStart={(e) => start(e, "sound", name)}
                    onDragEnd={() => onDragging(null)}
                    className={cn(ROW, "gap-1.5 px-2 text-[13px]")}
                  >
                    <button type="button" aria-label={`Play ${name}`} onClick={() => play(name)} className={ICON_BUTTON}>
                      <Play className="size-3" />
                    </button>
                    <span className="truncate">{name}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
