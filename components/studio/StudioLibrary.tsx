"use client";

import { useState, type DragEvent, type ReactNode } from "react";
import { Box, ChevronRight, Component, Image as ImageIcon, LayoutPanelTop, Link2, Play, Square, Type } from "lucide-react";
import SidebarHeader from "@/components/Sidebar/SidebarHeader";
import { TEXT_STYLES, type TextStyle } from "@/components/ui/text";
import { cn } from "@/lib/utils";
import { SOUND_NAMES, play } from "@/components/studio/sound";
import { Segmented } from "@/components/studio/StudioInspector";
import { Thumb } from "@/components/studio/thumb";
import type { Drag, Selection } from "@/components/studio/StudioCanvas";
import { canInsert, find, resolved, type Node, type Spot } from "@/lib/design/node";
import { DEFINITIONS, FAMILIES, TEXT_STYLE_IDS, TEXT_STYLE_LABELS, definition, textStylesOffered, type Definition } from "@/lib/design/registry";

type Filter = "all" | "blocks" | "primitives" | "backgrounds" | "styles" | "sounds";
const FILTERS = (["all", "blocks", "primitives", "backgrounds", "styles", "sounds"] as Filter[]).filter((f) => f !== "styles" || textStylesOffered);

// heavy scenes are drawn as a sign rather than started up in a thumbnail
const STILL = new Set(["dimension-hero", "gallery-corridor", "poster-sphere", "ascii-jellyfish", "ascii-butterflies"]);

const ROW =
  "group flex w-full cursor-pointer items-center gap-2 rounded-xl border border-transparent px-3 py-1.5 text-left text-[13px] font-medium text-foreground/60 outline-none transition-all duration-150 select-none hover:border-foreground/[0.06] hover:bg-foreground/[0.04] hover:text-foreground focus-visible:ring-1 focus-visible:ring-brand/60 dark:text-zinc-400 dark:hover:border-white/[0.08] dark:hover:bg-white/[0.06] dark:hover:text-zinc-100";

const ACTIVE = "border-foreground/[0.06] bg-foreground/[0.05] text-foreground dark:border-white/[0.08] dark:bg-white/[0.08] dark:text-zinc-100";

const TILE =
  "group flex cursor-grab flex-col gap-1.5 rounded-2xl p-1 text-left outline-none transition-transform duration-150 select-none focus-visible:ring-1 focus-visible:ring-brand/60 active:cursor-grabbing active:scale-[0.97]";

function Label({ children }: { children: ReactNode }) {
  return <span className="px-1 pb-2 text-[11px] font-semibold tracking-[0.14em] text-foreground/40 uppercase select-none">{children}</span>;
}

function Still({ d }: { d: Definition }) {
  const Icon = d.level === "background" ? ImageIcon : Box;
  return (
    <div
      className={cn(
        "grid h-[72px] place-items-center rounded-xl",
        d.level === "background"
          ? "bg-[radial-gradient(circle_at_50%_0%,rgb(var(--brand-rgb)/0.2),transparent_70%)] bg-muted/60 text-brand"
          : "bg-[radial-gradient(circle_at_50%_120%,#1d2b4a,#08090a_70%)] text-white/70",
      )}
    >
      <Icon className="size-5" strokeWidth={1.6} />
    </div>
  );
}

function Tile({ d, onAdd, onDrag }: { d: Definition; onAdd: (kind: string) => void; onDrag: (drag: Drag) => void }) {
  return (
    // a div, since the live thumbnail inside can hold buttons of its own
    <div
      role="button"
      tabIndex={0}
      aria-label={d.name}
      draggable
      title={`${d.description} Click to add, or drag onto the board.`}
      onClick={() => onAdd(d.kind)}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onAdd(d.kind))}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", d.kind);
        e.dataTransfer.effectAllowed = "copy";
        onDrag({ kind: d.kind });
      }}
      onDragEnd={() => onDrag(null)}
      className={TILE}
    >
      {STILL.has(d.kind) ? <Still d={d} /> : <Thumb kind={d.kind} className="h-[72px]" />}
      <span className="truncate px-1 text-xs font-medium text-foreground/70 group-hover:text-foreground">{d.name}</span>
    </div>
  );
}

function Assets({
  onAdd,
  onDrag,
  onTextStyle,
}: {
  onAdd: (kind: string) => void;
  onDrag: (drag: Drag) => void;
  onTextStyle: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const q = query.trim().toLowerCase();
  const show = (f: Filter) => filter === "all" || filter === f;
  const hit = (...words: (string | undefined)[]) => words.some((w) => w?.toLowerCase().includes(q));

  const groups: { label: string; items: Definition[] }[] = [];
  const blocks = DEFINITIONS.filter((d) => d.level === "block" && hit(d.name, d.category, "block"));
  if (show("blocks"))
    for (const category of new Set(blocks.map((d) => d.category)))
      groups.push({ label: `Blocks · ${category}`, items: blocks.filter((d) => d.category === category) });
  if (show("primitives"))
    for (const [id, label] of Object.entries(FAMILIES)) {
      const items = DEFINITIONS.filter((d) => d.level === "primitive" && d.family === id && hit(d.name, label));
      if (items.length) groups.push({ label, items });
    }
  if (show("backgrounds")) {
    const items = DEFINITIONS.filter((d) => d.level === "background" && hit(d.name, d.category, "background"));
    if (items.length) groups.push({ label: "Backgrounds", items });
  }

  const styles = textStylesOffered && show("styles") ? TEXT_STYLE_IDS.filter((id) => hit(id, TEXT_STYLE_LABELS[id], "text style")) : [];
  const sounds = show("sounds") ? SOUND_NAMES.filter((n) => hit(n, "sound")) : [];

  return (
    <>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search blocks, buttons, sounds"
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
              "h-7 cursor-pointer rounded-full px-2.5 text-xs font-medium capitalize outline-none transition-colors focus-visible:ring-1 focus-visible:ring-brand/60",
              filter === f ? "bg-foreground text-background" : "bg-muted/60 text-muted-foreground hover:text-foreground",
            )}
          >
            {f === "styles" ? "Text styles" : f}
          </button>
        ))}
      </div>

      <div className="no-scrollbar mt-4 flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-0.5 pb-6">
        {groups.map((g) => (
          <div key={g.label} className="flex flex-col">
            <Label>{g.label}</Label>
            <div className="grid grid-cols-2 gap-1.5">
              {g.items.map((d) => (
                <Tile key={d.kind} d={d} onAdd={onAdd} onDrag={onDrag} />
              ))}
            </div>
          </div>
        ))}

        {styles.length > 0 && (
          <div className="flex flex-col">
            <Label>Text styles</Label>
            <p className="px-1 pb-2 text-xs leading-relaxed text-muted-foreground">Click to apply to the selected text, or drop on any text.</p>
            <div className="grid grid-cols-3 gap-1.5">
              {styles.map((id) => (
                <button
                  key={id}
                  type="button"
                  draggable
                  onClick={() => onTextStyle(id)}
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", id);
                    onDrag({ textStyle: id });
                  }}
                  onDragEnd={() => onDrag(null)}
                  className="flex h-16 cursor-grab flex-col items-center justify-center gap-1 rounded-xl bg-muted/60 outline-none transition-colors hover:bg-muted focus-visible:ring-1 focus-visible:ring-brand/60 active:cursor-grabbing"
                >
                  <span style={TEXT_STYLES[id as TextStyle]} className="text-xl">
                    Aa
                  </span>
                  <span className="text-[10px] font-medium text-muted-foreground">{TEXT_STYLE_LABELS[id]}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {show("sounds") && (
          <div className="flex flex-col">
            <Label>Sounds</Label>
            {!SOUND_NAMES.length ? (
              <p className="px-1 text-xs leading-relaxed text-muted-foreground">Sounds load from the Pro repo, which is not in this build.</p>
            ) : (
              <>
                <p className="px-1 pb-2 text-xs leading-relaxed text-muted-foreground">Drop one on anything to set its main sound.</p>
                <ul className="grid grid-cols-2 gap-0.5">
                  {sounds.map((name) => (
                    <li
                      key={name}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", name);
                        onDrag({ sound: name });
                      }}
                      onDragEnd={() => onDrag(null)}
                      className={cn(ROW, "cursor-grab gap-1.5 px-2 active:cursor-grabbing")}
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

        {!groups.length && !styles.length && !sounds.length && (
          <p className="px-1 text-xs text-muted-foreground">Nothing matches &ldquo;{query}&rdquo;.</p>
        )}
      </div>
    </>
  );
}

const ICONS: Record<string, typeof Box> = { page: LayoutPanelTop, block: Box, background: ImageIcon, primitive: Component };

const LAYER = "application/x-studio-layer";

// one node and what sits in its slots; rows drag to restructure, landing only where a slot takes them
function Layer({
  root,
  node,
  depth,
  selection,
  onSelect,
  onMove,
}: {
  root: Node;
  node: Node;
  depth: number;
  selection: Selection;
  onSelect: (id: string) => void;
  onMove: (id: string, spot: Spot) => void;
}) {
  const [open, setOpen] = useState(true);
  const [over, setOver] = useState<"before" | "after" | null>(null);
  const def = definition(node.kind);
  if (!def) return null;
  const at = find(root, node.id);
  const filled = def.slots.filter((s) => node.slots[s.name]?.length);
  const Icon = def.kind === "text" ? Type : (ICONS[def.level] ?? Square);
  const label = def.level === "page" ? String(node.props.name ?? "Page") : def.name;
  const detail = def.level === "primitive" ? String(resolved(node).content ?? resolved(node).label ?? "") : "";

  const spotFor = (e: DragEvent, id: string): Spot | null => {
    if (!at?.parent || !at.slot) return null;
    const box = e.currentTarget.getBoundingClientRect();
    const after = e.clientY > box.top + box.height / 2;
    const kind = find(root, id)?.node.kind;
    if (!kind || !canInsert(root, at.parent.id, at.slot, kind, id)) return null;
    return { parent: at.parent.id, slot: at.slot, index: at.index + (after ? 1 : 0) };
  };

  return (
    <li>
      <div
        draggable={def.level !== "page"}
        onDragStart={(e) => {
          e.stopPropagation();
          e.dataTransfer.setData(LAYER, node.id);
          e.dataTransfer.effectAllowed = "move";
        }}
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes(LAYER)) return;
          e.preventDefault();
          e.stopPropagation();
          const box = e.currentTarget.getBoundingClientRect();
          setOver(e.clientY > box.top + box.height / 2 ? "after" : "before");
        }}
        onDragLeave={() => setOver(null)}
        onDrop={(e) => {
          setOver(null);
          const id = e.dataTransfer.getData(LAYER);
          const spot = id && id !== node.id ? spotFor(e, id) : null;
          if (!spot) return;
          e.preventDefault();
          e.stopPropagation();
          onMove(id, spot);
        }}
        style={{ paddingLeft: 8 + depth * 14 }}
        className={cn(
          ROW,
          "relative gap-1.5 pr-2",
          selection?.id === node.id && ACTIVE,
          def.level === "page" && "font-semibold",
          over === "before" && "shadow-[inset_0_2px_0_var(--brand)]",
          over === "after" && "shadow-[inset_0_-2px_0_var(--brand)]",
        )}
      >
        <button
          type="button"
          aria-label={open ? `Collapse ${label}` : `Expand ${label}`}
          onClick={() => setOpen(!open)}
          className={cn("grid size-4 shrink-0 cursor-pointer place-items-center rounded text-foreground/40", !filled.length && "invisible")}
        >
          <ChevronRight className={cn("size-3 transition-transform", open && "rotate-90")} />
        </button>
        <button type="button" onClick={() => onSelect(node.id)} className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 outline-none">
          <Icon className="size-3.5 shrink-0 text-foreground/40" />
          <span className="shrink-0 truncate">{label}</span>
          {detail && <span className="min-w-0 truncate text-foreground/35">{detail}</span>}
        </button>
        {node.links.length > 0 && <Link2 aria-label="Has interactions" className="size-3.5 shrink-0 text-brand" />}
      </div>
      {open && filled.length > 0 && (
        <ul className="flex flex-col gap-0.5">
          {filled.map((slot) => (
            <li key={slot.name}>
              {filled.length > 1 && (
                <span
                  style={{ paddingLeft: 30 + depth * 14 }}
                  className="block py-0.5 text-[10px] font-semibold tracking-[0.12em] text-foreground/30 uppercase select-none"
                >
                  {slot.label}
                </span>
              )}
              <ul className="flex flex-col gap-0.5">
                {node.slots[slot.name].map((kid) => (
                  <Layer key={kid.id} root={root} node={kid} depth={depth + 1} selection={selection} onSelect={onSelect} onMove={onMove} />
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export default function StudioLibrary({
  root,
  selection,
  onSelect,
  onAdd,
  onDrag,
  onTextStyle,
  onMove,
}: {
  root: Node;
  selection: Selection;
  onSelect: (id: string) => void;
  onAdd: (kind: string) => void;
  onDrag: (drag: Drag) => void;
  onTextStyle: (id: string) => void;
  onMove: (id: string, spot: Spot) => void;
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
        <Assets onAdd={onAdd} onDrag={onDrag} onTextStyle={onTextStyle} />
      ) : (
        <ul className="no-scrollbar mt-3 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto pb-6">
          {(root.slots.pages ?? []).map((page) => (
            <Layer key={page.id} root={root} node={page} depth={0} selection={selection} onSelect={onSelect} onMove={onMove} />
          ))}
        </ul>
      )}
    </div>
  );
}
