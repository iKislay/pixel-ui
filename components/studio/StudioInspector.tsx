"use client";

import Link from "next/link";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import SectionHeader from "@/components/preview/SectionHeader";
import { cn } from "@/lib/utils";
import { canConnect, defaults, entry, type StudioControl } from "@/components/studio/catalog";
import { SOUND_NAMES, play } from "@/components/studio/live";
import type { StudioItem, StudioSection, StudioValue } from "@/lib/studio";

const EVENT_LABELS: Record<string, string> = { exit: "Hand-off" };

const NONE = "none";
const SOUND_OPTIONS = [{ value: NONE, label: "None" }, ...SOUND_NAMES.map((n) => ({ value: n, label: n }))];

function Segmented({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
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
            "flex-1 cursor-pointer rounded-lg px-2 py-1.5 text-xs font-medium capitalize transition-all outline-none focus-visible:ring-1 focus-visible:ring-brand/60",
            value === option
              ? "bg-popover font-semibold text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option}
        </button>
      ))}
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
    return (
      <input
        aria-label={control.label}
        value={String(value)}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full rounded-xl bg-muted/60 px-3 text-[13px] font-medium outline-none placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-brand/60"
      />
    );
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

export default function StudioInspector({
  item,
  sections,
  onProp,
  onSound,
  onConnect,
  onAddAfter,
  onDuplicate,
  onRemove,
}: {
  item?: StudioItem;
  sections: StudioSection[];
  onProp: (name: string, value: StudioValue) => void;
  onSound: (event: string, name?: string) => void;
  onConnect: (on: boolean) => void;
  onAddAfter: (entryId: string) => void;
  onDuplicate?: () => void;
  onRemove: () => void;
}) {
  const e = item && entry(item.entry);

  if (!item || !e) {
    return (
      <div className="flex flex-col gap-5 p-6">
        <SectionHeader title="Studio" />
        <p className="text-[13px] leading-relaxed text-muted-foreground">
          Drag sections in from the left to build a page, then drop primitives and components anywhere on them. Select
          anything to change its props and the sound each of its moments makes.
        </p>
        <p className="text-[13px] leading-relaxed text-muted-foreground">
          A section that can hand the screen to the next one shows a connector between them. Only real pairs connect.
        </p>
      </div>
    );
  }

  const values = { ...defaults(e), ...item.props };
  const index = sections.findIndex((s) => s.id === item.id);
  const section = index >= 0 ? sections[index] : undefined;
  const next = sections[index + 1];
  const prev = sections[index - 1];
  const linked = section && next && canConnect(section.entry, next.entry);

  return (
    <div className="flex flex-col gap-6 p-6 pb-16">
      <div className="flex flex-col gap-1.5">
        <SectionHeader title={e.kind === "section" ? "Section" : e.group.replace(/s$/, "")} />
        <h2 className="text-[15px] font-semibold">{e.name}</h2>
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

      {e.controls.map((control) => (
        <div key={control.name} className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <SectionHeader title={control.label} />
            {control.kind === "range" && (
              <span className="text-xs font-medium text-muted-foreground tabular-nums">{String(values[control.name])}</span>
            )}
          </div>
          <Control control={control} value={values[control.name]} onChange={(v) => onProp(control.name, v)} />
        </div>
      ))}

      {e.exit && section && (
        <div className="flex flex-col gap-2">
          <SectionHeader title={e.exit.label} />
          {linked ? (
            <Segmented
              label={`${e.exit.label} ${entry(next.entry)?.name}`}
              options={["on", "off"]}
              value={section.connect ? "on" : "off"}
              onChange={(v) => onConnect(v === "on")}
            />
          ) : (
            <div className="flex flex-col gap-1.5">
              <p className="text-xs leading-relaxed text-muted-foreground">
                {next ? `${entry(next.entry)?.name} cannot take over from here.` : "Nothing follows yet."} Add one that can:
              </p>
              {e.exit.to.map((id) => (
                <Button key={id} size="sm" variant="secondary" onClick={() => onAddAfter(id)}>
                  Add {entry(id)?.name}
                </Button>
              ))}
            </div>
          )}
        </div>
      )}

      {section && prev && canConnect(prev.entry, section.entry) && prev.connect && (
        <p className="text-xs leading-relaxed text-muted-foreground">
          Takes over the screen when {entry(prev.entry)?.name} hands off.
        </p>
      )}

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
              return (
                <div key={event} className="flex items-center gap-2">
                  <span className="w-20 shrink-0 text-xs font-medium capitalize text-foreground/70">
                    {EVENT_LABELS[event] ?? event}
                  </span>
                  <Select
                    aria-label={`Sound on ${EVENT_LABELS[event] ?? event}`}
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
                    aria-label={`Play the ${event} sound`}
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
        {onDuplicate && (
          <Button size="sm" variant="secondary" onClick={onDuplicate} className="flex-1">
            Duplicate
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={onRemove} className="flex-1 text-red-500 hover:text-red-600">
          Remove
        </Button>
      </div>
    </div>
  );
}
