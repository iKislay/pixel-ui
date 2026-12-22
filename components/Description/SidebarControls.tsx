"use client";

import { usePathname } from "next/navigation";
import { activeComponent, propChoices, propFallback, sidebarProps, type ComponentItem, type ComponentProp } from "@/lib/components";
import { cn } from "@/lib/utils";
import { useClearPreview, usePreviewControl, usePreviewValues } from "../preview/PreviewControls";
import { Slider } from "../ui/slider";
import { Select } from "../ui/select";
import { Switch } from "../ui/switch";
import ColorSwatches from "../preview/ColorSwatches";
import PreviewBehaviorControls from "../preview/PreviewBehaviorControls";
import SectionHeader from "../preview/SectionHeader";
import { takesEffect, useChartEffect } from "@/lib/chart-effects";
import { BACKGROUND_CONTROLS, useBackgroundControls } from "@/lib/background-controls";
import { ChartEffectControls } from "../charts/ChartEffectControls";
import { usePro, useSoundPreview } from "@/lib/sound-preview";

type SidebarControlsProps = {
  item?: ComponentItem;
  onOpenCode?: () => void;
  className?: string;
};

function ButterfliesControls() {
  return (
    <div className="flex flex-col gap-5">
      <WavePicker name="variant" title="Style" options={["color", "mono"]} />
      <WavePicker name="count" title="Number of butterflies" options={["1", "2", "3", "4", "5"]} fallback="3" />
    </div>
  );
}

function JellyfishControls() {
  return (
    <div className="flex flex-col gap-5">
      <WavePicker name="variant" title="Style" options={["color", "mono"]} />
      <WavePicker name="count" title="Number of jellyfish" options={["1", "2", "3", "4", "5", "6"]} fallback="4" />
    </div>
  );
}

function WavePicker({
  name,
  title,
  options,
  fallback,
  ...controlled
}: {
  name: string;
  title: string;
  options: readonly string[];
  fallback?: string;
  value?: string;
  onChange?: (value: string) => void;
}) {
  const [stored, setStored] = usePreviewControl(name, fallback ?? options[0]);
  const value = controlled.value ?? stored;
  const setValue = controlled.onChange ?? setStored;
  const onWord = options.length === 2 ? options.find((v) => v === "on" || v === "show") : undefined;
  const offWord = options.find((v) => v !== onWord);
  if (onWord && offWord && (offWord === "off" || offWord === "hide"))
    return (
      <label className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-foreground">{title}</span>
        <Switch aria-label={title} checked={value === onWord} onCheckedChange={(on) => setValue(on ? onWord : offWord)} />
      </label>
    );
  const steps = options.map(Number);
  const gap = steps[1] - steps[0];
  if (steps.length > 2 && gap > 0 && steps.every((n, i) => n === steps[0] + gap * i))
    return (
      <WaveRange
        title={title}
        min={steps[0]}
        max={steps[steps.length - 1]}
        step={gap}
        value={Number(value)}
        changed={value !== (fallback ?? options[0])}
        onChange={(v) => setValue(String(v))}
      />
    );
  if (options.length > 3)
    return (
      <div className="flex flex-col gap-2">
        <SectionHeader title={title} />
        <Select
          aria-label={title}
          options={options.map((v) => ({ value: v, label: <span className="capitalize">{v}</span> }))}
          value={value}
          onValueChange={setValue}
          className="w-full"
        />
      </div>
    );
  return (
    <div className="flex flex-col gap-2">
      <SectionHeader title={title} />
      <div className="flex flex-wrap gap-1 rounded-xl bg-muted/60 p-1">
        {options.map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={value === v}
            onClick={() => setValue(v)}
            className={cn(
              "flex-1 rounded-lg px-2.5 py-1.5 text-xs font-medium capitalize whitespace-nowrap transition-all",
              value === v
                ? "bg-popover text-foreground shadow-xs font-semibold"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {v}
          </button>
        ))}
      </div>
    </div>
  );
}

function WaveRange({
  title,
  min,
  max,
  step,
  value,
  changed,
  onChange,
}: {
  title: string;
  min: number;
  max: number;
  step: number;
  value: number;
  changed: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="flex items-center justify-between text-xs">
        <span className={changed ? "font-semibold text-foreground" : "text-muted-foreground"}>
          {title}
        </span>
        <span className="font-mono text-[11px] tabular-nums text-muted-foreground">{value}</span>
      </span>
      <Slider aria-label={title} min={min} max={max} step={step} value={value} onValueChange={onChange} />
    </div>
  );
}

function BackgroundControls({ href }: { href: string }) {
  const { set, style, str, num, update, reset } = useBackgroundControls(href);

  return (
    <div className="flex flex-col gap-5">
      {set.pickers.map(({ key, title, options }) => (
        <WavePicker key={key} name={key} title={title} options={options} value={str(key)} onChange={(v) => update(key, v)} />
      ))}

      <div className="flex flex-col gap-4">
        <SectionHeader title="Tuning" />
        {set.sliders.map(({ key, title, min, max, step }) => (
          <WaveRange key={key} title={title} min={min} max={max} step={step} value={num(key)} changed={key in style} onChange={(v) => update(key, v)} />
        ))}
      </div>

      <button
        type="button"
        onClick={reset}
        className="rounded-xl bg-muted/40 px-3 py-2.5 text-xs font-semibold text-foreground transition-all hover:bg-muted/80"
      >
        Reset background
      </button>
    </div>
  );
}

const titleOf = (name: string) => name.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());

function PropControl({ prop }: { prop: ComponentProp }) {
  const title = titleOf(prop.name);
  const fallback = propFallback(prop);
  const [value, setValue] = usePreviewControl(prop.name, fallback);
  const choices = propChoices(prop);
  if (choices) return <WavePicker name={prop.name} title={title} options={choices} fallback={fallback} />;
  if (prop.range) {
    const [min, max, step] = prop.range;
    return <WaveRange title={title} min={min} max={max} step={step} value={Number(value)} changed={value !== fallback} onChange={(v) => setValue(String(v))} />;
  }
  if (prop.control === "text")
    return (
      <label className="flex flex-col gap-2">
        <SectionHeader title={title} />
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="rounded-xl bg-muted/60 px-3 py-2 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-foreground/20"
        />
      </label>
    );
  return (
    <div className="flex flex-col gap-1.5">
      {prop.options?.map((label) => (
        <button
          key={label}
          type="button"
          // a fresh value on every press, so a demo can watch it to replay or fire
          onClick={() => setValue(`${label}|${Date.now()}`)}
          className="rounded-xl bg-muted/40 px-3 py-2.5 text-xs font-semibold text-foreground transition-all hover:bg-muted/80 active:scale-[0.98]"
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function PropControls({ item }: { item: ComponentItem }) {
  const read = usePreviewValues();
  const clear = useClearPreview();
  const props = sidebarProps(item);
  const current = (name: string) => {
    const prop = props.find((p) => p.name === name);
    return read(name) ?? (prop && propFallback(prop));
  };
  const shown = props.filter((p) => !p.when || Object.entries(p.when).every(([name, values]) => values.includes(current(name) ?? "")));
  const touched = props.filter((p) => p.control !== "action" && read(p.name) !== undefined).map((p) => p.name);

  return (
    <>
      {shown.map((p) => (
        <PropControl key={p.name} prop={p} />
      ))}
      {touched.length > 0 && (
        <button
          type="button"
          onClick={() => clear(touched)}
          className="rounded-xl bg-muted/40 px-3 py-2.5 text-xs font-semibold text-foreground transition-all hover:bg-muted/80"
        >
          Reset controls
        </button>
      )}
    </>
  );
}

export default function SidebarControls({
  item,
  onOpenCode,
  className,
}: SidebarControlsProps) {
  const pathname = usePathname();
  const activeItem = item ?? activeComponent(pathname);
  const { choice: effect } = useChartEffect();
  const sound = useSoundPreview(!!activeItem?.sound);
  const pro = usePro(!!activeItem?.pro);

  const scrollToDocs = () => {
    document.getElementById("component-docs")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className={cn("flex flex-col gap-6 text-left", className)}>
      <div className="flex flex-col gap-1 pb-4">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground/40 select-none">
          Controls
        </span>
        <h2 className="text-base font-semibold text-foreground truncate">
          {activeItem?.name ?? "Component"}
        </h2>
      </div>

      {pathname === "/backgrounds/ascii-butterflies" && <ButterfliesControls />}
      {pathname === "/backgrounds/ascii-jellyfish" && <JellyfishControls />}
      {pathname in BACKGROUND_CONTROLS && <BackgroundControls href={pathname} />}
      {takesEffect(pathname) && <ChartEffectControls />}
      {activeItem && <PropControls item={activeItem} />}

      {activeItem?.sound && <WavePicker name="sound" title="Sound" options={["off", "on"]} value={sound.on ? "on" : "off"} onChange={(v) => sound.setOn(v === "on")} />}

      <ColorSwatches showLabel />

      <PreviewBehaviorControls />

      <div className="flex flex-col gap-2 pt-4">
        {onOpenCode && (!activeItem?.pro || pro) && !effect && !(activeItem?.sound && sound.on && !sound.pro) && (
          <button
            type="button"
            onClick={onOpenCode}
            className="flex w-full items-center justify-between rounded-xl bg-muted/40 px-3.5 py-2.5 text-xs font-medium text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
          >
            <span>View full code</span>
            <span className="text-xs text-foreground/40">↗</span>
          </button>
        )}
        <button
          type="button"
          onClick={scrollToDocs}
          className="flex w-full items-center justify-between rounded-xl bg-muted/40 px-3.5 py-2.5 text-xs font-medium text-foreground/70 transition-colors hover:bg-muted hover:text-foreground"
        >
          <span>Installation &amp; Props</span>
          <span className="text-xs text-foreground/40">↓</span>
        </button>
      </div>
    </div>
  );
}
