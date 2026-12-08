"use client";

import { Fragment, useState, type DragEvent, type KeyboardEvent, type PointerEvent } from "react";
import { ArrowDown, ArrowUp, Copy, GripVertical, Link2, Trash2, Unlink, Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { BLANK, canConnect, entry } from "@/components/studio/catalog";
import { DRAG } from "@/components/studio/StudioLibrary";
import { Live, Surface, placeAt, play } from "@/components/studio/live";
import { clamp01, type StudioElement, type StudioSection } from "@/lib/studio";

export const MOVE = "application/x-studio-move";

export type Selection = { section: string; element?: string } | null;

export type CanvasActions = {
  select: (selection: Selection) => void;
  addSection: (entryId: string, at: number) => void;
  moveSection: (id: string, at: number) => void;
  shiftSection: (id: string, by: number) => void;
  removeSection: (id: string) => void;
  connect: (id: string, on: boolean) => void;
  addElement: (entryId: string, sectionId: string, x: number, y: number) => void;
  moveElement: (sectionId: string, id: string, x: number, y: number) => void;
  transferElement: (sectionId: string, id: string, toSectionId: string, x: number, y: number) => void;
  duplicateElement: (sectionId: string, id: string) => void;
  removeElement: (sectionId: string, id: string) => void;
  setSound: (sectionId: string, elementId: string, event: string, name: string) => void;
};

const accepts = (e: DragEvent, type: string) => e.dataTransfer.types.includes(type);

const CHIP =
  "flex items-center gap-0.5 whitespace-nowrap rounded-full bg-popover/95 p-1 text-foreground shadow-lg backdrop-blur";

const CHIP_BUTTON =
  "grid size-7 cursor-pointer place-items-center rounded-full text-foreground/50 outline-none transition-[color,background-color,transform] duration-150 hover:bg-foreground/[0.06] hover:text-foreground focus-visible:ring-1 focus-visible:ring-brand/60 active:scale-95 disabled:pointer-events-none disabled:opacity-30";

function SectionDrop({ at, active, onDrop }: { at: number; active: boolean; onDrop: (at: number, e: DragEvent) => void }) {
  const [over, setOver] = useState(false);

  return (
    <div className="relative z-40 h-0">
      <div
        onDragOver={(e) => {
          if (!accepts(e, DRAG.section) && !accepts(e, MOVE)) return;
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          setOver(false);
          onDrop(at, e);
        }}
        className={cn("absolute inset-x-0 -top-6 h-12", !active && "pointer-events-none")}
      >
        <div
          className={cn(
            "absolute inset-x-6 top-1/2 h-1 -translate-y-1/2 rounded-full bg-brand transition-opacity duration-150",
            over ? "opacity-100" : "opacity-0",
          )}
        />
      </div>
    </div>
  );
}

function EditorElement({
  el,
  sectionId,
  selected,
  actions,
}: {
  el: StudioElement;
  sectionId: string;
  selected: boolean;
  actions: CanvasActions;
}) {
  const e = entry(el.entry);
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
        sectionId,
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
        .find((n) => n && n.dataset.studioSection !== sectionId);
      if (!target?.dataset.studioSection) return;
      const r = target.getBoundingClientRect();
      actions.transferElement(
        sectionId,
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
      actions.moveElement(sectionId, el.id, clamp01(el.x + by[0]), clamp01(el.y + by[1]));
    }
    if (ev.key === "Delete" || ev.key === "Backspace") {
      ev.preventDefault();
      actions.removeElement(sectionId, el.id);
    }
  };

  const sounds = Object.keys(el.sounds).length;

  return (
    <div
      data-studio-element=""
      style={placeAt(el)}
      onPointerDownCapture={() => actions.select({ section: sectionId, element: el.id })}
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
        actions.setSound(sectionId, el.id, e.events[0], name);
      }}
      className={cn("group/el absolute -translate-x-1/2 -translate-y-1/2", selected ? "z-20" : "z-10 hover:z-20")}
    >
      <div
        className={cn(
          "rounded-2xl outline-offset-8 transition-[outline-color] duration-150",
          selected
            ? "outline-2 outline-brand"
            : soundOver
              ? "outline-2 outline-brand/60"
              : "outline-1 outline-transparent outline-dashed group-hover/el:outline-foreground/30",
        )}
      >
        <Live item={el} />
      </div>
      <div
        className={cn(
          "absolute left-1/2 -translate-x-1/2 transition-opacity duration-150",
          el.y < 0.22 ? "top-full pt-3" : "bottom-full pb-3",
          selected
            ? "opacity-100"
            : "pointer-events-none opacity-0 group-hover/el:pointer-events-auto group-hover/el:opacity-100 focus-within:pointer-events-auto focus-within:opacity-100",
        )}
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
            onClick={() => actions.duplicateElement(sectionId, el.id)}
            className={CHIP_BUTTON}
          >
            <Copy className="size-3.5" />
          </button>
          <button
            type="button"
            aria-label={`Remove ${e.name}`}
            onClick={() => actions.removeElement(sectionId, el.id)}
            className={cn(CHIP_BUTTON, "hover:text-red-500")}
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

function EditorSection({
  section,
  index,
  count,
  selection,
  dragging,
  actions,
}: {
  section: StudioSection;
  index: number;
  count: number;
  selection: Selection;
  dragging: string | null;
  actions: CanvasActions;
}) {
  const [over, setOver] = useState(false);
  const e = entry(section.entry);
  if (!e) return null;
  const selected = selection?.section === section.id && !selection.element;

  return (
    <div
      className="group/section relative"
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
      <Surface section={section} className={e.id === BLANK ? "h-[420px]" : "h-[560px]"}>
        {section.elements.map((el) => (
          <EditorElement
            key={el.id}
            el={el}
            sectionId={section.id}
            selected={selection?.element === el.id}
            actions={actions}
          />
        ))}
      </Surface>

      <div
        className={cn(
          "pointer-events-none absolute inset-0 z-20 transition-[box-shadow,background-color] duration-150",
          selected
            ? "shadow-[inset_0_0_0_2px_var(--brand)]"
            : over || dragging === "element"
              ? cn("shadow-[inset_0_0_0_2px_rgb(var(--brand-rgb)/0.45)]", over && "bg-brand/5")
              : "group-hover/section:shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)]",
        )}
      />

      <div
        className={cn(
          CHIP,
          "absolute top-3 left-3 z-30 pr-2 transition-opacity duration-150",
          !selected && "opacity-0 group-hover/section:opacity-100 focus-within:opacity-100",
        )}
      >
        <span
          draggable
          role="button"
          tabIndex={-1}
          aria-label={`Drag to reorder ${e.name}`}
          onDragStart={(ev) => {
            ev.dataTransfer.setData(MOVE, section.id);
            ev.dataTransfer.effectAllowed = "move";
          }}
          className={cn(CHIP_BUTTON, "cursor-grab active:cursor-grabbing")}
        >
          <GripVertical className="size-3.5" />
        </span>
        <span className="px-1 text-xs font-semibold">{e.name}</span>
        <button
          type="button"
          aria-label={`Move ${e.name} up`}
          disabled={index === 0}
          onClick={() => actions.shiftSection(section.id, -1)}
          className={CHIP_BUTTON}
        >
          <ArrowUp className="size-3.5" />
        </button>
        <button
          type="button"
          aria-label={`Move ${e.name} down`}
          disabled={index === count - 1}
          onClick={() => actions.shiftSection(section.id, 1)}
          className={CHIP_BUTTON}
        >
          <ArrowDown className="size-3.5" />
        </button>
        <button
          type="button"
          aria-label={`Remove ${e.name}`}
          onClick={() => actions.removeSection(section.id)}
          className={cn(CHIP_BUTTON, "hover:text-red-500")}
        >
          <Trash2 className="size-3.5" />
        </button>
      </div>
    </div>
  );
}

function Connector({ from, to, actions }: { from: StudioSection; to: StudioSection; actions: CanvasActions }) {
  const exit = entry(from.entry)?.exit;
  const name = entry(to.entry)?.name;
  if (!exit) return null;

  return (
    <div className="relative z-40 h-0">
      <button
        type="button"
        aria-pressed={from.connect}
        onClick={() => actions.connect(from.id, !from.connect)}
        className={cn(
          "absolute top-0 left-1/2 flex h-8 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold whitespace-nowrap shadow-lg outline-none transition-[background-color,color,transform] duration-150 focus-visible:ring-2 focus-visible:ring-brand/60 active:scale-[0.97]",
          from.connect ? "btn-primary text-brand-foreground" : "bg-popover text-foreground/60 hover:text-foreground",
        )}
      >
        {from.connect ? <Link2 className="size-3.5" /> : <Unlink className="size-3.5" />}
        {from.connect ? `${exit.label} ${name}` : `Connect: ${exit.label.toLowerCase()} ${name}`}
      </button>
    </div>
  );
}

export default function StudioCanvas({
  sections,
  selection,
  dragging,
  actions,
}: {
  sections: StudioSection[];
  selection: Selection;
  dragging: string | null;
  actions: CanvasActions;
}) {
  const [moving, setMoving] = useState(false);

  const drop = (at: number, e: DragEvent) => {
    const add = e.dataTransfer.getData(DRAG.section);
    const move = e.dataTransfer.getData(MOVE);
    if (!add && !move) return;
    e.preventDefault();
    if (add) actions.addSection(add, at);
    else actions.moveSection(move, at);
  };

  return (
    <div
      onDragStart={(e) => accepts(e, MOVE) && setMoving(true)}
      onDragEnd={() => setMoving(false)}
      onDrop={() => setMoving(false)}
      className="mx-auto w-full max-w-5xl overflow-hidden rounded-[28px] bg-background shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-16px_rgba(0,0,0,0.16)]"
    >
      {sections.map((section, i) => {
        const next = sections[i + 1];
        return (
          <Fragment key={section.id}>
            <SectionDrop at={i} active={dragging === "section" || moving} onDrop={drop} />
            <EditorSection
              section={section}
              index={i}
              count={sections.length}
              selection={selection}
              dragging={dragging}
              actions={actions}
            />
            {next && canConnect(section.entry, next.entry) && <Connector from={section} to={next} actions={actions} />}
          </Fragment>
        );
      })}
      <SectionDrop at={sections.length} active={dragging === "section" || moving} onDrop={drop} />
    </div>
  );
}
