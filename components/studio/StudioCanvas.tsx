"use client";

import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpLeft,
  Copy,
  GripVertical,
  Group,
  Maximize,
  Minus,
  Plus,
  Trash2,
  Ungroup,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ACTION_LABELS, triggerLabel } from "@/components/studio/labels";
import { play } from "@/components/studio/sound";
import { theme } from "@/components/studio/theme";
import { NodeView, ViewProvider, type ChromeProps } from "@/components/studio/view";
import { actionOf, BACK, twoWay } from "@/lib/design/interaction";
import { dropSpot, find, resolved, slotLayout, walk, type Node, type Spot } from "@/lib/design/node";
import { definition, slotOf, triggers, type Value } from "@/lib/design/registry";
import { SIZES, type Size } from "@/lib/design/responsive";
import { snap, type Box, type Line } from "@/lib/design/snap";

export type Mode = "design" | "prototype";
// id is the one the inspector shows; ids holds everything picked with shift
export type Selection = { id: string; link?: string; ids?: string[] } | null;
export const picked = (s: Selection) => (s ? (s.ids ?? [s.id]) : []);
export type Place = { x: number; y: number };
// what is being dragged in from the library
export type Drag = { kind?: string; textStyle?: string; component?: string } | null;

export type BoardActions = {
  select: (id: string | null, link?: string) => void;
  // shift picks: adds the node to what is picked, or drops it if it already is
  pick: (id: string) => void;
  group: () => void;
  removePicked: () => void;
  ungroup: (id: string) => void;
  // a component id inserts a copy of that component instead of a fresh kind
  insert: (kind: string, spot: Spot, place?: Place, component?: string) => void;
  move: (id: string, spot: Spot, place?: Place) => void;
  place: (id: string, place: Place) => void;
  shift: (id: string, by: number) => void;
  duplicate: (id: string) => void;
  remove: (id: string) => void;
  setBackground: (ownerId: string, kind: string) => void;
  setProp: (id: string, name: string, value: Value) => void;
  // a null destination makes a new page to land on
  addLink: (sourceId: string, to: string | null) => void;
  addPage: (withKind?: string) => void;
};

const GAP = 280;
const GHOST = 560;
const frameX = (i: number, w: number) => i * (w + GAP);

type Camera = { x: number; y: number; z: number };
type Point = { x: number; y: number };
type Wire = { source: string; from: Point; to: Point; over?: string };
type Anchors = { sources: Record<string, Point>; frames: Record<string, { x: number; y: number; w: number; h: number }> };

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

const editable = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));

// overlays drawn inside the zoomed world keep their on screen size
const UNSCALE = { scale: "calc(1 / var(--z))" } as CSSProperties;

const CHIP =
  "flex items-center gap-0.5 whitespace-nowrap rounded-full bg-popover/95 p-1 text-foreground shadow-lg backdrop-blur";

const CHIP_BUTTON =
  "grid size-7 cursor-pointer place-items-center rounded-full text-foreground/50 outline-none transition-[color,background-color,transform] duration-150 hover:bg-foreground/[0.06] hover:text-foreground focus-visible:ring-1 focus-visible:ring-brand/60 active:scale-95 disabled:pointer-events-none disabled:opacity-30";

// only the innermost hovered node reacts, so a card does not light up with the button inside it
const INNERMOST = "[&:hover:not(:has([data-node]:hover))]";

type Board = {
  root: Node;
  selection: Selection;
  mode: Mode;
  drag: Drag;
  dropAt: string | null;
  setDropAt: (id: string | null) => void;
  // in client pixels, null when nothing is being dragged
  setGuides: (lines: Line[] | null) => void;
  // where toolbars are drawn, above everything on the board
  layer: HTMLDivElement | null;
  // the viewport every frame is drawn at, so what sits on a page has the proportions it has in the preview
  w: number;
  screen: number;
  actions: BoardActions;
  startWire: (e: PointerEvent, source: string) => void;
};

const BoardContext = createContext<Board | null>(null);
const useBoard = () => useContext(BoardContext)!;

// what a library drag does over a node: the node it would change, and how
function dropFor(b: Board, node: Node, e: DragEvent): { target: string; apply: () => void } | null {
  const drag = b.drag;
  if (!drag) return null;
  const def = definition(node.kind);
  if (drag.textStyle) {
    const prop = def?.props.find((p) => p.kind === "text-style");
    return prop ? { target: node.id, apply: () => b.actions.setProp(node.id, prop.name, drag.textStyle!) } : null;
  }
  if (!drag.kind) return null;
  if (definition(drag.kind)?.level === "background") {
    // a background replaces the one behind the nearest page or block
    const path = find(b.root, node.id);
    const owner = [node, ...[...(path?.path ?? [])].reverse()].find((n) => slotOf(n.kind, "background"));
    return owner ? { target: owner.id, apply: () => b.actions.setBackground(owner.id, drag.kind!) } : null;
  }
  const spot = dropSpot(b.root, node.id, drag.kind);
  if (!spot) return null;
  const free = slotLayout(find(b.root, spot.parent)!.node, spot.slot) === "free";
  const { clientX, clientY } = e;
  return {
    target: spot.parent,
    apply: () => {
      const box = document.querySelector(`[data-node="${spot.parent}"]`)?.getBoundingClientRect();
      const place = free && box ? { x: clamp01((clientX - box.left) / box.width), y: clamp01((clientY - box.top) / box.height) } : undefined;
      b.actions.insert(drag.kind!, spot, place, drag.component);
    },
  };
}

const box = (r: DOMRect): Box => ({ x: r.left, y: r.top, w: r.width, h: r.height });

// moves a free item with the pointer, snapped to its layer and siblings unless ctrl or cmd is held; released over another free slot it moves there
function dragFree(b: Board, node: Node, e: PointerEvent, threshold = 0) {
  const el = document.querySelector<HTMLElement>(`[data-node="${node.id}"]`);
  const layer = el?.parentElement;
  if (!el || !layer || !node.place) return;
  const frame = box(layer.getBoundingClientRect());
  const own = el.getBoundingClientRect();
  const others = [...layer.children]
    .filter((c): c is HTMLElement => c instanceof HTMLElement && c !== el && !!c.dataset.node)
    .map((c) => box(c.getBoundingClientRect()));
  const start = { x: e.clientX, y: e.clientY };
  let moving = threshold === 0;
  if (moving) document.body.style.cursor = "grabbing";

  let raf = 0;
  let latest: globalThis.PointerEvent | null = null;
  const apply = () => {
    raf = 0;
    const m = latest;
    latest = null;
    if (!m) return;
    const dx = m.clientX - start.x;
    const dy = m.clientY - start.y;
    const raw = { x: own.left + dx, y: own.top + dy, w: own.width, h: own.height };
    const at = m.ctrlKey || m.metaKey ? { ...raw, guides: [] } : snap(raw, frame, others, 6);
    b.setGuides(at.guides);
    b.actions.place(node.id, {
      x: clamp01((at.x + own.width / 2 - frame.x) / frame.w),
      y: clamp01((at.y + own.height / 2 - frame.y) / frame.h),
    });
  };
  // one write per frame: each write re-renders the board and syncs components
  const move = (m: globalThis.PointerEvent) => {
    if (!moving) {
      if (Math.hypot(m.clientX - start.x, m.clientY - start.y) < threshold) return;
      moving = true;
      document.body.style.cursor = "grabbing";
    }
    latest = m;
    raf ||= requestAnimationFrame(apply);
  };
  const up = (u: globalThis.PointerEvent) => {
    cancelAnimationFrame(raf);
    apply();
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    document.body.style.removeProperty("cursor");
    b.setGuides(null);
    if (!moving) return;
    const mine = new Set<string>();
    walk(node, (n) => mine.add(n.id));
    const over = document
      .elementsFromPoint(u.clientX, u.clientY)
      .map((x) => x.closest<HTMLElement>("[data-node]")?.dataset.node)
      .find((id) => id && !mine.has(id));
    const spot = over ? dropSpot(b.root, over, node.kind) : null;
    if (!spot || spot.parent === find(b.root, node.id)?.parent?.id) return;
    if (slotLayout(find(b.root, spot.parent)!.node, spot.slot) !== "free") return;
    const r = document.querySelector(`[data-node="${spot.parent}"]`)?.getBoundingClientRect();
    if (r) b.actions.move(node.id, spot, { x: clamp01((u.clientX - r.left) / r.width), y: clamp01((u.clientY - r.top) / r.height) });
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
}

function Knob({
  linked,
  label,
  onPointerDown,
  unscale = true,
}: {
  linked: boolean;
  label: string;
  onPointerDown: (e: PointerEvent) => void;
  // false where a parent already undoes the zoom
  unscale?: boolean;
}) {
  return (
    <button
      type="button"
      data-knob=""
      aria-label={label}
      onPointerDown={onPointerDown}
      style={unscale ? UNSCALE : undefined}
      className={cn(
        "grid size-5 cursor-crosshair place-items-center rounded-full border-2 border-studio shadow-md outline-none transition-transform duration-150 hover:scale-125 focus-visible:ring-2 focus-visible:ring-studio/50",
        linked ? "bg-studio text-white" : "bg-popover text-studio",
      )}
    >
      <Plus className="size-3" strokeWidth={3} />
    </button>
  );
}

// drawn over the whole board rather than inside the item, so no card or frame around it can clip it
function Float({ id, inside = false, children }: { id: string; inside?: boolean; children: ReactNode }) {
  const b = useBoard();
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    let raf = 0;
    let last = "";
    // the item moves with panning, zooming and its own layout, so it is followed every frame and only written when it moved
    const follow = () => {
      const el = document.querySelector(`[data-node="${id}"]`)?.getBoundingClientRect();
      const box = b.layer?.getBoundingClientRect();
      if (el && box && ref.current) {
        const under = !inside && el.top - box.top < 56;
        const x = inside ? el.left - box.left + 12 : el.left - box.left + el.width / 2;
        const y = inside ? el.top - box.top + 12 : under ? el.bottom - box.top + 8 : el.top - box.top - 8;
        const next = `translate(${x}px, ${y}px) translate(${inside ? "0, 0" : under ? "-50%, 0" : "-50%, -100%"})`;
        if (next !== last) ref.current.style.transform = last = next;
      }
      raf = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(raf);
  }, [id, inside, b.layer]);
  if (!b.layer) return null;
  return createPortal(
    <div ref={ref} onPointerDown={(e) => e.stopPropagation()} className="pointer-events-auto absolute top-0 left-0">
      {children}
    </div>,
    b.layer,
  );
}

function Toolbar({ node, free }: { node: Node; free: boolean }) {
  const b = useBoard();
  const def = definition(node.kind)!;
  const at = find(b.root, node.id);
  const parentLevel = at?.parent && definition(at.parent.kind)?.level;
  const layout = at?.parent && at.slot ? slotLayout(at.parent, at.slot) : undefined;
  const siblings = at?.parent && at.slot ? at.parent.slots[at.slot] : [];
  const row = layout === "row";

  const grab = (e: PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragFree(b, node, e);
  };

  const nudge = (e: KeyboardEvent) => {
    if (!node.place) return;
    const step = e.shiftKey ? 0.05 : 0.01;
    const by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!by) return;
    e.preventDefault();
    e.stopPropagation();
    b.actions.place(node.id, { x: clamp01(node.place.x + by[0]), y: clamp01(node.place.y + by[1]) });
  };

  const block = def.level === "block";
  const count = picked(b.selection).length;

  if (count > 1) {
    return (
      <Float id={node.id}>
        <div className={CHIP}>
          <span className="px-1.5 text-xs font-semibold">{count} selected</span>
          <button type="button" aria-label="Group them (Ctrl G)" title="Group (Ctrl G)" onClick={b.actions.group} className={CHIP_BUTTON}>
            <Group className="size-3.5" />
          </button>
          <button
            type="button"
            aria-label={`Remove all ${count}`}
            onClick={b.actions.removePicked}
            className={cn(CHIP_BUTTON, "hover:text-red-500")}
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      </Float>
    );
  }

  return (
    <Float id={node.id} inside={block}>
      <div className={CHIP}>
        {at?.parent && parentLevel !== "template" && (
          <button
            type="button"
            aria-label={`Select the ${definition(at.parent.kind)?.name}`}
            title="Select parent"
            onClick={() => b.actions.select(at.parent!.id)}
            className={CHIP_BUTTON}
          >
            <ArrowUpLeft className="size-3.5" />
          </button>
        )}
        {free && (
          <button
            type="button"
            aria-label={`Move ${def.name}. Drag it, or use the arrow keys`}
            onPointerDown={grab}
            onKeyDown={nudge}
            className={cn(CHIP_BUTTON, "cursor-grab active:cursor-grabbing")}
          >
            <GripVertical className="size-3.5" />
          </button>
        )}
        <span className={cn("px-1.5 text-xs font-semibold", node.master && "text-violet-500")}>
          {(node.master && b.root.slots.components?.find((c) => c.id === node.master)?.name) || def.name}
        </span>
        {!free && siblings.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Move earlier"
              disabled={at?.index === 0}
              onClick={() => b.actions.shift(node.id, -1)}
              className={CHIP_BUTTON}
            >
              {row ? <ArrowLeft className="size-3.5" /> : <ArrowUp className="size-3.5" />}
            </button>
            <button
              type="button"
              aria-label="Move later"
              disabled={at?.index === siblings.length - 1}
              onClick={() => b.actions.shift(node.id, 1)}
              className={CHIP_BUTTON}
            >
              {row ? <ArrowRight className="size-3.5" /> : <ArrowDown className="size-3.5" />}
            </button>
          </>
        )}
        {node.kind === "group" && (
          <button type="button" aria-label="Ungroup (Ctrl Shift G)" title="Ungroup (Ctrl Shift G)" onClick={() => b.actions.ungroup(node.id)} className={CHIP_BUTTON}>
            <Ungroup className="size-3.5" />
          </button>
        )}
        <button type="button" aria-label={`Duplicate ${def.name}`} onClick={() => b.actions.duplicate(node.id)} className={CHIP_BUTTON}>
          <Copy className="size-3.5" />
        </button>
        <button
          type="button"
          aria-label={`Remove ${def.name}`}
          onClick={() => b.actions.remove(node.id)}
          className={cn(CHIP_BUTTON, "hover:text-red-500")}
        >
          <Trash2 className="size-3.5" />
        </button>
      </div>
    </Float>
  );
}

function EditorChrome({ node, def, free, className, style, children }: ChromeProps) {
  const b = useBoard();
  const selected = picked(b.selection).includes(node.id);
  const target = b.dropAt === node.id;
  const backdrop = def.level === "background";
  const page = def.level === "page";
  const flush = page || def.level === "block";
  const wired = b.mode === "prototype" && !page && !backdrop && triggers(def).length > 0;

  return (
    <div
      data-node={node.id}
      style={style}
      onPointerDown={(e) => {
        // a background sits behind everything, so a click there means the page or block it belongs to
        if (backdrop) return;
        e.stopPropagation();
        if (e.shiftKey && b.mode === "design" && !page) return b.actions.pick(node.id);
        b.actions.select(node.id);
        if (free && b.mode === "design" && e.button === 0) dragFree(b, node, e, 4);
      }}
      onDragOver={(e) => {
        const hit = dropFor(b, node, e);
        if (!hit) return;
        e.preventDefault();
        e.stopPropagation();
        if (b.dropAt !== hit.target) b.setDropAt(hit.target);
      }}
      onDrop={(e) => {
        const hit = dropFor(b, node, e);
        b.setDropAt(null);
        if (!hit) return;
        e.preventDefault();
        e.stopPropagation();
        hit.apply();
      }}
      className={cn(
        className,
        "[outline-width:calc(2px/var(--z))]",
        flush ? "-outline-offset-2" : "rounded-xl outline-offset-4",
        selected
          ? "z-20 outline-solid outline-studio"
          : target
            ? "outline-solid outline-studio/70"
            : backdrop || page
              ? ""
              : cn("outline-dashed outline-transparent", `${INNERMOST}:outline-studio/45`),
        target && !selected && flush && "bg-studio/[0.03]",
        // hidden until an interaction shows it, so it is still there to edit
        !page && !backdrop && resolved(node).hidden === true && "opacity-40",
      )}
    >
      {children}
      {b.selection?.id === node.id && !page && !backdrop && b.mode === "design" && <Toolbar node={node} free={free} />}
      {wired && (
        <div
          className={cn(
            "absolute top-1/2 z-40 -translate-y-1/2 transition-opacity duration-150",
            flush ? "right-4" : "right-0 translate-x-[calc(100%+6px)]",
            selected || node.links.length ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        >
          <Knob linked={node.links.length > 0} label={`Connect ${def.name} to a page`} onPointerDown={(e) => b.startWire(e, node.id)} />
        </div>
      )}
    </div>
  );
}

function Frame({ page, index, count }: { page: Node; index: number; count: number }) {
  const b = useBoard();
  const [renaming, setRenaming] = useState(false);
  const selected = b.selection?.id === page.id;
  const name = String(page.props.name ?? "Page");
  const look = theme(b.root);

  return (
    <div className="absolute top-0" style={{ left: frameX(index, b.w), width: b.w }}>
      <div className="absolute bottom-full left-0 flex origin-bottom-left items-center gap-1 pb-2" style={UNSCALE}>
        {renaming ? (
          <input
            autoFocus
            aria-label="Page name"
            defaultValue={name}
            onBlur={(e) => {
              b.actions.setProp(page.id, "name", e.target.value.trim() || name);
              setRenaming(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
              if (e.key === "Escape") setRenaming(false);
            }}
            className="h-6 w-48 rounded-md bg-popover px-1.5 text-xs font-semibold shadow-sm ring-1 ring-brand outline-none"
          />
        ) : (
          <button
            type="button"
            title="Double click to rename"
            onClick={() => b.actions.select(page.id)}
            onDoubleClick={() => setRenaming(true)}
            className={cn(
              "cursor-pointer rounded-md px-1 py-0.5 text-xs font-semibold whitespace-nowrap outline-none select-none focus-visible:ring-1 focus-visible:ring-brand/60",
              selected ? "text-brand" : "text-foreground/50 hover:text-foreground",
            )}
          >
            {name}
            <span className="ml-1.5 font-medium text-foreground/30">{String(page.props.path ?? "")}</span>
          </button>
        )}
        {selected && b.mode === "design" && (
          <div className={cn(CHIP, "ml-1 shadow-sm")}>
            <button type="button" aria-label={`Move ${name} left`} disabled={index === 0} onClick={() => b.actions.shift(page.id, -1)} className={CHIP_BUTTON}>
              <ArrowLeft className="size-3.5" />
            </button>
            <button
              type="button"
              aria-label={`Move ${name} right`}
              disabled={index === count - 1}
              onClick={() => b.actions.shift(page.id, 1)}
              className={CHIP_BUTTON}
            >
              <ArrowRight className="size-3.5" />
            </button>
            <button type="button" aria-label={`Duplicate ${name}`} onClick={() => b.actions.duplicate(page.id)} className={CHIP_BUTTON}>
              <Copy className="size-3.5" />
            </button>
            <button
              type="button"
              aria-label={`Remove ${name}`}
              disabled={count === 1}
              onClick={() => b.actions.remove(page.id)}
              className={cn(CHIP_BUTTON, "hover:text-red-500")}
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        )}
        {b.mode === "prototype" && (
          <span className="ml-1">
            <Knob
              linked={page.links.length > 0}
              label={`Let ${name} move on by itself`}
              onPointerDown={(e) => b.startWire(e, page.id)}
              unscale={false}
            />
          </span>
        )}
      </div>

      <div
        data-frame={page.id}
        data-scheme={look["data-scheme"]}
        style={{ ...look.style, "--screen": `${b.screen}px` } as CSSProperties}
        className={cn(
          "relative overflow-hidden rounded-[18px] bg-background text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.05),0_16px_40px_-20px_rgba(0,0,0,0.25)] outline-offset-4 [outline-width:calc(2px/var(--z))]",
          selected ? "outline-solid outline-studio" : "outline-solid outline-transparent",
        )}
      >
        <NodeView node={page} />
        {!page.slots.blocks?.length && !page.slots.items?.length && (
          <div className="pointer-events-none absolute inset-x-0 top-[calc(var(--screen)/2)] -translate-y-1/2 text-center">
            <p style={UNSCALE} className="text-sm font-medium text-muted-foreground">
              Drop anything here
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// a cubic from a source to the nearer side of a page, with the arrow drawn by hand so it stays crisp at any zoom
function noodle(from: Point, frame: { x: number; y: number; w: number }, z: number) {
  const into = frame.x + frame.w / 2 < from.x ? -1 : 1;
  const end = { x: into === 1 ? frame.x : frame.x + frame.w, y: frame.y + 64 };
  const d = Math.min(260, Math.max(80, Math.abs(end.x - from.x) / 2));
  const c1 = { x: from.x + d, y: from.y };
  const c2 = { x: end.x - d * into, y: end.y };
  const a = 9 / z;
  return {
    path: `M ${from.x} ${from.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${end.x} ${end.y}`,
    arrow: `M ${end.x} ${end.y} L ${end.x - a * into} ${end.y - a * 0.6} L ${end.x - a * into} ${end.y + a * 0.6} Z`,
    // past the source's plus button, which is drawn on top of the start of the line
    back: `M ${from.x + 24 / z} ${from.y} L ${from.x + 24 / z + a} ${from.y - a * 0.6} L ${from.x + 24 / z + a} ${from.y + a * 0.6} Z`,
    mid: { x: (from.x + 3 * c1.x + 3 * c2.x + end.x) / 8, y: (from.y + 3 * c1.y + 3 * c2.y + end.y) / 8 },
  };
}

function Noodles({ anchors, z }: { anchors: Anchors; z: number }) {
  const b = useBoard();
  const sources: { node: Node; link: Node["links"][number] }[] = [];
  walk(b.root, (n) => n.links.forEach((link) => sources.push({ node: n, link })));
  const pageOf = (id: string) => {
    const hit = find(b.root, id);
    return hit && [...hit.path, hit.node].find((n) => n.id in anchors.frames)?.id;
  };
  const focus = b.selection?.id && pageOf(b.selection.id);
  // every link at once is spaghetti, so a focused page shows only its own and the rest stay a faint hint
  const shown = (node: Node, to: string) => !focus || focus === to || focus === pageOf(node.id);

  return (
    <>
      <svg className="pointer-events-none absolute top-0 left-0 z-40 overflow-visible" width={1} height={1}>
        {sources.map(({ node, link }) => {
          const from = anchors.sources[node.id];
          const frame = anchors.frames[link.to];
          if (!from || !frame || !shown(node, link.to)) return null;
          const { path, arrow, back } = noodle(from, frame, z);
          const active = b.selection?.link === link.id;
          const own = b.selection?.id === node.id;
          const faint = !focus || (!active && !own && b.selection?.id !== focus);
          return (
            <g key={link.id} className={cn("text-brand transition-opacity duration-200", faint ? "opacity-25 hover:opacity-100" : !active && !own && focus !== pageOf(node.id) && "opacity-60")}>
              <path
                d={path}
                fill="none"
                stroke="transparent"
                strokeWidth={14 / z}
                className="pointer-events-auto cursor-pointer"
                onClick={() => b.actions.select(node.id, link.id)}
              />
              <path d={path} fill="none" stroke="currentColor" strokeWidth={(active ? 3 : 2) / z} strokeLinecap="round" />
              <path d={arrow} fill="currentColor" />
              {twoWay(link) && <path d={back} fill="currentColor" />}
            </g>
          );
        })}
      </svg>

      {sources.map(({ node, link }) => {
        const from = anchors.sources[node.id];
        const frame = anchors.frames[link.to];
        const active = b.selection?.link === link.id;
        // anything that does not lead to a page is a chip beside its source, stacked when there are several
        const local = !(link.to in anchors.frames);
        if (!from || (!local && !active) || !shown(node, link.to)) return null;
        const row = node.links.filter((l) => !(l.to in anchors.frames)).indexOf(link);
        const at = local ? { x: from.x + 30 / z, y: from.y + (row * 30) / z } : noodle(from, frame, z).mid;
        const action = link.to === BACK ? "back" : actionOf(link);
        const target = local && action !== "back" && action !== "close" && find(b.root, link.to)?.node;
        return (
          <button
            key={link.id}
            type="button"
            onClick={() => b.actions.select(node.id, link.id)}
            style={{ left: at.x, top: at.y, ...UNSCALE }}
            className={cn(
              "absolute z-40 -translate-y-1/2 cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shadow-md outline-none",
              local ? "origin-left" : "-translate-x-1/2",
              active ? "btn-primary text-brand-foreground" : "bg-popover text-brand",
            )}
          >
            {triggerLabel(link.trigger)}
            {local && ` → ${ACTION_LABELS[action]}`}
            {target && target.id !== node.id && ` ${definition(target.kind)?.name}`}
          </button>
        );
      })}
    </>
  );
}

export default function StudioCanvas({
  root,
  selection,
  mode,
  drag,
  size,
  actions,
}: {
  root: Node;
  selection: Selection;
  mode: Mode;
  drag: Drag;
  size: Size;
  actions: BoardActions;
}) {
  const { w: W, h: SCREEN } = SIZES[size];
  const viewport = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const [cam, setCam] = useState<Camera>({ x: 48, y: 96, z: 0.5 });
  const camRef = useRef(cam);
  const [smooth, setSmooth] = useState(false);
  const [hand, setHand] = useState(false);
  const [wire, setWire] = useState<Wire | null>(null);
  const [dropAt, setDropAt] = useState<string | null>(null);
  const [guides, setGuides] = useState<Line[] | null>(null);
  const [layer, setLayer] = useState<HTMLDivElement | null>(null);
  const [anchors, setAnchors] = useState<Anchors>({ sources: {}, frames: {} });
  const pages = root.slots.pages ?? [];

  useEffect(() => {
    camRef.current = cam;
  }, [cam]);

  const zoomBy = (px: number, py: number, factor: number) =>
    setCam((c) => {
      const z = Math.min(2, Math.max(0.05, c.z * factor));
      const k = z / c.z;
      return { z, x: px - (px - c.x) * k, y: py - (py - c.y) * k };
    });

  const glide = (next: Camera) => {
    setSmooth(true);
    setCam(next);
    window.setTimeout(() => setSmooth(false), 450);
  };

  const fit = () => {
    const r = viewport.current?.getBoundingClientRect();
    if (!r) return;
    const width = frameX(pages.length, W) + GHOST;
    const height = Math.max(SCREEN, ...Object.values(anchors.frames).map((f) => f.h));
    const z = Math.min(1, Math.max(0.05, Math.min((r.width - 120) / width, (r.height - 160) / height)));
    glide({ z, x: (r.width - width * z) / 2, y: Math.max(64, (r.height - height * z) / 2) });
  };

  const center = (i: number) => {
    const r = viewport.current?.getBoundingClientRect();
    const z = camRef.current.z;
    if (r) glide({ z, x: r.width / 2 - (frameX(i, W) + W / 2) * z, y: camRef.current.y });
  };

  // the board opens on the first page, wide enough to work on, and again when the size being designed changes
  useLayoutEffect(() => {
    const r = viewport.current?.getBoundingClientRect();
    if (!r) return;
    const z = Math.min(1, Math.max(0.05, (r.width - 160) / W));
    setCam({ z, x: (r.width - W * z) / 2, y: 72 });
  }, [W]);

  // a page picked in the layers panel, or added off screen, is brought into view
  const selectedPage = pages.findIndex((p) => !!selection && !!find(p, selection.id));
  useEffect(() => {
    const r = viewport.current?.getBoundingClientRect();
    if (selectedPage < 0 || !r) return;
    const c = camRef.current;
    const mid = c.x + (frameX(selectedPage, W) + W / 2) * c.z;
    if (mid < 0 || mid > r.width) center(selectedPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new selection moves the camera
  }, [selectedPage]);

  // positions are read from the dom in world units, which panning and zooming do not change
  useLayoutEffect(() => {
    const w = world.current;
    if (!w) return;
    const measure = () => {
      const first = w.querySelector("[data-frame]");
      if (!first) return;
      const z = first.getBoundingClientRect().width / (first as HTMLElement).offsetWidth;
      const wr = w.getBoundingClientRect();
      const next: Anchors = { sources: {}, frames: {} };
      w.querySelectorAll<HTMLElement>("[data-frame]").forEach((f) => {
        const r = f.getBoundingClientRect();
        next.frames[f.dataset.frame!] = { x: (r.left - wr.left) / z, y: (r.top - wr.top) / z, w: r.width / z, h: r.height / z };
      });
      walk(root, (n) => {
        if (!n.links.length) return;
        const frame = next.frames[n.id];
        if (frame) return void (next.sources[n.id] = { x: frame.x + 160, y: frame.y - 16 });
        const r = w.querySelector(`[data-node="${n.id}"]`)?.getBoundingClientRect();
        if (r) next.sources[n.id] = { x: (r.right - wr.left) / z + 16, y: (r.top + r.height / 2 - wr.top) / z };
      });
      setAnchors((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    const raf = requestAnimationFrame(measure);
    const ro = new ResizeObserver(measure);
    w.querySelectorAll("[data-frame], [data-node]").forEach((f) => ro.observe(f));
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [root, mode, smooth, size]);

  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    // captured before any live scene sees it, so the wheel always moves the board
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const r = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) return zoomBy(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.01));
      setCam((c) => ({ ...c, x: c.x - (e.shiftKey ? e.deltaY : e.deltaX), y: c.y - (e.shiftKey ? 0 : e.deltaY) }));
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (editable(e.target) || e.code !== "Space") return;
      e.preventDefault();
      setHand(e.type === "keydown");
    };
    el.addEventListener("wheel", onWheel, { passive: false, capture: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    return () => {
      el.removeEventListener("wheel", onWheel, { capture: true });
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (editable(e.target) || !e.shiftKey) return;
      if (e.code === "Digit1") fit();
      if (e.code === "Digit0") {
        const r = viewport.current?.getBoundingClientRect();
        if (r) zoomBy(r.width / 2, r.height / 2, 1 / camRef.current.z);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const pan = (e: PointerEvent) => {
    const start = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y };
    let moved = false;
    const move = (m: globalThis.PointerEvent) => {
      moved ||= Math.hypot(m.clientX - start.x, m.clientY - start.y) > 3;
      setCam((c) => ({ ...c, x: start.cx + m.clientX - start.x, y: start.cy + m.clientY - start.y }));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      if (!moved && !hand) actions.select(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const toWorld = (cx: number, cy: number) => {
    const r = viewport.current!.getBoundingClientRect();
    const c = camRef.current;
    return { x: (cx - r.left - c.x) / c.z, y: (cy - r.top - c.y) / c.z };
  };

  const frameAt = (cx: number, cy: number) =>
    document
      .elementsFromPoint(cx, cy)
      .map((n) => n.closest<HTMLElement>("[data-frame],[data-ghost]"))
      .find(Boolean);

  const startWire = (e: PointerEvent, source: string) => {
    e.preventDefault();
    e.stopPropagation();
    const own = pages.find((p) => find(p, source))?.id;
    const from = anchors.sources[source] ?? toWorld(e.clientX, e.clientY);
    let pointer = { x: e.clientX, y: e.clientY };
    setWire({ source, from, to: from });
    const track = () => {
      const hit = frameAt(pointer.x, pointer.y);
      const over = hit?.dataset.frame ?? (hit ? "new" : undefined);
      setWire({ source, from, to: toWorld(pointer.x, pointer.y), over: over === own ? undefined : over });
    };
    const move = (m: globalThis.PointerEvent) => {
      pointer = { x: m.clientX, y: m.clientY };
      track();
    };
    // near an edge the board scrolls under the noodle, so a far page is always reachable
    const edge = window.setInterval(() => {
      const r = viewport.current?.getBoundingClientRect();
      if (!r) return;
      const push = (p: number, lo: number, hi: number) => (p < lo + 56 ? 14 : p > hi - 56 ? -14 : 0);
      const dx = push(pointer.x, r.left, r.right);
      const dy = push(pointer.y, r.top, r.bottom);
      if (!dx && !dy) return;
      camRef.current = { ...camRef.current, x: camRef.current.x + dx, y: camRef.current.y + dy };
      setCam(camRef.current);
      track();
    }, 16);
    const up = (u: globalThis.PointerEvent) => {
      window.clearInterval(edge);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setWire(null);
      const hit = frameAt(u.clientX, u.clientY);
      if (!hit) return;
      const to = hit.dataset.frame;
      if (to === own) return;
      actions.addLink(source, to ?? null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const showGuides = (lines: Line[] | null) => {
    const r = viewport.current?.getBoundingClientRect();
    setGuides(r && lines ? lines.map((l) => ({ x1: l.x1 - r.left, y1: l.y1 - r.top, x2: l.x2 - r.left, y2: l.y2 - r.top })) : null);
  };

  const board: Board = { root, selection, mode, drag, dropAt: drag ? dropAt : null, setDropAt, setGuides: showGuides, layer, w: W, screen: SCREEN, actions, startWire };

  return (
    <BoardContext.Provider value={board}>
      <ViewProvider value={{ Chrome: EditorChrome, fire: (node, event) => play(node.sounds[event]), size }}>
        <div
          ref={viewport}
          onPointerDown={(e) => {
            if (hand || e.button === 1 || e.target === e.currentTarget) pan(e);
          }}
          onDragLeave={(e) => e.target === e.currentTarget && setDropAt(null)}
          style={{
            "--studio": "var(--brand)",
            backgroundImage: "radial-gradient(circle, rgb(128 128 128 / 0.22) 1px, transparent 1.2px)",
            backgroundSize: `${24 * cam.z}px ${24 * cam.z}px`,
            backgroundPosition: `${cam.x}px ${cam.y}px`,
          } as CSSProperties}
          className={cn("relative size-full overflow-hidden select-none", hand && "cursor-grab active:cursor-grabbing")}
        >
          <div
            ref={world}
            style={{ transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.z})`, "--z": cam.z } as CSSProperties}
            className={cn("absolute top-0 left-0 origin-top-left", smooth && "transition-transform duration-[450ms] ease-out")}
          >
            {pages.map((page, i) => (
              <Frame key={page.id} page={page} index={i} count={pages.length} />
            ))}

            <div
              data-ghost=""
              onDragOver={(e) => {
                const level = drag?.kind && definition(drag.kind)?.level;
                if (level) e.preventDefault();
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (drag?.kind) actions.addPage(drag.kind);
              }}
              style={{ left: frameX(pages.length, W), width: GHOST, height: SCREEN }}
              className={cn(
                "absolute top-0 flex flex-col items-center justify-center gap-3 rounded-[18px] border-dashed text-center transition-colors duration-150 [border-width:calc(2px/var(--z))]",
                wire?.over === "new" ? "border-brand bg-brand/5" : "border-foreground/15",
              )}
            >
              <div style={UNSCALE} className="flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => actions.addPage()}
                  className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-popover px-4 text-[13px] font-semibold shadow-md outline-none transition-transform hover:scale-[1.03] focus-visible:ring-2 focus-visible:ring-brand/50 active:scale-[0.98]"
                >
                  <Plus className="size-4" />
                  New page
                </button>
                <p className="max-w-48 text-xs leading-relaxed font-medium text-muted-foreground">
                  {mode === "prototype" ? "Drop a noodle here to link a fresh page" : "or drop anything here to start one with it"}
                </p>
              </div>
            </div>

            {mode === "prototype" && <Noodles anchors={anchors} z={cam.z} />}

            {wire && (
              <svg className="pointer-events-none absolute top-0 left-0 z-50 overflow-visible text-brand" width={1} height={1}>
                <path
                  d={`M ${wire.from.x} ${wire.from.y} C ${wire.from.x + 120 / cam.z} ${wire.from.y}, ${wire.to.x - 120 / cam.z} ${wire.to.y}, ${wire.to.x} ${wire.to.y}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2 / cam.z}
                  strokeDasharray={`${6 / cam.z} ${5 / cam.z}`}
                />
                <circle cx={wire.to.x} cy={wire.to.y} r={5 / cam.z} fill="currentColor" />
              </svg>
            )}
          </div>

          {guides && (
            <svg className="pointer-events-none absolute inset-0 z-[55] size-full text-pink-500">
              {guides.map((l, i) => (
                <line key={i} {...l} stroke="currentColor" strokeWidth={1} />
              ))}
            </svg>
          )}

          <div ref={setLayer} className="pointer-events-none absolute inset-0 z-[58]" />

          {hand && <div className="absolute inset-0 z-[60]" onPointerDown={pan} />}

          <div className="absolute right-4 bottom-4 z-[61] flex items-center gap-0.5 rounded-full bg-popover/95 p-1 shadow-lg backdrop-blur">
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => {
                const r = viewport.current!.getBoundingClientRect();
                zoomBy(r.width / 2, r.height / 2, 1 / 1.25);
              }}
              className={CHIP_BUTTON}
            >
              <Minus className="size-3.5" />
            </button>
            <span className="w-11 text-center text-xs font-semibold tabular-nums">{Math.round(cam.z * 100)}%</span>
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => {
                const r = viewport.current!.getBoundingClientRect();
                zoomBy(r.width / 2, r.height / 2, 1.25);
              }}
              className={CHIP_BUTTON}
            >
              <Plus className="size-3.5" />
            </button>
            <button type="button" aria-label="Fit all pages (Shift 1)" onClick={fit} className={CHIP_BUTTON}>
              <Maximize className="size-3.5" />
            </button>
          </div>
        </div>
      </ViewProvider>
    </BoardContext.Provider>
  );
}
