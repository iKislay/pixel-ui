"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { ArrowLeft, ArrowRight, Copy, GripVertical, Maximize, Minus, Plus, Trash2, Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { BLANK, entry, screenName, triggerLabel } from "@/components/studio/catalog";
import { DRAG } from "@/components/studio/StudioLibrary";
import { Live, Surface, placeAt, play } from "@/components/studio/live";
import { BACK, clamp01, linksOf, type StudioElement, type StudioSection } from "@/lib/studio";

export const MOVE = "application/x-studio-move";

export type Selection = { section: string; element?: string; link?: string } | null;
export type Mode = "design" | "prototype";

export type CanvasActions = {
  select: (selection: Selection) => void;
  addSection: (entryId: string, at: number) => void;
  moveSection: (id: string, at: number) => void;
  removeSection: (id: string) => void;
  duplicateSection: (id: string) => void;
  renameSection: (id: string, name: string) => void;
  addElement: (entryId: string, sectionId: string | null, x: number, y: number) => void;
  moveElement: (sectionId: string, id: string, x: number, y: number) => void;
  transferElement: (sectionId: string, id: string, toSectionId: string, x: number, y: number) => void;
  duplicateElement: (sectionId: string, id: string) => void;
  removeElement: (sectionId: string, id: string) => void;
  setSound: (sectionId: string, elementId: string, event: string, name: string) => void;
  // a null destination makes a new blank screen to land on
  addLink: (sectionId: string, elementId: string | undefined, to: string | null) => void;
};

// a desktop viewport, so what sits on a screen here has the same proportions in the preview
const W = 1440;
const H = 900;
const GAP = 280;
const GHOST = 560;
const frameX = (i: number) => i * (W + GAP);

type Camera = { x: number; y: number; z: number };
type Point = { x: number; y: number };
type Wire = { section: string; element?: string; from: Point; to: Point; over?: string };

const accepts = (e: DragEvent, type: string) => e.dataTransfer.types.includes(type);

const editable = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));

// overlays drawn inside the zoomed world keep their on-screen size
const UNSCALE = { scale: "calc(1 / var(--z))" } as CSSProperties;

const CHIP =
  "flex items-center gap-0.5 whitespace-nowrap rounded-full bg-popover/95 p-1 text-foreground shadow-lg backdrop-blur";

const CHIP_BUTTON =
  "grid size-7 cursor-pointer place-items-center rounded-full text-foreground/50 outline-none transition-[color,background-color,transform] duration-150 hover:bg-foreground/[0.06] hover:text-foreground focus-visible:ring-1 focus-visible:ring-brand/60 active:scale-95 disabled:pointer-events-none disabled:opacity-30";

function Knob({ linked, label, onPointerDown }: { linked: boolean; label: string; onPointerDown: (e: PointerEvent) => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={onPointerDown}
      style={UNSCALE}
      className={cn(
        "grid size-5 cursor-crosshair place-items-center rounded-full border-2 border-brand shadow-md outline-none transition-[background-color,transform] duration-150 hover:scale-125 focus-visible:ring-2 focus-visible:ring-brand/50",
        linked ? "bg-brand text-brand-foreground" : "bg-popover text-brand",
      )}
    >
      <Plus className="size-3" strokeWidth={3} />
    </button>
  );
}

function EditorElement({
  el,
  section,
  index,
  mode,
  selected,
  actions,
  onWire,
}: {
  el: StudioElement;
  section: StudioSection;
  index: number;
  mode: Mode;
  selected: boolean;
  actions: CanvasActions;
  onWire: (e: PointerEvent, wire: Omit<Wire, "to">) => void;
}) {
  const e = entry(el.entry);
  const box = useRef<HTMLDivElement>(null);
  const [soundOver, setSoundOver] = useState(false);
  if (!e) return null;

  const grab = (ev: PointerEvent<HTMLButtonElement>) => {
    ev.preventDefault();
    const surface = ev.currentTarget.closest("[data-studio-section]")?.getBoundingClientRect();
    if (!surface) return;
    const start = { x: ev.clientX, y: ev.clientY, ox: el.x, oy: el.y };
    document.body.style.cursor = "grabbing";
    const move = (m: globalThis.PointerEvent) =>
      actions.moveElement(
        section.id,
        el.id,
        clamp01(start.ox + (m.clientX - start.x) / surface.width),
        clamp01(start.oy + (m.clientY - start.y) / surface.height),
      );
    const up = (u: globalThis.PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      document.body.style.removeProperty("cursor");
      const target = document
        .elementsFromPoint(u.clientX, u.clientY)
        .map((n) => n.closest<HTMLElement>("[data-studio-section]"))
        .find((n) => n && n.dataset.studioSection !== section.id);
      if (!target?.dataset.studioSection) return;
      const r = target.getBoundingClientRect();
      actions.transferElement(
        section.id,
        el.id,
        target.dataset.studioSection,
        clamp01((u.clientX - r.left) / r.width),
        clamp01((u.clientY - r.top) / r.height),
      );
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const nudge = (ev: KeyboardEvent) => {
    const step = ev.shiftKey ? 0.05 : 0.01;
    const by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[ev.key];
    if (by) {
      ev.preventDefault();
      actions.moveElement(section.id, el.id, clamp01(el.x + by[0]), clamp01(el.y + by[1]));
    }
    if (ev.key === "Delete" || ev.key === "Backspace") {
      ev.preventDefault();
      actions.removeElement(section.id, el.id);
    }
  };

  const sounds = Object.keys(el.sounds).length;
  const proto = mode === "prototype";

  return (
    <div
      data-studio-element={el.id}
      style={placeAt(el)}
      onPointerDownCapture={() => actions.select({ section: section.id, element: el.id })}
      onDragOver={(ev) => {
        if (!accepts(ev, DRAG.sound) || !e.events.length) return;
        ev.preventDefault();
        ev.stopPropagation();
        setSoundOver(true);
      }}
      onDragLeave={() => setSoundOver(false)}
      onDrop={(ev) => {
        setSoundOver(false);
        const name = ev.dataTransfer.getData(DRAG.sound);
        if (!name || !e.events.length) return;
        ev.preventDefault();
        ev.stopPropagation();
        play(name);
        actions.setSound(section.id, el.id, e.events[0], name);
      }}
      className={cn("group/el absolute -translate-x-1/2 -translate-y-1/2", selected ? "z-20" : "z-10 hover:z-20")}
    >
      <div
        ref={box}
        className={cn(
          "rounded-2xl outline-offset-8 transition-[outline-color] duration-150 [outline-width:calc(2px/var(--z))]",
          selected
            ? "outline-solid outline-brand"
            : soundOver
              ? "outline-solid outline-brand/60"
              : "outline-dashed outline-transparent group-hover/el:outline-foreground/30",
        )}
      >
        <Live item={el} />
      </div>

      {proto ? (
        <div
          className={cn(
            "absolute top-1/2 left-full -translate-y-1/2 pl-[calc(12px/var(--z))] transition-opacity duration-150",
            selected || el.links.length ? "opacity-100" : "opacity-0 group-hover/el:opacity-100 focus-within:opacity-100",
          )}
        >
          <Knob
            linked={el.links.length > 0}
            label={`Connect ${e.name} to a screen`}
            onPointerDown={(ev) => {
              const w = box.current?.offsetWidth ?? 0;
              onWire(ev, {
                section: section.id,
                element: el.id,
                from: { x: frameX(index) + el.x * W + w / 2 + 12, y: el.y * H },
              });
            }}
          />
        </div>
      ) : (
        <div
          className={cn(
            "absolute left-1/2 -translate-x-1/2 transition-opacity duration-150",
            el.y < 0.22 ? "top-full origin-top pt-3" : "bottom-full origin-bottom pb-3",
            selected
              ? "opacity-100"
              : "pointer-events-none opacity-0 group-hover/el:pointer-events-auto group-hover/el:opacity-100 focus-within:pointer-events-auto focus-within:opacity-100",
          )}
          style={UNSCALE}
        >
          <div className={CHIP}>
            <button
              type="button"
              aria-label={`Move ${e.name}. Drag it, or use the arrow keys`}
              onPointerDown={grab}
              onKeyDown={nudge}
              className={cn(CHIP_BUTTON, "cursor-grab active:cursor-grabbing")}
            >
              <GripVertical className="size-3.5" />
            </button>
            <span className="px-1 text-xs font-semibold">{e.name}</span>
            {sounds > 0 && (
              <span aria-label={`${sounds} ${sounds === 1 ? "sound" : "sounds"} set`} className="grid size-7 place-items-center text-brand">
                <Volume2 className="size-3.5" />
              </span>
            )}
            <button
              type="button"
              aria-label={`Duplicate ${e.name}`}
              onClick={() => actions.duplicateElement(section.id, el.id)}
              className={CHIP_BUTTON}
            >
              <Copy className="size-3.5" />
            </button>
            <button
              type="button"
              aria-label={`Remove ${e.name}`}
              onClick={() => actions.removeElement(section.id, el.id)}
              className={cn(CHIP_BUTTON, "hover:text-red-500")}
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Frame({
  section,
  sections,
  index,
  mode,
  selection,
  dragging,
  target,
  actions,
  onWire,
}: {
  section: StudioSection;
  sections: StudioSection[];
  index: number;
  mode: Mode;
  selection: Selection;
  dragging: string | null;
  target: boolean;
  actions: CanvasActions;
  onWire: (e: PointerEvent, wire: Omit<Wire, "to">) => void;
}) {
  const [over, setOver] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const e = entry(section.entry);
  if (!e) return null;
  const selected = selection?.section === section.id && !selection.element && !selection.link;
  const name = screenName(section, sections);

  return (
    <div className="group/frame absolute top-0" style={{ left: frameX(index), width: W, height: H }}>
      <div className="absolute bottom-full left-0 flex origin-bottom-left items-center gap-1 pb-2" style={UNSCALE}>
        {renaming ? (
          <input
            autoFocus
            aria-label="Screen name"
            defaultValue={section.name || name}
            onBlur={(ev) => {
              actions.renameSection(section.id, ev.target.value.trim());
              setRenaming(false);
            }}
            onKeyDown={(ev) => {
              if (ev.key === "Enter") ev.currentTarget.blur();
              if (ev.key === "Escape") setRenaming(false);
            }}
            className="h-6 w-48 rounded-md bg-popover px-1.5 text-xs font-semibold shadow-sm outline-none ring-1 ring-brand"
          />
        ) : (
          <span
            draggable
            role="button"
            tabIndex={0}
            title="Drag to reorder, double click to rename"
            onClick={() => actions.select({ section: section.id })}
            onDoubleClick={() => setRenaming(true)}
            onKeyDown={(ev) => ev.key === "Enter" && actions.select({ section: section.id })}
            onDragStart={(ev) => {
              ev.dataTransfer.setData(MOVE, section.id);
              ev.dataTransfer.effectAllowed = "move";
            }}
            className={cn(
              "cursor-pointer rounded-md px-1 py-0.5 text-xs font-semibold whitespace-nowrap outline-none select-none focus-visible:ring-1 focus-visible:ring-brand/60",
              selected ? "text-brand" : "text-foreground/50 hover:text-foreground",
            )}
          >
            {name}
          </span>
        )}
        {selected && mode === "design" && (
          <div className={cn(CHIP, "ml-1 shadow-sm")}>
            <button
              type="button"
              aria-label={`Move ${name} left`}
              disabled={index === 0}
              onClick={() => actions.moveSection(section.id, index - 1)}
              className={CHIP_BUTTON}
            >
              <ArrowLeft className="size-3.5" />
            </button>
            <button
              type="button"
              aria-label={`Move ${name} right`}
              disabled={index === sections.length - 1}
              onClick={() => actions.moveSection(section.id, index + 2)}
              className={CHIP_BUTTON}
            >
              <ArrowRight className="size-3.5" />
            </button>
            <button type="button" aria-label={`Duplicate ${name}`} onClick={() => actions.duplicateSection(section.id)} className={CHIP_BUTTON}>
              <Copy className="size-3.5" />
            </button>
            <button
              type="button"
              aria-label={`Remove ${name}`}
              onClick={() => actions.removeSection(section.id)}
              className={cn(CHIP_BUTTON, "hover:text-red-500")}
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        )}
      </div>

      <div
        className="size-full overflow-hidden rounded-[18px] shadow-[0_1px_2px_rgba(0,0,0,0.05),0_16px_40px_-20px_rgba(0,0,0,0.25)]"
        onClick={(ev) => {
          if (ev.target instanceof Element && ev.target.closest("[data-studio-element]")) return;
          actions.select({ section: section.id });
        }}
        onDragOver={(ev) => {
          if (!accepts(ev, DRAG.element)) return;
          ev.preventDefault();
          setOver(true);
        }}
        onDragLeave={(ev) => {
          if (!ev.currentTarget.contains(ev.relatedTarget as Node)) setOver(false);
        }}
        onDrop={(ev) => {
          setOver(false);
          const id = ev.dataTransfer.getData(DRAG.element);
          if (!id) return;
          ev.preventDefault();
          const r = ev.currentTarget.getBoundingClientRect();
          actions.addElement(id, section.id, (ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height);
        }}
      >
        <Surface section={section} className="size-full">
          {section.elements.map((el) => (
            <EditorElement
              key={el.id}
              el={el}
              section={section}
              index={index}
              mode={mode}
              selected={selection?.element === el.id}
              actions={actions}
              onWire={onWire}
            />
          ))}
        </Surface>
      </div>

      <div
        className={cn(
          "pointer-events-none absolute inset-0 z-20 rounded-[18px] outline-offset-0 transition-[outline-color,background-color] duration-150 [outline-width:calc(2px/var(--z))]",
          selected || target
            ? "outline-solid outline-brand"
            : over || dragging === "element"
              ? cn("outline-solid outline-brand/45", over && "bg-brand/5")
              : "outline-solid outline-transparent group-hover/frame:outline-brand/30",
          target && "bg-brand/5",
        )}
      />

      {mode === "prototype" && (
        <div
          className={cn(
            "absolute top-1/2 left-full z-30 -translate-y-1/2 pl-[calc(10px/var(--z))] transition-opacity duration-150",
            selected || section.links.length ? "opacity-100" : "opacity-0 group-hover/frame:opacity-100 focus-within:opacity-100",
          )}
        >
          <Knob
            linked={section.links.length > 0}
            label={`Connect ${name} to another screen`}
            onPointerDown={(ev) => onWire(ev, { section: section.id, from: { x: frameX(index) + W + 10, y: H / 2 } })}
          />
        </div>
      )}
    </div>
  );
}

// a cubic from a source point to the nearer side of a screen, with the arrow drawn by hand so it can stay crisp at any zoom
function noodle(from: Point, toIndex: number, z: number) {
  const left = frameX(toIndex);
  const into = left + W / 2 < from.x ? -1 : 1;
  const end = { x: into === 1 ? left : left + W, y: Math.min(H - 40, Math.max(40, from.y)) };
  const d = Math.min(260, Math.max(80, Math.abs(end.x - from.x) / 2));
  const c1 = { x: from.x + d, y: from.y };
  const c2 = { x: end.x - d * into, y: end.y };
  const a = 9 / z;
  return {
    path: `M ${from.x} ${from.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${end.x} ${end.y}`,
    arrow: `M ${end.x} ${end.y} L ${end.x - a * into} ${end.y - a * 0.6} L ${end.x - a * into} ${end.y + a * 0.6} Z`,
    mid: { x: (from.x + 3 * c1.x + 3 * c2.x + end.x) / 8, y: (from.y + 3 * c1.y + 3 * c2.y + end.y) / 8 },
  };
}

function Noodles({
  sections,
  selection,
  widths,
  z,
  actions,
}: {
  sections: StudioSection[];
  selection: Selection;
  widths: Record<string, number>;
  z: number;
  actions: CanvasActions;
}) {
  const focus = selection?.element ?? selection?.section;

  return (
    <>
      <svg className="pointer-events-none absolute top-0 left-0 z-40 overflow-visible" width={1} height={1}>
        {linksOf(sections).map(({ link, section, source }) => {
          const i = sections.indexOf(section);
          const el = section.elements.find((e) => e.id === source.id);
          const from = el
            ? { x: frameX(i) + el.x * W + (widths[el.id] ?? 0) / 2 + 12, y: el.y * H }
            : { x: frameX(i) + W + 10, y: H / 2 };
          const to = sections.findIndex((s) => s.id === link.to);
          if (to < 0) return null;
          const { path, arrow } = noodle(from, to, z);
          const active = selection?.link === link.id;
          const dim = !active && focus !== undefined && focus !== source.id;
          const select = () => actions.select({ section: section.id, element: el?.id, link: link.id });
          return (
            <g key={link.id} className={cn("text-brand transition-opacity duration-150", dim && "opacity-30")}>
              <path
                d={path}
                fill="none"
                stroke="transparent"
                strokeWidth={14 / z}
                className="pointer-events-auto cursor-pointer"
                onClick={select}
              />
              <path d={path} fill="none" stroke="currentColor" strokeWidth={(active ? 3 : 2) / z} strokeLinecap="round" />
              <path d={arrow} fill="currentColor" />
            </g>
          );
        })}
      </svg>

      {linksOf(sections).map(({ link, section, source }) => {
        const i = sections.indexOf(section);
        const el = section.elements.find((e) => e.id === source.id);
        const active = selection?.link === link.id;
        const from = el
          ? { x: frameX(i) + el.x * W + (widths[el.id] ?? 0) / 2 + 12, y: el.y * H }
          : { x: frameX(i) + W + 10, y: H / 2 };
        const to = sections.findIndex((s) => s.id === link.to);
        if (link.to !== BACK && !active) return null;
        if (link.to !== BACK && to < 0) return null;
        const at = link.to === BACK ? { x: from.x + 30 / z, y: from.y } : noodle(from, to, z).mid;
        return (
          <button
            key={link.id}
            type="button"
            onClick={() => actions.select({ section: section.id, element: el?.id, link: link.id })}
            style={{ left: at.x, top: at.y, ...UNSCALE }}
            className={cn(
              "absolute z-40 -translate-y-1/2 cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shadow-md outline-none",
              link.to === BACK ? "origin-left" : "-translate-x-1/2",
              active ? "btn-primary text-brand-foreground" : "bg-popover text-brand",
            )}
          >
            {triggerLabel(link.trigger)}
            {link.to === BACK && " → Back"}
          </button>
        );
      })}
    </>
  );
}

export default function StudioCanvas({
  sections,
  selection,
  mode,
  dragging,
  actions,
}: {
  sections: StudioSection[];
  selection: Selection;
  mode: Mode;
  dragging: string | null;
  actions: CanvasActions;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const [cam, setCam] = useState<Camera>({ x: 48, y: 96, z: 0.5 });
  const camRef = useRef(cam);
  const [smooth, setSmooth] = useState(false);
  const [hand, setHand] = useState(false);
  const [moving, setMoving] = useState(false);
  const [wire, setWire] = useState<Wire | null>(null);
  const [widths, setWidths] = useState<Record<string, number>>({});

  useEffect(() => {
    camRef.current = cam;
  }, [cam]);

  const zoomBy = (px: number, py: number, factor: number) =>
    setCam((c) => {
      const z = Math.min(2, Math.max(0.1, c.z * factor));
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
    const width = frameX(sections.length) + GHOST;
    const z = Math.min(1, Math.max(0.1, Math.min((r.width - 120) / width, (r.height - 160) / H)));
    glide({ z, x: (r.width - width * z) / 2, y: (r.height - H * z) / 2 + 12 });
  };

  const center = (i: number, z = camRef.current.z) => {
    const r = viewport.current?.getBoundingClientRect();
    if (r) glide({ z, x: r.width / 2 - (frameX(i) + W / 2) * z, y: (r.height - H * z) / 2 + 12 });
  };

  // the board opens on the first screen, large enough to work on
  useLayoutEffect(() => {
    const r = viewport.current?.getBoundingClientRect();
    if (!r) return;
    const z = Math.min(1, Math.max(0.1, Math.min((r.width - 160) / W, (r.height - 160) / H)));
    setCam({ z, x: (r.width - W * z) / 2, y: (r.height - H * z) / 2 + 12 });
  }, []);

  // something selected from the layers panel or added off screen is brought into view
  const selectedIndex = sections.findIndex((s) => s.id === selection?.section);
  useEffect(() => {
    const r = viewport.current?.getBoundingClientRect();
    if (selectedIndex < 0 || !r) return;
    const c = camRef.current;
    const mid = c.x + (frameX(selectedIndex) + W / 2) * c.z;
    if (mid < 0 || mid > r.width) center(selectedIndex);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new selection moves the camera
  }, [selectedIndex]);

  // live components size themselves (some only once their code loads), so noodles read each width as it settles
  useLayoutEffect(() => {
    const nodes = [...(world.current?.querySelectorAll<HTMLElement>("[data-studio-element] > div:first-child") ?? [])];
    const ro = new ResizeObserver(() =>
      setWidths((prev) => {
        const next = Object.fromEntries(nodes.map((n) => [n.parentElement?.dataset.studioElement ?? "", n.offsetWidth]));
        const same = Object.keys(next).length === Object.keys(prev).length && Object.entries(next).every(([k, v]) => prev[k] === v);
        return same ? prev : next;
      }),
    );
    nodes.forEach((n) => ro.observe(n));
    return () => ro.disconnect();
  }, [sections]);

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
      if (editable(e.target)) return;
      if (e.code === "Space") {
        e.preventDefault();
        setHand(e.type === "keydown");
      }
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
      .map((n) => n.closest<HTMLElement>("[data-studio-section],[data-ghost]"))
      .find(Boolean);

  const startWire = (e: PointerEvent, w: Omit<Wire, "to">) => {
    e.preventDefault();
    e.stopPropagation();
    setWire({ ...w, to: w.from });
    let pointer = { x: e.clientX, y: e.clientY };
    const track = () => {
      const hit = frameAt(pointer.x, pointer.y);
      const over = hit?.dataset.studioSection ?? (hit ? "new" : undefined);
      setWire({ ...w, to: toWorld(pointer.x, pointer.y), over: over === w.section ? undefined : over });
    };
    const move = (m: globalThis.PointerEvent) => {
      pointer = { x: m.clientX, y: m.clientY };
      track();
    };
    // near an edge the board scrolls under the noodle, so a far screen is always reachable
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
      const to = hit.dataset.studioSection;
      if (to === w.section) return;
      actions.addLink(w.section, w.element, to ?? null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const drop = (at: number, e: DragEvent) => {
    const add = e.dataTransfer.getData(DRAG.section);
    const move = e.dataTransfer.getData(MOVE);
    if (!add && !move) return;
    e.preventDefault();
    if (add) actions.addSection(add, at);
    else actions.moveSection(move, at);
  };

  const sectionDrag = dragging === "section" || moving;

  return (
    <div
      ref={viewport}
      onPointerDown={(e) => {
        if (hand || e.button === 1 || e.target === e.currentTarget) pan(e);
      }}
      onDragStart={(e) => accepts(e, MOVE) && setMoving(true)}
      onDragEnd={() => setMoving(false)}
      onDrop={() => setMoving(false)}
      style={{
        backgroundImage: "radial-gradient(circle, rgb(128 128 128 / 0.22) 1px, transparent 1.2px)",
        backgroundSize: `${24 * cam.z}px ${24 * cam.z}px`,
        backgroundPosition: `${cam.x}px ${cam.y}px`,
      }}
      className={cn("relative size-full overflow-hidden select-none", hand && "cursor-grab active:cursor-grabbing")}
    >
      <div
        ref={world}
        style={
          {
            transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.z})`,
            "--z": cam.z,
          } as CSSProperties
        }
        className={cn("absolute top-0 left-0 origin-top-left", smooth && "transition-transform duration-[450ms] ease-out")}
      >
        {sections.map((section, i) => (
          <Frame
            key={section.id}
            section={section}
            sections={sections}
            index={i}
            mode={mode}
            selection={selection}
            dragging={dragging}
            target={wire?.over === section.id}
            actions={actions}
            onWire={startWire}
          />
        ))}

        {sectionDrag &&
          Array.from({ length: sections.length + 1 }, (_, at) => <Gap key={at} at={at} onDrop={drop} />)}

        <div
          data-ghost=""
          onDragOver={(e) => {
            if (accepts(e, DRAG.section) || accepts(e, DRAG.element)) e.preventDefault();
          }}
          onDrop={(e) => {
            const s = e.dataTransfer.getData(DRAG.section);
            const el = e.dataTransfer.getData(DRAG.element);
            if (s) actions.addSection(s, sections.length);
            else if (el) actions.addElement(el, null, 0.5, 0.5);
          }}
          style={{ left: frameX(sections.length), width: GHOST, height: H }}
          className={cn(
            "absolute top-0 flex flex-col items-center justify-center gap-3 rounded-[18px] border-dashed text-center transition-colors duration-150 [border-width:calc(2px/var(--z))]",
            wire?.over === "new" ? "border-brand bg-brand/5" : "border-foreground/15",
          )}
        >
          <div style={UNSCALE} className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => actions.addSection(BLANK, sections.length)}
              className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-popover px-4 text-[13px] font-semibold shadow-md outline-none transition-transform hover:scale-[1.03] focus-visible:ring-2 focus-visible:ring-brand/50 active:scale-[0.98]"
            >
              <Plus className="size-4" />
              New screen
            </button>
            <p className="max-w-48 text-xs leading-relaxed font-medium text-muted-foreground">
              {mode === "prototype" ? "Drop a noodle here to link a fresh screen" : "or drop a screen or component here"}
            </p>
          </div>
        </div>

        {mode === "prototype" && <Noodles sections={sections} selection={selection} widths={widths} z={cam.z} actions={actions} />}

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
        <button type="button" aria-label="Fit all screens (Shift 1)" onClick={fit} className={CHIP_BUTTON}>
          <Maximize className="size-3.5" />
        </button>
      </div>
    </div>
  );
}

function Gap({ at, onDrop }: { at: number; onDrop: (at: number, e: DragEvent) => void }) {
  const [over, setOver] = useState(false);
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        setOver(false);
        onDrop(at, e);
      }}
      style={{ left: frameX(at) - GAP, width: GAP, height: H }}
      className="absolute top-0 z-50 grid place-items-center"
    >
      <div
        className={cn(
          "h-full rounded-full bg-brand transition-opacity duration-150 [width:calc(4px/var(--z))]",
          over ? "opacity-100" : "opacity-20",
        )}
      />
    </div>
  );
}
