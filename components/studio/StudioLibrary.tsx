"use client";

import { useState, type DragEvent, type ReactNode } from "react";
import {
  BadgeCheck,
  Box,
  ChevronRight,
  Component,
  Folder,
  FolderOpen,
  Image as ImageIcon,
  LayoutGrid,
  LayoutPanelTop,
  Link2,
  ListChecks,
  MessageSquare,
  MousePointerClick,
  Plus,
  RectangleHorizontal,
  Shapes,
  SlidersHorizontal,
  Square,
  TextCursorInput,
  ToggleRight,
  Trash2,
  Type,
} from "lucide-react";
import SidebarHeader from "@/components/Sidebar/SidebarHeader";
import { TEXT_STYLES, type TextStyle } from "@/components/ui/text";
import { cn } from "@/lib/utils";
import { Segmented } from "@/components/studio/StudioInspector";
import { Thumb } from "@/components/studio/thumb";
import { picked, type Drag, type Selection } from "@/components/studio/StudioCanvas";
import { canInsert, find, resolved, type Node, type Spot } from "@/lib/design/node";
import {
  DEFINITIONS,
  FAMILIES,
  TEXT_STYLE_IDS,
  TEXT_STYLE_LABELS,
  definition,
  listed,
  textStylesOffered,
  type Definition,
} from "@/lib/design/registry";

// heavy scenes are drawn as a sign rather than started up in a preview
const STILL = new Set(["dimension-hero", "gallery-corridor", "poster-sphere", "ascii-jellyfish", "ascii-butterflies"]);

const FAMILY_ICONS: Record<string, typeof Box> = {
  text: Type,
  button: MousePointerClick,
  input: TextCursorInput,
  toggle: ToggleRight,
  choice: ListChecks,
  range: SlidersHorizontal,
  card: RectangleHorizontal,
  display: BadgeCheck,
  overlay: MessageSquare,
  layout: LayoutGrid,
};

const iconFor = (d: Definition) =>
  d.level === "block" ? Box : d.level === "background" ? ImageIcon : d.level === "illustration" ? Shapes : (FAMILY_ICONS[d.family ?? ""] ?? Square);

const ROW =
  "group relative flex w-full cursor-pointer items-center gap-1.5 rounded-xl border border-transparent py-1.5 pr-2 text-left text-[13px] font-medium text-foreground/60 outline-none transition-all duration-150 select-none hover:border-foreground/[0.06] hover:bg-foreground/[0.04] hover:text-foreground focus-visible:ring-1 focus-visible:ring-brand/60 dark:text-zinc-400 dark:hover:border-white/[0.08] dark:hover:bg-white/[0.06] dark:hover:text-zinc-100";

const ACTIVE = "border-foreground/[0.06] bg-foreground/[0.05] text-foreground dark:border-white/[0.08] dark:bg-white/[0.08] dark:text-zinc-100";

const ROW_BUTTON =
  "grid size-6 shrink-0 cursor-pointer place-items-center rounded-lg text-foreground/40 opacity-0 outline-none transition-[color,background-color,opacity] group-hover:opacity-100 hover:bg-foreground/[0.06] hover:text-foreground focus-visible:opacity-100 focus-visible:ring-1 focus-visible:ring-brand/60";

const indent = (depth: number) => ({ paddingLeft: 8 + depth * 14 });

type Folder = { id: string; label: string; folders?: Folder[]; items?: Definition[]; styles?: string[] };

function buildTree(q: string): Folder[] {
  const hit = (...words: (string | undefined)[]) => !q || words.some((w) => w?.toLowerCase().includes(q));
  const shown = DEFINITIONS.filter(listed);
  const blocks = shown.filter((d) => d.level === "block" && hit(d.name, d.category, "block"));
  const tree: Folder[] = [
    {
      id: "blocks",
      label: "Blocks",
      folders: [...new Set(blocks.map((d) => d.category))].map((c) => ({
        id: `blocks/${c}`,
        label: c,
        items: blocks.filter((d) => d.category === c),
      })),
    },
    {
      id: "primitives",
      label: "Primitives",
      folders: Object.entries(FAMILIES).map(([id, label]) => ({
        id: `primitives/${id}`,
        label,
        items: shown.filter((d) => d.level === "primitive" && d.family === id && hit(d.name, label, "primitive")),
      })),
    },
    {
      id: "illustrations",
      label: "Illustrations",
      items: shown.filter((d) => d.level === "illustration" && hit(d.name, d.category, "illustration")),
    },
    { id: "backgrounds", label: "Backgrounds", items: shown.filter((d) => d.level === "background" && hit(d.name, d.category, "background")) },
    ...(textStylesOffered
      ? [{ id: "styles", label: "Text styles", styles: TEXT_STYLE_IDS.filter((id) => hit(id, TEXT_STYLE_LABELS[id], "text style")) }]
      : []),
  ];
  // a folder with nothing left after the search disappears
  const size = (f: Folder): number =>
    (f.items?.length ?? 0) + (f.styles?.length ?? 0) + (f.folders ?? []).reduce((n, c) => n + size(c), 0);
  const prune = (f: Folder): Folder => ({ ...f, folders: f.folders?.filter((c) => size(c) > 0).map(prune) });
  return tree.filter((f) => size(f) > 0).map(prune);
}

type Peek = { d: Definition; top: number; left: number } | null;

// the real thing, beside the library, while a row is hovered
function PeekCard({ peek }: { peek: Peek }) {
  if (!peek) return null;
  const { d } = peek;
  return (
    <div
      style={{ top: Math.min(peek.top, window.innerHeight - 260), left: peek.left }}
      className="pointer-events-none fixed z-[80] flex w-64 flex-col gap-2 rounded-2xl bg-popover p-2 shadow-xl ring-1 ring-foreground/[0.06]"
    >
      {STILL.has(d.kind) ? (
        <div className="grid h-36 place-items-center rounded-xl bg-[radial-gradient(circle_at_50%_120%,#1d2b4a,#08090a_70%)] text-white/70">
          {d.level === "background" ? <ImageIcon className="size-6" strokeWidth={1.6} /> : <Box className="size-6" strokeWidth={1.6} />}
        </div>
      ) : (
        <Thumb kind={d.kind} className="h-36" />
      )}
      <div className="px-1.5 pb-1">
        <p className="text-[13px] font-semibold">{d.name}</p>
        <p className="mt-0.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">{d.description}</p>
      </div>
    </div>
  );
}

function Assets({
  components,
  onAdd,
  onAddComponent,
  onRemoveComponent,
  onDrag,
  onTextStyle,
}: {
  components: Node[];
  onAdd: (kind: string) => void;
  onAddComponent: (id: string) => void;
  onRemoveComponent: (id: string) => void;
  onDrag: (drag: Drag) => void;
  onTextStyle: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [peek, setPeek] = useState<Peek>(null);
  const q = query.trim().toLowerCase();
  const tree = buildTree(q);
  const saved = components.filter((c) => !q || (c.name ?? "").toLowerCase().includes(q));

  // a search opens every folder that still has a match
  const isOpen = (id: string) => !!q || open.has(id);
  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const drag = (e: DragEvent, payload: Drag, text: string) => {
    e.dataTransfer.setData("text/plain", text);
    e.dataTransfer.effectAllowed = "copy";
    setPeek(null);
    onDrag(payload);
  };

  const folder = (f: Folder, depth: number): ReactNode => {
    const expanded = isOpen(f.id);
    const Icon = expanded ? FolderOpen : Folder;
    const count = (f.items?.length ?? 0) + (f.styles?.length ?? 0);
    return (
      <li key={f.id}>
        <button type="button" aria-expanded={expanded} onClick={() => toggle(f.id)} style={indent(depth)} className={cn(ROW, depth === 0 && "font-semibold")}>
          <ChevronRight className={cn("size-3 shrink-0 text-foreground/40 transition-transform", expanded && "rotate-90")} />
          <Icon className="size-3.5 shrink-0 text-foreground/40" />
          <span className="min-w-0 flex-1 truncate">{f.label}</span>
          {count > 0 && <span className="text-[11px] font-medium text-foreground/30 tabular-nums">{count}</span>}
        </button>
        {expanded && (
          <ul className="flex flex-col gap-0.5">
            {f.folders?.map((c) => folder(c, depth + 1))}
            {f.items?.map((d) => {
              const Icon = iconFor(d);
              return (
                <li key={d.kind}>
                  <div
                    role="button"
                    tabIndex={0}
                    draggable
                    aria-label={`Add ${d.name}`}
                    onClick={() => onAdd(d.kind)}
                    onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onAdd(d.kind))}
                    onDragStart={(e) => drag(e, { kind: d.kind }, d.kind)}
                    onDragEnd={() => onDrag(null)}
                    onMouseEnter={(e) => {
                      const r = e.currentTarget.getBoundingClientRect();
                      const aside = e.currentTarget.closest("aside")?.getBoundingClientRect();
                      setPeek({ d, top: r.top - 8, left: (aside?.right ?? r.right) + 8 });
                    }}
                    onMouseLeave={() => setPeek(null)}
                    style={indent(depth + 1)}
                    className={cn(ROW, "cursor-grab active:cursor-grabbing")}
                  >
                    <span className="w-3 shrink-0" />
                    <Icon className="size-3.5 shrink-0 text-foreground/40" />
                    <span className="min-w-0 flex-1 truncate">{d.name}</span>
                    <Plus className="size-3.5 shrink-0 text-foreground/40 opacity-0 transition-opacity group-hover:opacity-100" />
                  </div>
                </li>
              );
            })}
            {f.styles?.map((id) => (
              <li key={id}>
                <button
                  type="button"
                  draggable
                  onClick={() => onTextStyle(id)}
                  onDragStart={(e) => drag(e, { textStyle: id }, id)}
                  onDragEnd={() => onDrag(null)}
                  style={indent(depth + 1)}
                  className={cn(ROW, "cursor-grab active:cursor-grabbing")}
                >
                  <span className="w-3 shrink-0" />
                  <span style={TEXT_STYLES[id as TextStyle]} className="w-5 shrink-0 text-center text-sm text-foreground/60">
                    Aa
                  </span>
                  <span className="min-w-0 flex-1 truncate">{TEXT_STYLE_LABELS[id]}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </li>
    );
  };

  return (
    <>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search blocks and primitives"
        aria-label="Search the library"
        className="mt-3 h-10 w-full shrink-0 rounded-full border border-black/[0.06] bg-muted px-4 text-sm shadow-sm outline-none placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-brand/60 dark:border-transparent"
      />
      <ul onScroll={() => setPeek(null)} className="no-scrollbar mt-3 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto pb-6">
        {saved.length > 0 && (
          <li>
            <button
              type="button"
              aria-expanded={isOpen("components")}
              onClick={() => toggle("components")}
              style={indent(0)}
              className={cn(ROW, "font-semibold")}
            >
              <ChevronRight className={cn("size-3 shrink-0 text-foreground/40 transition-transform", isOpen("components") && "rotate-90")} />
              {isOpen("components") ? <FolderOpen className="size-3.5 shrink-0 text-foreground/40" /> : <Folder className="size-3.5 shrink-0 text-foreground/40" />}
              <span className="min-w-0 flex-1 truncate">Components</span>
              <span className="text-[11px] font-medium text-foreground/30 tabular-nums">{saved.length}</span>
            </button>
            {isOpen("components") && (
              <ul className="flex flex-col gap-0.5">
                {saved.map((c) => (
                  <li key={c.id}>
                    <div
                      role="button"
                      tabIndex={0}
                      draggable
                      aria-label={`Add ${c.name}`}
                      onClick={() => onAddComponent(c.id)}
                      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onAddComponent(c.id))}
                      onDragStart={(e) => drag(e, { kind: c.kind, component: c.id }, c.kind)}
                      onDragEnd={() => onDrag(null)}
                      style={indent(1)}
                      className={cn(ROW, "cursor-grab active:cursor-grabbing")}
                    >
                      <span className="w-3 shrink-0" />
                      <Component className="size-3.5 shrink-0 text-violet-500" />
                      <span className="min-w-0 flex-1 truncate">{c.name}</span>
                      <button
                        type="button"
                        aria-label={`Delete the ${c.name} component`}
                        title="Delete the component. Its copies stay as they are."
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveComponent(c.id);
                        }}
                        className={cn(ROW_BUTTON, "hover:text-red-500")}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </li>
        )}
        {tree.map((f) => folder(f, 0))}
        {!tree.length && !saved.length && <p className="px-2 text-xs text-muted-foreground">Nothing matches &ldquo;{query}&rdquo;.</p>}
      </ul>
      <PeekCard peek={peek} />
    </>
  );
}

const ICONS: Record<string, typeof Box> = { page: LayoutPanelTop, block: Box, background: ImageIcon, primitive: Square, illustration: Shapes };

const LAYER = "application/x-studio-layer";

// one node and what sits in its slots; rows drag to restructure, landing only where a slot takes them
function Layer({
  root,
  node,
  depth,
  selection,
  onSelect,
  onMove,
  onRemove,
}: {
  root: Node;
  node: Node;
  depth: number;
  selection: Selection;
  // shift adds to what is picked
  onSelect: (id: string, add?: boolean) => void;
  onMove: (id: string, spot: Spot) => void;
  onRemove: (id: string) => void;
}) {
  const [open, setOpen] = useState(true);
  const [over, setOver] = useState<"before" | "after" | null>(null);
  const def = definition(node.kind);
  if (!def) return null;
  const at = find(root, node.id);
  const filled = def.slots.filter((s) => node.slots[s.name]?.length);
  const Icon = def.level === "primitive" ? (FAMILY_ICONS[def.family ?? ""] ?? Square) : (ICONS[def.level] ?? Square);
  const label = def.level === "page" ? String(node.props.name ?? "Page") : def.name;
  const detail = def.level === "primitive" ? String(resolved(node).content ?? resolved(node).label ?? "") : "";
  const lastPage = def.level === "page" && (root.slots.pages?.length ?? 0) < 2;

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
        style={indent(depth)}
        className={cn(
          ROW,
          picked(selection).includes(node.id) && ACTIVE,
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
        <button type="button" onClick={(e) => onSelect(node.id, e.shiftKey)} className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 outline-none">
          <Icon className="size-3.5 shrink-0 text-foreground/40" />
          <span className="shrink-0 truncate">{label}</span>
          {detail && <span className="min-w-0 truncate text-foreground/35">{detail}</span>}
        </button>
        {node.links.length > 0 && <Link2 aria-label="Has interactions" className="size-3.5 shrink-0 text-brand" />}
        {!lastPage && (
          <button type="button" aria-label={`Delete ${label}`} onClick={() => onRemove(node.id)} className={cn(ROW_BUTTON, "hover:text-red-500")}>
            <Trash2 className="size-3.5" />
          </button>
        )}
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
                  <Layer
                    key={kid.id}
                    root={root}
                    node={kid}
                    depth={depth + 1}
                    selection={selection}
                    onSelect={onSelect}
                    onMove={onMove}
                    onRemove={onRemove}
                  />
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
  onAddComponent,
  onRemoveComponent,
  onDrag,
  onTextStyle,
  onMove,
  onRemove,
}: {
  root: Node;
  selection: Selection;
  onSelect: (id: string, add?: boolean) => void;
  onAdd: (kind: string) => void;
  onAddComponent: (id: string) => void;
  onRemoveComponent: (id: string) => void;
  onDrag: (drag: Drag) => void;
  onTextStyle: (id: string) => void;
  onMove: (id: string, spot: Spot) => void;
  onRemove: (id: string) => void;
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
        <Assets
          components={root.slots.components ?? []}
          onAdd={onAdd}
          onAddComponent={onAddComponent}
          onRemoveComponent={onRemoveComponent}
          onDrag={onDrag}
          onTextStyle={onTextStyle}
        />
      ) : (
        <ul className="no-scrollbar mt-3 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto pb-6">
          {(root.slots.pages ?? []).map((page) => (
            <Layer
              key={page.id}
              root={root}
              node={page}
              depth={0}
              selection={selection}
              onSelect={onSelect}
              onMove={onMove}
              onRemove={onRemove}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
