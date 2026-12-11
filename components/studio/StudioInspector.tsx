"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Component, Group, Play, Plus, Trash2, Ungroup } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { TEXT_STYLES, type TextStyle } from "@/components/ui/text";
import SectionHeader from "@/components/preview/SectionHeader";
import { cn } from "@/lib/utils";
import { ACTION_LABELS, EASING_LABELS, TRANSITION_LABELS, triggerLabel } from "@/components/studio/labels";
import { SOUND_NAMES, play } from "@/components/studio/sound";
import { SCREEN, type Move } from "@/components/studio/StudioPlayer";
import { Thumb } from "@/components/studio/thumb";
import { picked, type Mode, type Selection } from "@/components/studio/StudioCanvas";
import { groupable } from "@/lib/design/group";
import { ACTIONS, actionOf, BACK, EASINGS, ON_ELEMENT, TRANSITIONS, type Interaction } from "@/lib/design/interaction";
import { find, resolved, slotLayout, walk, type Node } from "@/lib/design/node";
import { atSize, type Size } from "@/lib/design/responsive";
import {
  DEFINITIONS,
  FAMILIES,
  TEXT_STYLE_IDS,
  TEXT_STYLE_LABELS,
  accepts,
  canFlyInto,
  definition,
  editable,
  listed,
  family,
  isPart,
  triggers,
  type PropDef,
  type SlotDef,
  type Value,
} from "@/lib/design/registry";

export type InspectorActions = {
  select: (id: string | null, link?: string) => void;
  setProp: (id: string, name: string, value: Value) => void;
  setSound: (id: string, event: string, sound?: string) => void;
  swap: (id: string, kind: string) => void;
  addChild: (parentId: string, slot: string, kind: string) => void;
  setBackground: (ownerId: string, kind: string | null) => void;
  addInteraction: (id: string) => void;
  setLink: (id: string, linkId: string, patch: Partial<Interaction>) => void;
  removeLink: (id: string, linkId: string) => void;
  duplicate: (id: string) => void;
  remove: (id: string) => void;
  place: (id: string, place: { x: number; y: number }) => void;
  makeComponent: (id: string) => void;
  detach: (id: string) => void;
  resetSize: (id: string) => void;
  group: () => void;
  ungroup: (id: string) => void;
  removePicked: () => void;
};

const NONE = "none";
const SOUND_OPTIONS = [{ value: NONE, label: "None" }, ...SOUND_NAMES.map((n) => ({ value: n, label: n }))];
const LEVEL_LABELS: Record<string, string> = { page: "Page", block: "Block", background: "Background", template: "Template" };

const INPUT =
  "h-9 w-full rounded-xl bg-muted/60 px-3 text-[13px] font-medium outline-none placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-brand/60";

export function Segmented({
  label,
  options,
  value,
  onChange,
  labels,
}: {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
  labels?: Record<string, string>;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-xl bg-muted/60 p-1">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={value === option}
          onClick={() => onChange(option)}
          className={cn(
            "flex-1 cursor-pointer rounded-lg px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-all outline-none focus-visible:ring-1 focus-visible:ring-brand/60",
            value === option ? "bg-popover font-semibold text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {labels?.[option] ?? option.charAt(0).toUpperCase() + option.slice(1)}
        </button>
      ))}
    </div>
  );
}

function Field({ label, value, children }: { label: string; value?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <SectionHeader title={label} />
        {value && <span className="text-xs font-medium text-muted-foreground tabular-nums">{value}</span>}
      </div>
      {children}
    </div>
  );
}

// every style drawn in itself, so the choice is made by eye
function TextStyles({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div role="radiogroup" aria-label="Text style" className="grid grid-cols-3 gap-1.5">
      {TEXT_STYLE_IDS.map((id) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={value === id}
          onClick={() => onChange(id)}
          className={cn(
            "flex h-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl bg-muted/60 outline-none transition-colors hover:bg-muted focus-visible:ring-1 focus-visible:ring-brand/60",
            value === id && "bg-popover shadow-xs ring-1 ring-brand",
          )}
        >
          <span style={TEXT_STYLES[id as TextStyle]} className="text-xl">
            Aa
          </span>
          <span className="text-[10px] font-medium text-muted-foreground">{TEXT_STYLE_LABELS[id]}</span>
        </button>
      ))}
    </div>
  );
}

function Control({ prop, value, onChange }: { prop: PropDef; value: Value; onChange: (value: Value) => void }) {
  if (prop.kind === "text-style") return <TextStyles value={String(value)} onChange={onChange} />;
  if (prop.kind === "list") {
    return (
      <div className="flex flex-col gap-1.5">
        <textarea
          aria-label={prop.label}
          value={String(value)}
          rows={Math.min(8, Math.max(3, String(value).split("\n").length))}
          onChange={(e) => onChange(e.target.value)}
          className="w-full resize-none rounded-xl bg-muted/60 px-3 py-2 text-[13px] leading-relaxed font-medium outline-none placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-brand/60"
        />
        <p className="text-[11px] text-muted-foreground">One per line{prop.hint ? `. ${prop.hint}` : ""}</p>
      </div>
    );
  }
  if (prop.kind === "text") {
    return <input aria-label={prop.label} value={String(value)} onChange={(e) => onChange(e.target.value)} className={INPUT} />;
  }
  if (prop.kind === "color") {
    return (
      <label className="flex h-9 cursor-pointer items-center gap-2.5 rounded-xl bg-muted/60 px-2 text-[13px] font-medium focus-within:ring-1 focus-within:ring-brand/60">
        <input
          type="color"
          aria-label={prop.label}
          value={String(value)}
          onChange={(e) => onChange(e.target.value)}
          className="size-6 cursor-pointer rounded-md border-0 bg-transparent p-0 [&::-webkit-color-swatch]:rounded-md [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
        />
        <span className="font-mono text-xs uppercase">{String(value)}</span>
      </label>
    );
  }
  if (prop.kind === "toggle") {
    return <Segmented label={prop.label} options={["on", "off"]} value={value ? "on" : "off"} onChange={(v) => onChange(v === "on")} />;
  }
  if (prop.kind === "range") {
    return <Slider aria-label={prop.label} value={Number(value)} min={prop.min} max={prop.max} step={prop.step} onValueChange={onChange} />;
  }
  if (prop.options.length <= 4) return <Segmented label={prop.label} options={prop.options} value={String(value)} onChange={onChange} />;
  return (
    <Select
      aria-label={prop.label}
      options={prop.options.map((o) => ({ value: o, label: o }))}
      value={String(value)}
      onValueChange={onChange}
      className="w-full"
    />
  );
}

let flips = 0;

function Card({ move }: { move: Move }) {
  const [brand] = useState(() => ++flips % 2 === 0);
  return (
    <motion.div
      custom={move}
      variants={SCREEN}
      initial="enter"
      animate="center"
      exit="exit"
      className={cn(
        "absolute inset-0 grid place-items-center rounded-lg text-[10px] font-semibold",
        brand ? "bg-brand text-brand-foreground" : "bg-popover text-muted-foreground shadow-xs",
      )}
    >
      {brand ? "Next" : "Now"}
    </motion.div>
  );
}

// a tiny stage that keeps replaying the chosen animation, so timing is felt rather than guessed
function MotionPreview({ move }: { move: Move }) {
  const [run, setRun] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setRun((r) => r + 1), Math.max(1400, move.duration + 900));
    return () => clearInterval(t);
  }, [move.duration]);

  return (
    <div className="relative h-24 w-full overflow-hidden rounded-xl bg-muted/60 p-3">
      <div className="relative size-full overflow-hidden rounded-lg">
        <AnimatePresence initial={false} custom={move}>
          <Card key={`${run}-${move.transition}-${move.duration}-${move.easing}`} move={move} />
        </AnimatePresence>
      </div>
    </div>
  );
}

const pageName = (p: Node) => String(p.props.name ?? "Page");

// a kind name, plus the words it shows so two buttons can be told apart
const elementName = (n: Node) => {
  const v = resolved(n);
  const words = [v.content, v.label, v.headline, v.title].find((w) => typeof w === "string" && w);
  const name = definition(n.kind)?.name ?? n.kind;
  return words ? `${name}: ${String(words).slice(0, 24)}` : name;
};

// everything on a page an interaction can act on
const elementsOf = (page?: Node) => {
  const out: Node[] = [];
  if (page) walk(page, (n) => n !== page && (definition(n.kind)?.level === "block" || isPart(definition(n.kind)?.level)) && out.push(n));
  return out;
};

function LinkCard({
  link,
  owner,
  pages,
  ownPage,
  elements,
  open,
  onOpen,
  onChange,
  onRemove,
}: {
  link: Interaction;
  owner: Node;
  pages: Node[];
  ownPage?: string;
  elements: Node[];
  open: boolean;
  onOpen: () => void;
  onChange: (patch: Partial<Interaction>) => void;
  onRemove: () => void;
}) {
  const def = definition(owner.kind);
  const back = link.to === BACK;
  const action = back ? "back" : actionOf(link);
  const onElement = ON_ELEMENT.includes(actionOf(link));
  const dest = pages.find((p) => p.id === link.to);
  const element = elements.find((e) => e.id === link.to);
  const moves = action === "navigate" || action === "back";
  // a fly-through only lands where the destination opens on a block this one can fly into
  const flyable = (page?: Node) => !!page && canFlyInto(owner.kind, page.slots.blocks?.[0]?.kind ?? "");
  const allowed = TRANSITIONS.filter((t) => t !== "fly-through" || flyable(dest));

  if (!open) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full cursor-pointer items-center gap-2 rounded-xl bg-muted/60 px-3 py-2.5 text-left text-xs font-medium outline-none transition-colors hover:bg-muted focus-visible:ring-1 focus-visible:ring-brand/60"
      >
        <span className="shrink-0 font-semibold">{triggerLabel(link.trigger)}</span>
        <ArrowRight className="size-3 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate text-muted-foreground">
          {ACTION_LABELS[action]}
          {dest && ` ${pageName(dest)}`}
          {element && ` ${element.id === owner.id ? "itself" : elementName(element)}`}
        </span>
      </button>
    );
  }

  const targets = pages.filter((p) => p.id !== ownPage);

  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-muted/30 p-3 ring-1 ring-brand/40">
      <Field label="Trigger">
        <Select
          aria-label="Trigger"
          options={(def ? triggers(def) : []).map((t) => ({ value: t, label: triggerLabel(t) }))}
          value={link.trigger}
          onValueChange={(trigger) => onChange({ trigger })}
          className="w-full"
        />
      </Field>

      <Field label="Action">
        <Select
          aria-label="Action"
          options={["navigate", "back", ...ACTIONS.filter((a) => a !== "navigate")].map((a) => ({ value: a, label: ACTION_LABELS[a] }))}
          value={action}
          onValueChange={(v) => {
            const page = dest ?? targets[0];
            const pick = element ?? (definition(owner.kind)?.level === "page" ? elements[0] : owner);
            if (v === "back") onChange({ to: BACK, action: undefined, transition: link.transition === "fly-through" ? "dissolve" : link.transition });
            else if (v === "close") onChange({ to: "", action: "close" });
            else if ((v === "navigate" || v === "overlay") && page) onChange({ to: page.id, action: v === "overlay" ? "overlay" : undefined });
            else if (pick) onChange({ to: pick.id, action: v as Interaction["action"] });
          }}
          className="w-full"
        />
        {(action === "navigate" || action === "overlay") && (
          <Select
            aria-label="Destination"
            options={targets.map((p) => ({ value: p.id, label: pageName(p) }))}
            value={link.to}
            onValueChange={(to) => {
              const fits = link.transition !== "fly-through" || flyable(pages.find((p) => p.id === to));
              onChange({ to, ...(fits ? {} : { transition: "dissolve" }) });
            }}
            className="w-full"
          />
        )}
        {onElement && (
          <Select
            aria-label="Element"
            options={elements.map((e) => ({ value: e.id, label: e.id === owner.id ? `${elementName(e)} (itself)` : elementName(e) }))}
            value={link.to}
            onValueChange={(to) => onChange({ to })}
            className="w-full"
          />
        )}
        {onElement && action !== "scroll" && action !== "shake" && (
          <p className="text-xs leading-relaxed text-muted-foreground">Turn on Starts hidden on an element to show it later.</p>
        )}
      </Field>

      {action === "navigate" && link.to !== BACK && (
        <Field label="Direction">
          <Segmented
            label="Direction"
            options={["both", "one"]}
            labels={{ both: "Both ways", one: "One way" }}
            value={link.oneWay ? "one" : "both"}
            onChange={(v) => onChange({ oneWay: v === "one" ? true : undefined })}
          />
          {!link.oneWay && (
            <p className="text-xs leading-relaxed text-muted-foreground">
              The page it opens shows a Back button, and Backspace or scrolling up at its top goes back too.
            </p>
          )}
        </Field>
      )}

      {moves && (
        <Field label="Animation">
          <Select
            aria-label="Animation"
            options={allowed.map((t) => ({ value: t, label: TRANSITION_LABELS[t] }))}
            value={link.transition}
            onValueChange={(transition) => onChange({ transition: transition as Interaction["transition"] })}
            className="w-full"
          />
          {link.transition !== "instant" && <MotionPreview move={link} />}
          {def?.flyInto && !allowed.includes("fly-through") && (
            <p className="text-xs leading-relaxed text-muted-foreground">
              Fly through needs a page that opens on {def.flyInto.map((k) => definition(k)?.name).join(" or ")}.
            </p>
          )}
        </Field>
      )}

      {moves && link.transition !== "instant" && (
        <>
          <Field label="Duration" value={`${link.duration}ms`}>
            <Slider aria-label="Duration" value={link.duration} min={50} max={2000} step={50} onValueChange={(duration) => onChange({ duration })} />
          </Field>
          <Field label="Easing">
            <Segmented
              label="Easing"
              options={EASINGS}
              labels={EASING_LABELS}
              value={link.easing}
              onChange={(easing) => onChange({ easing: easing as Interaction["easing"] })}
            />
          </Field>
        </>
      )}

      <Field label={link.trigger === "after-delay" ? "Wait" : "Delay"} value={`${link.delay}ms`}>
        <Slider aria-label="Delay" value={link.delay} min={0} max={5000} step={100} onValueChange={(delay) => onChange({ delay })} />
      </Field>

      <Button size="sm" variant="ghost" onClick={onRemove} className="text-red-500 hover:text-red-600">
        <Trash2 className="size-3.5" />
        Remove interaction
      </Button>
    </div>
  );
}

function Slot({ node, slot, actions }: { node: Node; slot: SlotDef; actions: InspectorActions }) {
  const kids = node.slots[slot.name] ?? [];
  const full = slot.max !== undefined && kids.length >= slot.max;
  const options = DEFINITIONS.filter((d) => listed(d) && accepts(slot, d.kind));

  if (slot.name === "background") {
    const current = kids[0];
    return (
      <Field label={slot.label}>
        <div className="flex items-center gap-2">
          <Select
            aria-label={slot.label}
            options={[{ value: NONE, label: "None" }, ...options.map((d) => ({ value: d.kind, label: d.name }))]}
            value={current?.kind ?? NONE}
            onValueChange={(kind) => actions.setBackground(node.id, kind === NONE ? null : kind)}
            className="min-w-0 flex-1"
          />
          {current && (
            <Button size="sm" variant="secondary" onClick={() => actions.select(current.id)}>
              Edit
            </Button>
          )}
        </div>
      </Field>
    );
  }

  return (
    <Field label={slot.label} value={slot.max ? `${kids.length}/${slot.max}` : undefined}>
      <div className="flex flex-col gap-1">
        {kids.map((kid) => (
          <button
            key={kid.id}
            type="button"
            onClick={() => actions.select(kid.id)}
            className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-foreground/70 outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-1 focus-visible:ring-brand/60"
          >
            <span className="font-semibold">{definition(kid.kind)?.name}</span>
            <span className="min-w-0 flex-1 truncate text-muted-foreground">
              {String(resolved(kid).content ?? resolved(kid).label ?? "")}
            </span>
          </button>
        ))}
        {!full && (
          <Select
            aria-label={`Add to ${slot.label}`}
            placeholder={`Add to ${slot.label.toLowerCase()}`}
            options={options.map((d) => ({ value: d.kind, label: d.family ? `${FAMILIES[d.family]} · ${d.name}` : d.name }))}
            value=""
            onValueChange={(kind) => actions.addChild(node.id, slot.name, kind)}
            className="w-full"
          />
        )}
      </div>
    </Field>
  );
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const ANCHORS = [0, 0.5, 1].flatMap((y) => [0, 0.5, 1].map((x) => ({ x, y })));
const ANCHOR_NAMES = ["Top left", "Top", "Top right", "Left", "Center", "Right", "Bottom left", "Bottom", "Bottom right"];

// snaps to a corner, an edge or the middle, keeping a margin measured from the thing's real size
function Position({ node, onPlace }: { node: Node; onPlace: (place: { x: number; y: number }) => void }) {
  const place = node.place ?? { x: 0.5, y: 0.5 };

  const snap = (a: { x: number; y: number }) => {
    const el = document.querySelector<HTMLElement>(`[data-node="${node.id}"]`);
    const box = el?.parentElement;
    const mx = el && box ? (el.offsetWidth / 2 + 32) / box.offsetWidth : 0.1;
    const my = el && box ? (el.offsetHeight / 2 + 32) / box.offsetHeight : 0.1;
    const at = (v: number, m: number) => (v === 0 ? m : v === 1 ? 1 - m : 0.5);
    onPlace({ x: clamp01(at(a.x, mx)), y: clamp01(at(a.y, my)) });
  };

  return (
    <Field label="Position">
      <div className="flex flex-col gap-3">
        <div role="group" aria-label="Snap to" className="grid w-fit grid-cols-3 gap-1 rounded-xl bg-muted/60 p-1.5">
          {ANCHORS.map((a, i) => (
            <button
              key={i}
              type="button"
              aria-label={ANCHOR_NAMES[i]}
              title={ANCHOR_NAMES[i]}
              onClick={() => snap(a)}
              className="group grid size-7 cursor-pointer place-items-center rounded-lg outline-none transition-colors hover:bg-popover focus-visible:ring-1 focus-visible:ring-brand/60"
            >
              <span className="size-1.5 rounded-full bg-foreground/30 transition-colors group-hover:bg-brand" />
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3">
          {(["x", "y"] as const).map((axis) => (
            <div key={axis} className="flex items-center gap-2">
              <span className="w-3 text-xs font-semibold text-muted-foreground uppercase">{axis}</span>
              <Slider
                aria-label={`Position ${axis}`}
                value={Math.round(place[axis] * 100)}
                min={0}
                max={100}
                onValueChange={(v) => onPlace({ ...place, [axis]: v / 100 })}
                className="min-w-0 flex-1"
              />
            </div>
          ))}
        </div>
      </div>
    </Field>
  );
}

function Header({ node }: { node: Node }) {
  const def = definition(node.kind)!;
  const kind = def.family ? FAMILIES[def.family] : (LEVEL_LABELS[def.level] ?? def.level);
  return (
    <div className="flex flex-col gap-1.5">
      <SectionHeader title={kind} />
      <h2 className="text-[15px] font-semibold">{def.level === "page" ? pageName(node) : def.name}</h2>
      <p className="text-[13px] leading-relaxed text-muted-foreground">{def.description}</p>
      {def.href && (
        <Link
          href={def.href}
          className="w-fit text-xs font-medium text-foreground/70 underline decoration-foreground/20 underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground"
        >
          Open the docs
        </Link>
      )}
    </div>
  );
}

export default function StudioInspector({
  mode,
  size,
  root,
  selection,
  actions,
}: {
  mode: Mode;
  size: Size;
  root: Node;
  selection: Selection;
  actions: InspectorActions;
}) {
  const found = selection ? find(root, selection.id) : undefined;
  // shown as it lays out on the size being designed
  const node = found && atSize(found.node, size);
  const def = node && definition(node.kind);
  const pages = root.slots.pages ?? [];

  if (!found || !node || !def || def.level === "template") {
    return (
      <div className="flex flex-col gap-4 p-6">
        <SectionHeader title="Studio" />
        {mode === "design" ? (
          <>
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              A template holds pages, a page stacks blocks, and blocks are built from primitives. Select anything on the board to
              change its style, what sits in its slots, and the sound each of its moments makes.
            </p>
            <SectionHeader title="Site theme" />
            {definition(root.kind)!
              .props.filter(editable)
              .map((prop) => (
                <Field key={prop.name} label={prop.label} value={prop.kind === "range" ? `${resolved(root)[prop.name]}px` : undefined}>
                  <Control prop={prop} value={resolved(root)[prop.name]} onChange={(v) => actions.setProp(root.id, prop.name, v)} />
                </Field>
              ))}
          </>
        ) : (
          <p className="text-[13px] leading-relaxed text-muted-foreground">
            Anything that can react has a blue knob. Drag it onto a page to link them, then pick the trigger and the animation
            here. A page&rsquo;s own knob lets it move on by itself.
          </p>
        )}
      </div>
    );
  }

  const many = picked(selection);
  if (many.length > 1 && mode === "design") {
    const ok = groupable(root, many);
    return (
      <div className="flex flex-col gap-4 p-6">
        <SectionHeader title="Selection" />
        <h2 className="text-[15px] font-semibold">{many.length} items</h2>
        <p className="text-[13px] leading-relaxed text-muted-foreground">
          {ok
            ? "Group them to move them as one and lay them out in a column, a row or freely. Shift click to add or drop one."
            : "Blocks and pages cannot go in a group. Shift click to drop them from the selection."}
        </p>
        <Button size="sm" disabled={!ok} onClick={actions.group}>
          <Group className="size-3.5" />
          Group
        </Button>
        <Button size="sm" variant="ghost" onClick={actions.removePicked} className="text-red-500 hover:text-red-600">
          Remove all {many.length}
        </Button>
      </div>
    );
  }

  const values = resolved(node);
  const ownPage = [...found.path, node].find((n) => definition(n.kind)?.level === "page")?.id;

  if (mode === "prototype") {
    return (
      <div className="flex flex-col gap-6 p-6 pb-16">
        <Header node={node} />
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <SectionHeader title="Interactions" />
            <button
              type="button"
              aria-label="Add an interaction"
              disabled={!triggers(def).length}
              onClick={() => actions.addInteraction(node.id)}
              className="grid size-7 cursor-pointer place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-1 focus-visible:ring-brand/60 disabled:pointer-events-none disabled:opacity-30"
            >
              <Plus className="size-4" />
            </button>
          </div>
          {!triggers(def).length && <p className="text-xs leading-relaxed text-muted-foreground">This one has nothing to react to.</p>}
          {triggers(def).length > 0 && node.links.length === 0 && (
            <p className="text-xs leading-relaxed text-muted-foreground">None yet. Drag the blue knob onto a page, or add one here.</p>
          )}
          {node.links.map((l) => (
            <LinkCard
              key={l.id}
              link={l}
              owner={node}
              pages={pages}
              ownPage={ownPage}
              elements={elementsOf(pages.find((p) => p.id === ownPage))}
              open={selection?.link === l.id || node.links.length === 1}
              onOpen={() => actions.select(node.id, l.id)}
              onChange={(patch) => actions.setLink(node.id, l.id, patch)}
              onRemove={() => actions.removeLink(node.id, l.id)}
            />
          ))}
        </div>
      </div>
    );
  }

  const styles = def.family && def.level === "primitive" ? family(def.family) : [];
  const placed = !!found.parent && !!found.slot && slotLayout(found.parent, found.slot) === "free";

  return (
    <div className="flex flex-col gap-6 p-6 pb-16">
      <Header node={node} />

      {styles.length > 1 && (
        <Field label="Style">
          <div role="radiogroup" aria-label="Style" className="grid grid-cols-2 gap-1.5">
            {styles.map((s) => (
              // a div, since the live thumbnail inside can hold buttons of its own
              <div
                key={s.kind}
                role="radio"
                tabIndex={0}
                aria-checked={s.kind === node.kind}
                aria-label={s.name}
                onClick={() => s.kind !== node.kind && actions.swap(node.id, s.kind)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), s.kind !== node.kind && actions.swap(node.id, s.kind))}
                className={cn(
                  "group flex cursor-pointer flex-col gap-1 rounded-xl p-1 outline-none focus-visible:ring-1 focus-visible:ring-brand/60",
                  s.kind === node.kind && "bg-popover shadow-xs ring-1 ring-brand",
                )}
              >
                <Thumb kind={s.kind} className="h-14 w-full" />
                <span className="truncate px-1 text-[11px] font-medium text-foreground/70">{s.name}</span>
              </div>
            ))}
          </div>
        </Field>
      )}

      {node.kind === "group" && (
        <Button size="sm" variant="secondary" onClick={() => actions.ungroup(node.id)}>
          <Ungroup className="size-3.5" />
          Ungroup
        </Button>
      )}

      {(def.level === "block" || isPart(def.level)) &&
        (node.master ? (
          <div className="flex items-center gap-3 rounded-xl bg-violet-500/10 px-3 py-2.5">
            <Component className="size-4 shrink-0 text-violet-500" />
            <p className="min-w-0 flex-1 text-xs leading-relaxed text-foreground/80">
              A copy of <span className="font-semibold">{root.slots.components?.find((c) => c.id === node.master)?.name}</span>. Edits here
              change every copy.
            </p>
            <Button size="sm" variant="ghost" onClick={() => actions.detach(node.id)}>
              Detach
            </Button>
          </div>
        ) : (
          <Button size="sm" variant="secondary" onClick={() => actions.makeComponent(node.id)}>
            <Component className="size-3.5" />
            Make component
          </Button>
        ))}

      {size !== "desktop" && (def.level === "block" || isPart(def.level)) && (
        <div className="flex items-center gap-3 rounded-xl bg-muted/60 px-3 py-2.5">
          <p className="min-w-0 flex-1 text-xs leading-relaxed text-muted-foreground">
            Moving or hiding this now changes the {size} layout only.
          </p>
          {found.node.at?.[size] && (
            <Button size="sm" variant="ghost" onClick={() => actions.resetSize(node.id)}>
              Reset
            </Button>
          )}
        </div>
      )}

      {placed && <Position node={node} onPlace={(place) => actions.place(node.id, place)} />}

      {def.props.filter(editable).map((prop) => (
        <Field key={prop.name} label={prop.label} value={prop.kind === "range" ? String(values[prop.name]) : undefined}>
          <Control prop={prop} value={values[prop.name]} onChange={(v) => actions.setProp(node.id, prop.name, v)} />
        </Field>
      ))}

      {def.slots.map((slot) => (
        <Slot key={slot.name} node={node} slot={slot} actions={actions} />
      ))}

      {def.events.length > 0 && (
        <div className="flex flex-col gap-3">
          <SectionHeader title="Sounds" />
          {SOUND_NAMES.length === 0 ? (
            <p className="text-xs leading-relaxed text-muted-foreground">
              Sounds load from the Pro repo, which is not in this build.{" "}
              <Link href="/sounds" className="underline underline-offset-4">
                Hear them
              </Link>
            </p>
          ) : (
            def.events.map((event) => {
              const sound = node.sounds[event];
              const label = triggerLabel(event).replace(/^On /, "");
              return (
                <div key={event} className="flex items-center gap-2">
                  <span className="w-20 shrink-0 text-xs font-medium text-foreground/70 capitalize">{label}</span>
                  <Select
                    aria-label={`Sound on ${label}`}
                    options={SOUND_OPTIONS}
                    value={sound ?? NONE}
                    onValueChange={(v) => {
                      play(v);
                      actions.setSound(node.id, event, v === NONE ? undefined : v);
                    }}
                    className="min-w-0 flex-1"
                  />
                  <button
                    type="button"
                    aria-label={`Play the ${label} sound`}
                    disabled={!sound}
                    onClick={() => play(sound)}
                    className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg bg-muted/60 text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                  >
                    <Play className="size-3" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}

      <div className="flex gap-2">
        <Button size="sm" variant="secondary" onClick={() => actions.duplicate(node.id)} className="flex-1">
          Duplicate
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={def.level === "page" && pages.length < 2}
          onClick={() => actions.remove(node.id)}
          className="flex-1 text-red-500 hover:text-red-600"
        >
          Remove
        </Button>
      </div>
    </div>
  );
}
