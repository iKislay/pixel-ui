"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Play, Plus, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import SectionHeader from "@/components/preview/SectionHeader";
import { cn } from "@/lib/utils";
import { defaults, entry, screenName, transitionsFor, triggerLabel, triggers, type StudioControl } from "@/components/studio/catalog";
import { SOUND_NAMES, play } from "@/components/studio/live";
import { SCREEN, type Move } from "@/components/studio/StudioPreview";
import type { Mode } from "@/components/studio/StudioCanvas";
import { BACK, EASINGS, type StudioItem, type StudioLink, type StudioSection, type StudioValue } from "@/lib/studio";

const NONE = "none";
const SOUND_OPTIONS = [{ value: NONE, label: "None" }, ...SOUND_NAMES.map((n) => ({ value: n, label: n }))];

const TRANSITION_LABELS: Record<string, string> = {
  instant: "Instant",
  dissolve: "Dissolve",
  "slide-left": "Slide in from right",
  "slide-right": "Slide in from left",
  "slide-up": "Slide in from below",
  "slide-down": "Slide in from above",
  "push-left": "Push left",
  "push-right": "Push right",
  "zoom-in": "Zoom in",
  "zoom-out": "Zoom out",
  "fly-through": "Fly through",
};

const EASING_LABELS: Record<string, string> = { "ease-out": "Out", "ease-in-out": "In out", spring: "Spring", linear: "Linear" };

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
            value === option
              ? "bg-popover font-semibold text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {labels?.[option] ?? option.charAt(0).toUpperCase() + option.slice(1)}
        </button>
      ))}
    </div>
  );
}

function Field({ label, value, children }: { label: string; value?: string; children: React.ReactNode }) {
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

function Control({
  control,
  value,
  onChange,
}: {
  control: StudioControl;
  value: StudioValue;
  onChange: (value: StudioValue) => void;
}) {
  if (control.kind === "text") {
    return <input aria-label={control.label} value={String(value)} onChange={(e) => onChange(e.target.value)} className={INPUT} />;
  }
  if (control.kind === "toggle") {
    return (
      <Segmented label={control.label} options={["on", "off"]} value={value ? "on" : "off"} onChange={(v) => onChange(v === "on")} />
    );
  }
  if (control.kind === "range") {
    return (
      <Slider
        aria-label={control.label}
        value={Number(value)}
        min={control.min}
        max={control.max}
        step={control.step}
        onValueChange={onChange}
      />
    );
  }
  if (control.options.length <= 4) {
    return <Segmented label={control.label} options={control.options} value={String(value)} onChange={onChange} />;
  }
  return (
    <Select
      aria-label={control.label}
      options={control.options.map((o) => ({ value: o, label: o }))}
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
  const key = `${run}-${move.transition}-${move.duration}-${move.easing}`;
  return (
    <button
      type="button"
      aria-label="Replay the animation"
      onClick={() => setRun(run + 1)}
      className="group relative h-24 w-full cursor-pointer overflow-hidden rounded-xl bg-muted/60 p-3 outline-none focus-visible:ring-1 focus-visible:ring-brand/60"
    >
      <div className="relative size-full overflow-hidden rounded-lg">
        <AnimatePresence initial={false} custom={move}>
          <Card key={key} move={move} />
        </AnimatePresence>
      </div>
      <Play className="absolute right-2.5 bottom-2.5 size-3 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
    </button>
  );
}

function LinkCard({
  link,
  owner,
  section,
  sections,
  open,
  onOpen,
  onChange,
  onRemove,
}: {
  link: StudioLink;
  owner: StudioItem;
  section: StudioSection;
  sections: StudioSection[];
  open: boolean;
  onOpen: () => void;
  onChange: (patch: Partial<StudioLink>) => void;
  onRemove: () => void;
}) {
  const e = entry(owner.entry);
  const back = link.to === BACK;
  const dest = sections.find((s) => s.id === link.to);
  const allowed = transitionsFor(section.entry, back ? undefined : dest?.entry);

  if (!open) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full cursor-pointer items-center gap-2 rounded-xl bg-muted/60 px-3 py-2.5 text-left text-xs font-medium outline-none transition-colors hover:bg-muted focus-visible:ring-1 focus-visible:ring-brand/60"
      >
        <span className="shrink-0 font-semibold">{triggerLabel(link.trigger)}</span>
        <ArrowRight className="size-3 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate text-muted-foreground">{back ? "Back" : dest && screenName(dest, sections)}</span>
      </button>
    );
  }

  const targets = sections.filter((s) => s.id !== section.id);

  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-muted/30 p-3 ring-1 ring-brand/40">
      <Field label="Trigger">
        <Select
          aria-label="Trigger"
          options={(e ? triggers(e) : []).map((t) => ({ value: t, label: triggerLabel(t) }))}
          value={link.trigger}
          onValueChange={(trigger) => onChange({ trigger })}
          className="w-full"
        />
      </Field>

      <Field label="Action">
        <Segmented
          label="Action"
          options={["navigate", "back"]}
          labels={{ navigate: "Navigate to", back: "Back" }}
          value={back ? "back" : "navigate"}
          onChange={(v) => {
            if (v === "back") onChange({ to: BACK, transition: link.transition === "fly-through" ? "dissolve" : link.transition });
            else if (targets[0]) onChange({ to: targets[0].id });
          }}
        />
        {!back && (
          <Select
            aria-label="Destination"
            options={targets.map((s) => ({ value: s.id, label: screenName(s, sections) }))}
            value={link.to}
            onValueChange={(to) => {
              const next = sections.find((s) => s.id === to);
              const fits = transitionsFor(section.entry, next?.entry).includes(link.transition);
              onChange({ to, ...(fits ? {} : { transition: "dissolve" }) });
            }}
            className="w-full"
          />
        )}
      </Field>

      <Field label="Animation">
        <Select
          aria-label="Animation"
          options={allowed.map((t) => ({ value: t, label: TRANSITION_LABELS[t] }))}
          value={link.transition}
          onValueChange={(transition) => onChange({ transition: transition as StudioLink["transition"] })}
          className="w-full"
        />
        {link.transition !== "instant" && <MotionPreview move={link} />}
        {e?.flyInto && !allowed.includes("fly-through") && (
          <p className="text-xs leading-relaxed text-muted-foreground">
            Fly through needs {e.flyInto.map((id) => entry(id)?.name).join(" or ")} as the destination.
          </p>
        )}
      </Field>

      {link.transition !== "instant" && (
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
              onChange={(easing) => onChange({ easing: easing as StudioLink["easing"] })}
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

function Header({ item, section, sections }: { item: StudioItem; section: StudioSection; sections: StudioSection[] }) {
  const e = entry(item.entry)!;
  const isScreen = item.id === section.id;
  return (
    <div className="flex flex-col gap-1.5">
      <SectionHeader title={isScreen ? "Screen" : e.group.replace(/s$/, "")} />
      <h2 className="text-[15px] font-semibold">{isScreen ? screenName(section, sections) : e.name}</h2>
      <p className="text-[13px] leading-relaxed text-muted-foreground">{e.description}</p>
      {e.href && (
        <Link
          href={e.href}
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
  item,
  section,
  sections,
  link,
  onSelectLink,
  onProp,
  onSound,
  onName,
  onAddLink,
  onLink,
  onRemoveLink,
  onDuplicate,
  onRemove,
}: {
  mode: Mode;
  item?: StudioItem;
  section?: StudioSection;
  sections: StudioSection[];
  link?: string;
  onSelectLink: (id?: string) => void;
  onProp: (name: string, value: StudioValue) => void;
  onSound: (event: string, name?: string) => void;
  onName: (name: string) => void;
  onAddLink: () => void;
  onLink: (id: string, patch: Partial<StudioLink>) => void;
  onRemoveLink: (id: string) => void;
  onDuplicate: () => void;
  onRemove: () => void;
}) {
  const e = item && entry(item.entry);

  if (!item || !e || !section) {
    return (
      <div className="flex flex-col gap-5 p-6">
        {mode === "design" ? (
          <p className="text-[13px] leading-relaxed text-muted-foreground">
            Drag screens in from the left, then drop primitives and components anywhere on them. Select anything to change its
            props and the sound each of its moments makes.
          </p>
        ) : (
          <>
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              Every element and screen has a blue knob. Drag it onto another screen to link them, then pick the trigger and the
              animation here.
            </p>
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              An OTP can move on when the code is right, a button when pressed, a screen on its own after a wait.
            </p>
          </>
        )}
      </div>
    );
  }

  const isScreen = item.id === section.id;
  const values = { ...defaults(e), ...item.props };

  if (mode === "prototype") {
    return (
      <div className="flex flex-col gap-6 p-6 pb-16">
        <Header item={item} section={section} sections={sections} />
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <SectionHeader title="Interactions" />
            <button
              type="button"
              aria-label="Add an interaction"
              onClick={onAddLink}
              className="grid size-7 cursor-pointer place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-1 focus-visible:ring-brand/60"
            >
              <Plus className="size-4" />
            </button>
          </div>
          {item.links.length === 0 && (
            <p className="text-xs leading-relaxed text-muted-foreground">
              None yet. Drag the blue knob onto a screen, or add one here.
            </p>
          )}
          {item.links.map((l) => (
            <LinkCard
              key={l.id}
              link={l}
              owner={item}
              section={section}
              sections={sections}
              open={link === l.id || item.links.length === 1}
              onOpen={() => onSelectLink(l.id)}
              onChange={(patch) => onLink(l.id, patch)}
              onRemove={() => onRemoveLink(l.id)}
            />
          ))}
        </div>
        {!isScreen && (
          <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
            <Undo2 className="mt-0.5 size-3.5 shrink-0" />
            Back returns to whichever screen led here, playing its animation in reverse.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-6 pb-16">
      <Header item={item} section={section} sections={sections} />

      {isScreen && (
        <Field label="Name">
          <input
            aria-label="Screen name"
            value={section.name}
            placeholder={screenName({ ...section, name: "" }, sections)}
            onChange={(ev) => onName(ev.target.value)}
            className={INPUT}
          />
        </Field>
      )}

      {e.controls.map((control) => (
        <Field key={control.name} label={control.label} value={control.kind === "range" ? String(values[control.name]) : undefined}>
          <Control control={control} value={values[control.name]} onChange={(v) => onProp(control.name, v)} />
        </Field>
      ))}

      {e.events.length > 0 && (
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
            e.events.map((event) => {
              const sound = item.sounds[event];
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
                      onSound(event, v === NONE ? undefined : v);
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
        <Button size="sm" variant="secondary" onClick={onDuplicate} className="flex-1">
          Duplicate
        </Button>
        <Button size="sm" variant="ghost" onClick={onRemove} className="flex-1 text-red-500 hover:text-red-600">
          Remove
        </Button>
      </div>
    </div>
  );
}
