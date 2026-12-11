"use client";

import { usePathname } from "next/navigation";
import { activeComponent, type ComponentItem } from "@/lib/components";
import { cn } from "@/lib/utils";
import { usePreviewControl } from "../preview/PreviewControls";
import { toast } from "../ui/toast";
import { Slider } from "../ui/slider";
import { Select } from "../ui/select";
import ColorSwatches from "../preview/ColorSwatches";
import PreviewBehaviorControls from "../preview/PreviewBehaviorControls";
import SectionHeader from "../preview/SectionHeader";
import {
  SCRUB_KEY,
  WAVE_PICKERS,
  WAVE_SLIDERS,
  useWaveStyle,
  type WaveSlider,
} from "@/lib/distortion-wave-controls";
import { VOICE_PICKERS, VOICE_SLIDERS, useVoiceStyle } from "@/lib/voice-glow-controls";
import { METAL_PICKERS, METAL_SLIDERS, useMetalStyle } from "@/lib/metal-button-controls";
import { takesEffect, useChartEffect } from "@/lib/chart-effects";
import { BACKGROUND_CONTROLS, useBackgroundControls } from "@/lib/background-controls";
import { GLOBE_PICKERS, globeDirection, globeSliders, globeTakesFrom, useGlobeStyle } from "@/lib/dot-globe-controls";
import type { DotGlobeAnimation } from "@/components/ui/dot-globe";
import { ChartEffectControls } from "../charts/ChartEffectControls";
import { CLICK_SOUNDS } from "@/lib/modal-sounds";
import { useSoundPreview } from "@/lib/sound-preview";

type SidebarControlsProps = {
  item?: ComponentItem;
  onOpenCode?: () => void;
  className?: string;
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function deployDemo(result: "success" | "error") {
  const id = toast("Queued for deploy", {
    description: "Your build is waiting for a free runner.",
    duration: Infinity,
  });
  setTimeout(
    () =>
      toast.loading("Deploying to production...", {
        id,
        description: "Build 214 is uploading and\nwill go live in a moment.",
      }),
    600,
  );
  setTimeout(
    () =>
      result === "success"
        ? toast.success("Deployment live", {
            id,
            description: "Build 214 is now serving\nall of your traffic.",
          })
        : toast.error("Deployment failed", {
            id,
            description: "Build 214 could not start.\nCheck the logs and try again.",
          }),
    2800,
  );
}

const TOAST_ACTIONS = [
  { label: "Deploy (Success)", run: () => deployDemo("success") },
  { label: "Deploy (Error)", run: () => deployDemo("error") },
  {
    label: "Success",
    run: () =>
      toast.success("Changes saved", {
        description: "Your profile is up to date.",
      }),
  },
  {
    label: "Error",
    run: () =>
      toast.error("Upload failed", {
        description: "The file is over 10 MB.",
        action: { label: "Retry", onClick: () => toast.success("Uploaded") },
      }),
  },
  {
    label: "Warning",
    run: () =>
      toast.warning("Storage almost full", {
        description: "You have used 92% of your 5 GB.",
      }),
  },
  {
    label: "Info",
    run: () =>
      toast.info("Update ready", {
        description: "Version 2.4 installs on restart.",
      }),
  },
  {
    label: "Promise",
    run: () =>
      toast.promise(wait(2000), {
        loading: "Publishing your post",
        success: "Post published",
        error: "Couldn't publish",
      }),
  },
  {
    label: "Undo",
    run: () =>
      toast("Message archived", {
        action: {
          label: "Undo",
          onClick: () => toast("Message restored"),
        },
      }),
  },
];

function ButterfliesControls() {
  const [variant, setVariant] = usePreviewControl("variant", "color");
  const [countStr, setCount] = usePreviewControl("count", "3");
  const count = Number(countStr) || 3;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <SectionHeader title="Style" />
        <div className="flex rounded-xl bg-muted/60 p-1">
          {(["color", "mono"] as const).map((v) => {
            const active = variant === v;
            return (
              <button
                key={v}
                type="button"
                onClick={() => setVariant(v)}
                className={cn(
                  "flex-1 py-1.5 px-3 text-xs font-medium rounded-lg capitalize transition-all",
                  active
                    ? "bg-popover text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {v}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <SectionHeader title="Number of Butterflies" />
        <div className="flex gap-1.5 rounded-xl bg-muted/60 p-1">
          {[1, 2, 3, 4, 5].map((n) => {
            const active = count === n;
            return (
              <button
                key={n}
                type="button"
                onClick={() => setCount(String(n))}
                className={cn(
                  "h-8 flex-1 rounded-lg text-xs font-medium transition-all",
                  active
                    ? "bg-popover text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {n}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function JellyfishControls() {
  const [variant, setVariant] = usePreviewControl("variant", "color");
  const [countStr, setCount] = usePreviewControl("count", "4");
  const count = Number(countStr) || 4;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <SectionHeader title="Style" />
        <div className="flex rounded-xl bg-muted/60 p-1">
          {(["color", "mono"] as const).map((v) => {
            const active = variant === v;
            return (
              <button
                key={v}
                type="button"
                onClick={() => setVariant(v)}
                className={cn(
                  "flex-1 py-1.5 px-3 text-xs font-medium rounded-lg capitalize transition-all",
                  active
                    ? "bg-popover text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {v}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <SectionHeader title="Number of Jellyfish" />
        <div className="flex gap-1.5 rounded-xl bg-muted/60 p-1">
          {[1, 2, 3, 4, 5, 6].map((n) => {
            const active = count === n;
            return (
              <button
                key={n}
                type="button"
                onClick={() => setCount(String(n))}
                className={cn(
                  "h-8 flex-1 rounded-lg text-xs font-medium transition-all",
                  active
                    ? "bg-popover text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {n}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function SwarmControls() {
  const [cursorsStr, setCursors] = usePreviewControl("cursors", "24");
  const [replay, setReplay] = usePreviewControl("replay", "0");
  const [variant, setVariant] = usePreviewControl("variant", "color");
  const [status, setStatus] = usePreviewControl("status", "on");
  const cursors = Number(cursorsStr) || 24;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <SectionHeader title="Style" />
        <div className="flex rounded-xl bg-muted/60 p-1">
          {(["color", "mono"] as const).map((v) => {
            const active = variant === v;
            return (
              <button
                key={v}
                type="button"
                onClick={() => setVariant(v)}
                className={cn(
                  "flex-1 py-1.5 px-3 text-xs font-medium rounded-lg capitalize transition-all",
                  active
                    ? "bg-popover text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {v}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <SectionHeader title="Status Pill" />
        <div className="flex rounded-xl bg-muted/60 p-1">
          {(["on", "off"] as const).map((v) => {
            const active = status === v;
            return (
              <button
                key={v}
                type="button"
                onClick={() => setStatus(v)}
                className={cn(
                  "flex-1 py-1.5 px-3 text-xs font-medium rounded-lg capitalize transition-all",
                  active
                    ? "bg-popover text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {v}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <SectionHeader title="Number of Cursors" />
        <div className="flex gap-1.5 rounded-xl bg-muted/60 p-1">
          {[8, 16, 24, 40].map((n) => {
            const active = cursors === n;
            return (
              <button
                key={n}
                type="button"
                onClick={() => setCursors(String(n))}
                className={cn(
                  "h-8 flex-1 rounded-lg text-xs font-medium transition-all",
                  active
                    ? "bg-popover text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {n}
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setReplay(String(Number(replay) + 1))}
        className="rounded-xl bg-muted/40 py-2.5 px-3 text-xs font-semibold text-foreground transition-all hover:bg-muted/80"
      >
        Replay reveal
      </button>
    </div>
  );
}

function ComicGlitchControls() {
  const [replay, setReplay] = usePreviewControl("replay", "0");
  const [loop, setLoop] = usePreviewControl("loop", "on");

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <SectionHeader title="Loop" />
        <div className="flex rounded-xl bg-muted/60 p-1">
          {(["on", "off"] as const).map((v) => {
            const active = loop === v;
            return (
              <button
                key={v}
                type="button"
                onClick={() => setLoop(v)}
                className={cn(
                  "flex-1 py-1.5 px-3 text-xs font-medium rounded-lg capitalize transition-all",
                  active
                    ? "bg-popover text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {v}
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setReplay(String(Number(replay) + 1))}
        className="rounded-xl bg-muted/40 py-2.5 px-3 text-xs font-semibold text-foreground transition-all hover:bg-muted/80"
      >
        Replay reveal
      </button>
    </div>
  );
}

export const DIMENSION_HEADLINE = "Draw outside the frame";
export const DIMENSION_TAGLINE = "Every flat page hides a little depth. Scroll to find it.";

function DimensionHeroControls() {
  const [headline, setHeadline] = usePreviewControl("headline", DIMENSION_HEADLINE);
  const [tagline, setTagline] = usePreviewControl("tagline", DIMENSION_TAGLINE);
  const [replay, setReplay] = usePreviewControl("replay", "0");
  const fields = [
    { title: "Headline", value: headline, set: setHeadline },
    { title: "Tagline", value: tagline, set: setTagline },
  ];

  return (
    <div className="flex flex-col gap-5">
      {fields.map((field) => (
        <label key={field.title} className="flex flex-col gap-2">
          <SectionHeader title={field.title} />
          <input
            value={field.value}
            onChange={(e) => field.set(e.target.value)}
            className="rounded-xl bg-muted/60 px-3 py-2 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-foreground/20"
          />
        </label>
      ))}

      <button
        type="button"
        onClick={() => setReplay(String(Number(replay) + 1))}
        className="rounded-xl bg-muted/40 py-2.5 px-3 text-xs font-semibold text-foreground transition-all hover:bg-muted/80"
      >
        Replay intro
      </button>
    </div>
  );
}

function ToastControls() {
  return (
    <div className="flex flex-col gap-2">
      <SectionHeader title="Trigger Toasts" />
      <div className="flex flex-col gap-1.5">
        {TOAST_ACTIONS.map((action) => (
          <button
            key={action.label}
            type="button"
            onClick={action.run}
            className="flex items-center justify-between rounded-xl bg-muted/40 px-3 py-2 text-xs font-medium text-foreground transition-all hover:bg-muted/80 active:scale-[0.98]"
          >
            <span>{action.label}</span>
            <span className="text-[10px] text-muted-foreground">Trigger</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function MemberSelectorControls() {
  const [maxStr, setMax] = usePreviewControl("maxVisible", "5");
  const [, setSelected] = usePreviewControl("selected", "1,2");
  const max = Number(maxStr) || 5;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <SectionHeader title="Max Visible" />
        <div className="flex gap-1.5 rounded-xl bg-muted/60 p-1">
          {[3, 4, 5].map((n) => {
            const active = max === n;
            return (
              <button
                key={n}
                type="button"
                onClick={() => setMax(String(n))}
                className={cn(
                  "h-8 flex-1 rounded-lg text-xs font-medium transition-all",
                  active
                    ? "bg-popover text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {n}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <SectionHeader title="Selection Actions" />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSelected("1,2,3,4,5,6,7,8")}
            className="flex-1 rounded-lg bg-muted/40 py-2 text-xs font-medium text-foreground hover:bg-muted/80 transition-colors"
          >
            Select all
          </button>
          <button
            type="button"
            onClick={() => setSelected("")}
            className="flex-1 rounded-lg bg-muted/40 py-2 text-xs font-medium text-foreground hover:bg-muted/80 transition-colors"
          >
            Clear
          </button>
        </div>
      </div>
    </div>
  );
}

function AudioChatControls() {
  const [speakingStr, setSpeaking] = usePreviewControl("speaking", "1,6");
  const [mutedStr, setMuted] = usePreviewControl("muted", "false");
  const speaking = speakingStr ? speakingStr.split(",") : [];
  const isMuted = mutedStr === "true";

  const toggleSpeaker = (id: string) => {
    const next = speaking.includes(id)
      ? speaking.filter((s) => s !== id)
      : [...speaking, id];
    setSpeaking(next.join(","));
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <SectionHeader title="Simulate Speaking" />
        <div className="flex flex-col gap-1.5">
          {[
            { id: "1", name: "Lena" },
            { id: "6", name: "Ravi" },
            { id: "you", name: "You" },
          ].map((speaker) => {
            const active = speaking.includes(speaker.id);
            return (
              <button
                key={speaker.id}
                type="button"
                onClick={() => toggleSpeaker(speaker.id)}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-all",
                  active
                    ? "bg-brand/10 text-brand dark:bg-brand/20"
                    : "bg-muted/40 text-foreground hover:bg-muted/80",
                )}
              >
                <span>{speaker.name}</span>
                <span className="text-[10px]">{active ? "Speaking" : "Quiet"}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <SectionHeader title="Microphone" />
        <button
          type="button"
          onClick={() => setMuted(isMuted ? "false" : "true")}
          className={cn(
            "rounded-xl py-2.5 px-3 text-xs font-semibold transition-all text-center",
            isMuted
              ? "bg-destructive/10 text-destructive"
              : "bg-muted/40 text-foreground hover:bg-muted/80",
          )}
        >
          {isMuted ? "Unmute microphone" : "Mute microphone"}
        </button>
      </div>
    </div>
  );
}

const POSTER_SPHERE_CONTROLS = [
  { name: "size", title: "Size", options: ["sm", "md", "lg"], fallback: "md" },
  { name: "smoothness", title: "Smoothness", options: ["snappy", "smooth", "floaty"], fallback: "smooth" },
  { name: "movement", title: "Movement", options: ["drag", "hover"], fallback: "drag" },
];

function PosterSphereOption({ name, title, options, fallback }: (typeof POSTER_SPHERE_CONTROLS)[number]) {
  const [value, setValue] = usePreviewControl(name, fallback);
  return (
    <div className="flex flex-col gap-2">
      <SectionHeader title={title} />
      <div className="flex rounded-xl bg-muted/60 p-1">
        {options.map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={value === v}
            onClick={() => setValue(v)}
            className={cn(
              "flex-1 py-1.5 px-3 text-xs font-medium rounded-lg capitalize transition-all",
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

function PosterSphereControls() {
  return (
    <div className="flex flex-col gap-5">
      {POSTER_SPHERE_CONTROLS.map((c) => (
        <PosterSphereOption key={c.name} {...c} />
      ))}
    </div>
  );
}

const BADGE_CONTROLS = [
  { name: "variant", title: "Variant", options: ["soft", "solid", "outline"], fallback: "soft" },
  { name: "size", title: "Size", options: ["sm", "md", "lg"], fallback: "md" },
  { name: "icon", title: "Icon", options: ["show", "hide"], fallback: "show" },
];

const AVATAR_CONTROLS = [
  { name: "shape", title: "Shape", options: ["squircle", "circle", "square"], fallback: "squircle" },
  { name: "size", title: "Size", options: ["sm", "md", "lg", "xl"], fallback: "lg" },
  { name: "status", title: "Status", options: ["show", "hide"], fallback: "show" },
  { name: "ring", title: "Ring", options: ["show", "hide"], fallback: "hide" },
];

function AvatarControls() {
  return (
    <div className="flex flex-col gap-5">
      {AVATAR_CONTROLS.map((c) => (
        <PosterSphereOption key={c.name} {...c} />
      ))}
    </div>
  );
}

function BadgeControls() {
  return (
    <div className="flex flex-col gap-5">
      {BADGE_CONTROLS.map((c) => (
        <PosterSphereOption key={c.name} {...c} />
      ))}
    </div>
  );
}

function WavePicker({
  name,
  title,
  options,
  ...controlled
}: {
  name: string;
  title: string;
  options: readonly string[];
  value?: string;
  onChange?: (value: string) => void;
}) {
  const [stored, setStored] = usePreviewControl(name, options[0]);
  const value = controlled.value ?? stored;
  const setValue = controlled.onChange ?? setStored;
  if (options.length > 4)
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

export const PRICING_BACKGROUNDS = ["rising glow", "dither tide", "braille hills", "film grain", "ledger terrain", "ascii jellyfish", "ascii butterflies", "none"] as const;

function AIImageRevealControls() {
  const [generate, setGenerate] = usePreviewControl("generate", "0");

  return (
    <div className="flex flex-col gap-5">
      <WavePicker name="image" title="Image" options={["lake", "desert", "forest"]} />
      <WavePicker name="aspect" title="Aspect ratio" options={["4:3", "1:1", "16:9"]} />
      <WavePicker name="density" title="Density" options={["1", "0.5", "1.5", "2"]} />
      <button
        type="button"
        onClick={() => setGenerate(String(Number(generate) + 1))}
        className="rounded-xl bg-muted/40 py-2.5 px-3 text-xs font-semibold text-foreground transition-all hover:bg-muted/80"
      >
        Generate again
      </button>
    </div>
  );
}

function StreamingTextControls() {
  const [run, setRun] = usePreviewControl("stream", "0");

  return (
    <button
      type="button"
      onClick={() => setRun(String(Number(run) + 1))}
      className="rounded-xl bg-muted/40 py-2.5 px-3 text-xs font-semibold text-foreground transition-all hover:bg-muted/80"
    >
      Stream again
    </button>
  );
}

function ChatSectionControls() {
  return (
    <div className="flex flex-col gap-5">
      <WavePicker name="accentText" title="Accent text" options={["white", "black"]} />
      <WavePicker name="corners" title="Corners" options={["round", "soft", "sharp"]} />
      <WavePicker name="spacing" title="Spacing" options={["normal", "tight", "airy"]} />
      <WavePicker name="reactions" title="Reactions" options={["on", "off"]} />
      <WavePicker name="voice" title="Voice notes" options={["on", "off"]} />
      <WavePicker name="attachments" title="Attachments" options={["on", "off"]} />
      <WavePicker name="confetti" title="Confetti" options={["on", "off"]} />
      <WavePicker name="swipeReply" title="Swipe to reply" options={["on", "off"]} />
    </div>
  );
}

function PricingSectionControls() {
  return (
    <div className="flex flex-col gap-5">
      <WavePicker name="background" title="Background" options={PRICING_BACKGROUNDS} />
      <WavePicker name="halo" title="Halo palette" options={["dusk", "ocean", "ember", "aurora"]} />
    </div>
  );
}

function ModalControls() {
  const [sounds] = usePreviewControl("sounds", "on");
  return (
    <div className="flex flex-col gap-5">
      <WavePicker name="background" title="Background" options={PRICING_BACKGROUNDS} />
      <WavePicker name="sounds" title="Sounds" options={["on", "off"]} />
      {sounds === "on" && <WavePicker name="clickSound" title="Click sound" options={CLICK_SOUNDS} />}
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
}: Omit<WaveSlider, "key" | "fallback"> & {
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

function DistortionWaveControls() {
  const [style, setStyle, resetStyle] = useWaveStyle();
  const [scrub, setScrub] = usePreviewControl(SCRUB_KEY, "");

  return (
    <div className="flex flex-col gap-5">
      {WAVE_PICKERS.map((picker) => (
        <WavePicker key={picker.name} {...picker} />
      ))}

      <div className="flex flex-col gap-2">
        <SectionHeader title="Scrub" />
        <button
          type="button"
          aria-pressed={scrub !== ""}
          onClick={() => setScrub(scrub === "" ? "0.4" : "")}
          className={cn(
            "rounded-xl px-3 py-2 text-xs font-semibold transition-all",
            scrub === "" ? "bg-muted/40 text-foreground hover:bg-muted/80" : "bg-brand/15 text-brand",
          )}
        >
          {scrub === "" ? "Hold every wave at a point" : "Release the waves"}
        </button>
        {scrub !== "" && (
          <WaveRange
            title="Progress"
            min={0}
            max={1}
            step={0.01}
            value={Number(scrub)}
            changed
            onChange={(v) => setScrub(String(v))}
          />
        )}
      </div>

      {WAVE_SLIDERS.map(({ group, items }) => (
        <div key={group} className="flex flex-col gap-3">
          <SectionHeader title={group} />
          {items.map(({ key, fallback, ...slider }) => (
            <WaveRange
              key={key}
              {...slider}
              value={style[key] ?? fallback}
              changed={key in style}
              onChange={(v) => setStyle(key, v)}
            />
          ))}
        </div>
      ))}

      <button
        type="button"
        onClick={() => {
          resetStyle();
          setScrub("");
        }}
        className="rounded-xl bg-muted/40 px-3 py-2.5 text-xs font-semibold text-foreground transition-all hover:bg-muted/80"
      >
        Reset wave style
      </button>
    </div>
  );
}

function DotGlobeControls() {
  const [animation] = usePreviewControl(GLOBE_PICKERS.animation.name, "think");
  const [style, setStyle, resetStyle] = useGlobeStyle();
  const active = animation as DotGlobeAnimation;
  const direction = globeDirection(active);

  return (
    <div className="flex flex-col gap-5">
      <WavePicker {...GLOBE_PICKERS.animation} />
      <WavePicker {...GLOBE_PICKERS.pattern} />
      {direction && <WavePicker key={direction.name} {...direction} />}
      {globeTakesFrom(active) && <WavePicker {...GLOBE_PICKERS.from} />}
      <WavePicker {...GLOBE_PICKERS.paused} />

      <div className="flex flex-col gap-3">
        <SectionHeader title="Tuning" />
        {globeSliders(active).map(({ key, fallback, ...slider }) => (
          <WaveRange
            key={key}
            {...slider}
            value={style[key] ?? fallback}
            changed={key in style}
            onChange={(v) => setStyle(key, v)}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={resetStyle}
        className="rounded-xl bg-muted/40 px-3 py-2.5 text-xs font-semibold text-foreground transition-all hover:bg-muted/80"
      >
        Reset tuning
      </button>
    </div>
  );
}

function VoiceGlowControls() {
  const [style, setStyle, resetStyle] = useVoiceStyle();

  return (
    <div className="flex flex-col gap-5">
      {VOICE_PICKERS.map((picker) => (
        <WavePicker key={picker.name} {...picker} />
      ))}

      {VOICE_SLIDERS.map(({ group, items }) => (
        <div key={group} className="flex flex-col gap-3">
          <SectionHeader title={group} />
          {items.map(({ key, fallback, ...slider }) => (
            <WaveRange
              key={key}
              {...slider}
              value={style[key] ?? fallback}
              changed={key in style}
              onChange={(v) => setStyle(key, v)}
            />
          ))}
        </div>
      ))}

      <button
        type="button"
        onClick={resetStyle}
        className="rounded-xl bg-muted/40 px-3 py-2.5 text-xs font-semibold text-foreground transition-all hover:bg-muted/80"
      >
        Reset glow
      </button>
    </div>
  );
}

function MetalControls() {
  const [style, setStyle, resetStyle] = useMetalStyle();

  return (
    <div className="flex flex-col gap-5">
      {METAL_PICKERS.map((picker) => (
        <WavePicker key={picker.name} {...picker} />
      ))}

      <div className="flex flex-col gap-3">
        <SectionHeader title="Intensity" />
        {METAL_SLIDERS.map(({ key, fallback, ...slider }) => (
          <WaveRange
            key={key}
            {...slider}
            value={style[key] ?? fallback}
            changed={key in style}
            onChange={(v) => setStyle(key, v)}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={resetStyle}
        className="rounded-xl bg-muted/40 px-3 py-2.5 text-xs font-semibold text-foreground transition-all hover:bg-muted/80"
      >
        Reset intensity
      </button>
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

export default function SidebarControls({
  item,
  onOpenCode,
  className,
}: SidebarControlsProps) {
  const pathname = usePathname();
  const activeItem = item ?? activeComponent(pathname);
  const { choice: effect } = useChartEffect();
  const sound = useSoundPreview(!!activeItem?.sound);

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
      {pathname === "/components/swarm-reveal" && <SwarmControls />}
      {pathname === "/primitives/comic-glitch-text" && <ComicGlitchControls />}
      {pathname === "/components/toast" && <ToastControls />}
      {pathname === "/components/dimension-hero" && <DimensionHeroControls />}
      {pathname === "/components/member-selector" && <MemberSelectorControls />}
      {pathname === "/components/chat-section" && <ChatSectionControls />}
      {pathname === "/components/pricing-section" && <PricingSectionControls />}
      {(pathname === "/components/referral-modal" || pathname === "/components/referral-reward-modal") && <ModalControls />}
      {pathname === "/components/ai-image-reveal" && <AIImageRevealControls />}
      {pathname === "/components/streaming-text" && <StreamingTextControls />}
      {pathname === "/components/dot-globe" && <DotGlobeControls />}
      {pathname === "/components/audio-chat-room" && <AudioChatControls />}
      {pathname === "/components/poster-sphere" && <PosterSphereControls />}
      {pathname === "/components/distortion-wave" && <DistortionWaveControls />}
      {pathname === "/components/voice-glow" && <VoiceGlowControls />}
      {pathname === "/primitives/metal-button" && <MetalControls />}
      {pathname === "/primitives/badge" && <BadgeControls />}
      {pathname === "/primitives/avatar" && <AvatarControls />}
      {takesEffect(pathname) && <ChartEffectControls />}

      {activeItem?.sound && <WavePicker name="sound" title="Sound" options={["off", "on"]} value={sound.on ? "on" : "off"} onChange={(v) => sound.setOn(v === "on")} />}

      <ColorSwatches showLabel />

      <PreviewBehaviorControls />

      <div className="flex flex-col gap-2 pt-4">
        {onOpenCode && !activeItem?.pro && !effect && !(activeItem?.sound && sound.on && !sound.pro) && (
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
