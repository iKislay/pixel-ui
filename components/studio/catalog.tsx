"use client";

import { lazy, type ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Popover } from "@/components/ui/popover";
import { Progress } from "@/components/ui/progress";
import { RadioGroup } from "@/components/ui/radio-group";
import { Select } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip } from "@/components/ui/tooltip";
import { ComicGlitchText } from "@/components/ui/comic-glitch-text";
import { OtpInput } from "@/components/ui/otp-input";
import { PasskeyButton } from "@/components/ui/passkey-button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { DIMENSION_HEADLINE, DIMENSION_TAGLINE } from "@/components/Description/SidebarControls";
import { verify } from "@/app/components/(docs)/otp-input/demo";
import { components } from "@/lib/components";
import { primitives } from "@/lib/primitives";
import { TRANSITIONS, type StudioSection, type StudioValue } from "@/lib/studio";

export type StudioControl =
  | { kind: "choice"; name: string; label: string; options: string[]; default: string }
  | { kind: "text"; name: string; label: string; default: string }
  | { kind: "toggle"; name: string; label: string; default: boolean }
  | { kind: "range"; name: string; label: string; min: number; max: number; step: number; default: number };

export type StudioGroup = "Sections" | "Components" | "Primitives";

export type StudioRender = {
  props: Record<string, StudioValue>;
  feedback: (event: string) => void;
  onExit: () => void;
};

export type StudioEntry = {
  id: string;
  kind: "section" | "element";
  group: StudioGroup;
  category: string;
  name: string;
  description: string;
  href?: string;
  controls: StudioControl[];
  // the moments a sound or an interaction can hang off
  events: string[];
  // the screens this one can fly straight into, camera and all
  flyInto?: string[];
  render: (r: StudioRender) => ReactNode;
};

const DimensionHero = lazy(() => import("@/components/ui/dimension-hero").then((m) => ({ default: m.DimensionHero })));
const GalleryCorridor = lazy(() =>
  import("@/components/ui/gallery-corridor").then((m) => ({ default: m.GalleryCorridor })),
);
const PosterSphere = lazy(() => import("@/components/ui/poster-sphere").then((m) => ({ default: m.PosterSphere })));
const AsciiJellyfish = lazy(() =>
  import("@/components/ui/ascii-jellyfish").then((m) => ({ default: m.AsciiJellyfish })),
);
const AsciiButterflies = lazy(() =>
  import("@/components/ui/ascii-butterflies").then((m) => ({ default: m.AsciiButterflies })),
);
const VoiceBar = lazy(() => import("@/components/ui/voice-bar").then((m) => ({ default: m.VoiceBar })));

const docs = (href: string) => [...components, ...primitives].find((c) => c.href === href);
const docProp = (href: string, name: string) => docs(href)?.props?.find((p) => p.name === name);
const unquote = (s?: string) => s?.replace(/^"|"$/g, "");

// options and defaults come from the docs so the studio never drifts from the real props
const choice = (href: string, name: string, label: string): StudioControl => {
  const prop = docProp(href, name);
  const options = prop?.options ?? [];
  return { kind: "choice", name, label, options, default: unquote(prop?.default) ?? options[0] ?? "" };
};
const text = (name: string, label: string, value: string): StudioControl => ({ kind: "text", name, label, default: value });
const toggle = (name: string, label: string, value: boolean): StudioControl => ({
  kind: "toggle",
  name,
  label,
  default: value,
});
const range = (name: string, label: string, min: number, max: number, value: number, step = 1): StudioControl => ({
  kind: "range",
  name,
  label,
  min,
  max,
  step,
  default: value,
});

const feedbackEvents = (href: string) =>
  docProp(href, "onFeedback")
    ?.type.match(/"[^"]+"/g)
    ?.map((s) => s.slice(1, -1)) ?? [];

const about = (href: string) => ({ href, name: docs(href)?.name ?? href, description: docs(href)?.description ?? "" });

const section = (slug: string, category: string) => ({
  id: slug,
  kind: "section" as const,
  group: "Sections" as const,
  category,
  ...about(`/components/${slug}`),
  events: [],
});
const component = (slug: string, category: string) => ({
  id: slug,
  kind: "element" as const,
  group: "Components" as const,
  category,
  ...about(`/components/${slug}`),
});
const primitive = (slug: string, category: string) => ({
  id: slug,
  kind: "element" as const,
  group: "Primitives" as const,
  category,
  ...about(`/primitives/${slug}`),
  events: feedbackEvents(`/primitives/${slug}`),
});

const s = (v: StudioValue | undefined) => String(v ?? "");
const n = (v: StudioValue | undefined) => Number(v ?? 0);

const PLANS = [
  { value: "starter", label: "Starter", description: "For side projects." },
  { value: "pro", label: "Pro", description: "For growing teams." },
  { value: "team", label: "Team", description: "For the whole company." },
];
const FRUITS = ["Apple", "Banana", "Cherry", "Mango"].map((f) => ({ value: f.toLowerCase(), label: f }));
const TABS = ["Overview", "Activity", "Settings"].map((t) => ({
  value: t.toLowerCase(),
  label: t,
  content: <p className="pt-3 text-sm text-muted-foreground">{t} goes here.</p>,
}));
const MENU = [{ label: "Edit" }, { label: "Duplicate" }, "separator" as const, { label: "Delete", destructive: true }];

const pass = () => new Promise((resolve) => setTimeout(resolve, 1800));
const fail = () => new Promise((_, reject) => setTimeout(() => reject(new Error("No passkey found on this device.")), 1600));

export const BLANK = "blank";

const SURFACES: Record<string, string> = {
  plain: "bg-background",
  card: "bg-card",
  dark: "bg-[#08090a]",
  brand: "bg-[linear-gradient(180deg,#3884FF_0%,#096EFF_100%)]",
};

export const ENTRIES: StudioEntry[] = [
  {
    ...section("dimension-hero", "3D scenes"),
    controls: [text("headline", "Headline", DIMENSION_HEADLINE), text("tagline", "Tagline", DIMENSION_TAGLINE)],
    flyInto: ["gallery-corridor", "poster-sphere"],
    events: ["exit"],
    render: ({ props, onExit }) => (
      <DimensionHero
        headline={s(props.headline) || undefined}
        tagline={s(props.tagline) || undefined}
        onFlyThrough={onExit}
        className="size-full"
      />
    ),
  },
  {
    ...section("gallery-corridor", "3D scenes"),
    controls: [],
    render: () => <GalleryCorridor className="size-full" />,
  },
  {
    ...section("poster-sphere", "3D scenes"),
    controls: [
      choice("/components/poster-sphere", "size", "Size"),
      choice("/components/poster-sphere", "smoothness", "Smoothness"),
      choice("/components/poster-sphere", "movement", "Movement"),
    ],
    render: ({ props }) => (
      <PosterSphere
        size={s(props.size) as "sm" | "md" | "lg"}
        smoothness={s(props.smoothness) as "snappy" | "smooth" | "floaty"}
        movement={s(props.movement) as "drag" | "hover"}
        className="size-full"
      />
    ),
  },
  {
    ...section("ascii-jellyfish", "Ambient"),
    controls: [choice("/components/ascii-jellyfish", "variant", "Style"), range("count", "Jellyfish", 1, 6, 4)],
    render: ({ props }) => (
      <AsciiJellyfish
        key={n(props.count)}
        variant={s(props.variant) as "color" | "mono"}
        count={n(props.count)}
        className="absolute inset-0"
      />
    ),
  },
  {
    ...section("ascii-butterflies", "Ambient"),
    controls: [choice("/components/ascii-butterflies", "variant", "Style"), range("count", "Butterflies", 1, 5, 3)],
    render: ({ props }) => (
      <AsciiButterflies
        key={n(props.count)}
        variant={s(props.variant) as "color" | "mono"}
        count={n(props.count)}
        className="absolute inset-0"
      />
    ),
  },
  {
    id: BLANK,
    kind: "section",
    group: "Sections",
    category: "Basic",
    name: "Blank Screen",
    description: "An empty screen to place primitives and components on.",
    controls: [{ kind: "choice", name: "surface", label: "Surface", options: Object.keys(SURFACES), default: "plain" }],
    events: [],
    render: ({ props }) => <div className={`absolute inset-0 ${SURFACES[s(props.surface)] ?? SURFACES.plain}`} />,
  },

  {
    ...component("otp-input", "Auth"),
    controls: [],
    events: ["success", "error"],
    render: ({ feedback }) => (
      <OtpInput
        onVerify={async (code) => {
          const ok = await verify(code);
          feedback(ok ? "success" : "error");
          return ok;
        }}
      />
    ),
  },
  {
    ...component("passkey-button", "Auth"),
    controls: [
      { kind: "choice", name: "variant", label: "Variant", options: ["surface", "primary", "outline"], default: "surface" },
      { kind: "choice", name: "size", label: "Size", options: ["default", "lg"], default: "default" },
      { kind: "choice", name: "outcome", label: "Outcome", options: ["verifies", "fails"], default: "verifies" },
    ],
    events: ["scanning", "verified", "error"],
    render: ({ props, feedback }) => (
      <PasskeyButton
        variant={s(props.variant) as "surface" | "primary" | "outline"}
        size={s(props.size) as "default" | "lg"}
        onVerify={props.outcome === "fails" ? fail : pass}
        onStatusChange={(status) => status !== "idle" && feedback(status)}
        resetAfter={2400}
      />
    ),
  },
  {
    ...component("theme-toggle", "Controls"),
    controls: [toggle("sound", "Built-in tick", true)],
    events: ["toggle"],
    render: ({ props, feedback }) => (
      <ThemeToggle sound={props.sound === true} onClick={() => feedback("toggle")} className="size-11 [&_svg]:size-5" />
    ),
  },
  {
    ...component("comic-glitch-text", "Type"),
    controls: [text("text", "Text", "Pixel perfect"), toggle("loop", "Loop", true)],
    events: [],
    render: ({ props }) => (
      <ComicGlitchText key={s(props.text)} loop={props.loop === true} className="text-5xl font-bold whitespace-nowrap">
        {s(props.text) || "Pixel perfect"}
      </ComicGlitchText>
    ),
  },
  {
    ...component("voice-bar", "Voice"),
    controls: [text("placeholder", "Placeholder", "Ask anything")],
    events: ["voice", "submit"],
    render: ({ props, feedback }) => (
      <VoiceBar
        placeholder={s(props.placeholder)}
        onVoiceStart={() => feedback("voice")}
        onSubmit={() => feedback("submit")}
        className="w-[min(560px,80vw)]"
      />
    ),
  },

  {
    ...primitive("button", "Actions"),
    controls: [
      text("label", "Label", "Get started"),
      choice("/primitives/button", "variant", "Variant"),
      choice("/primitives/button", "size", "Size"),
      choice("/primitives/button", "status", "Status"),
    ],
    render: ({ props, feedback }) => (
      <Button
        variant={s(props.variant) as "primary"}
        size={s(props.size) as "md"}
        status={s(props.status) as "idle"}
        onFeedback={feedback}
      >
        {props.size === "icon" ? "+" : s(props.label)}
      </Button>
    ),
  },
  {
    ...primitive("input", "Inputs"),
    controls: [text("label", "Label", "Email")],
    render: ({ props, feedback }) => <Input label={s(props.label)} className="w-64" onFeedback={feedback} />,
  },
  {
    ...primitive("textarea", "Inputs"),
    controls: [text("placeholder", "Placeholder", "Write a message"), range("maxLength", "Max length", 20, 280, 140, 20)],
    render: ({ props, feedback }) => (
      <Textarea
        placeholder={s(props.placeholder)}
        maxLength={n(props.maxLength)}
        rows={3}
        className="w-72"
        onFeedback={feedback}
      />
    ),
  },
  {
    ...primitive("checkbox", "Choices"),
    controls: [text("label", "Label", "Remember me"), toggle("checked", "Checked", false)],
    render: ({ props, feedback }) => (
      <label className="flex items-center gap-2.5 text-sm font-medium whitespace-nowrap">
        <Checkbox key={String(props.checked)} defaultChecked={props.checked === true} onFeedback={feedback} />
        {s(props.label)}
      </label>
    ),
  },
  {
    ...primitive("switch", "Choices"),
    controls: [text("label", "Label", "Notifications"), toggle("checked", "On", true)],
    render: ({ props, feedback }) => (
      <label className="flex items-center gap-2.5 text-sm font-medium whitespace-nowrap">
        <Switch key={String(props.checked)} defaultChecked={props.checked === true} onFeedback={feedback} />
        {s(props.label)}
      </label>
    ),
  },
  {
    ...primitive("radio-group", "Choices"),
    controls: [],
    render: ({ feedback }) => <RadioGroup options={PLANS} defaultValue="pro" className="w-64" onFeedback={feedback} />,
  },
  {
    ...primitive("slider", "Inputs"),
    controls: [range("value", "Value", 0, 100, 40), range("ticks", "Ticks", 0, 10, 0)],
    render: ({ props, feedback }) => (
      <Slider
        key={n(props.value)}
        defaultValue={n(props.value)}
        ticks={n(props.ticks) || undefined}
        aria-label="Value"
        className="w-64"
        onFeedback={feedback}
      />
    ),
  },
  {
    ...primitive("select", "Inputs"),
    controls: [text("placeholder", "Placeholder", "Pick a fruit")],
    render: ({ props, feedback }) => (
      <Select
        options={FRUITS}
        placeholder={s(props.placeholder)}
        aria-label="Fruit"
        className="w-56"
        onFeedback={feedback}
      />
    ),
  },
  {
    ...primitive("tabs", "Choices"),
    controls: [],
    render: ({ feedback }) => <Tabs items={TABS} defaultValue="overview" className="w-80" onFeedback={feedback} />,
  },
  {
    ...primitive("badge", "Display"),
    controls: [
      text("label", "Label", "New"),
      choice("/primitives/badge", "tone", "Tone"),
      choice("/primitives/badge", "variant", "Variant"),
      choice("/primitives/badge", "size", "Size"),
    ],
    render: ({ props }) => (
      <Badge tone={s(props.tone) as "neutral"} variant={s(props.variant) as "soft"} size={s(props.size) as "md"}>
        {s(props.label)}
      </Badge>
    ),
  },
  {
    ...primitive("avatar", "Display"),
    controls: [
      text("name", "Name", "Ada Lovelace"),
      choice("/primitives/avatar", "size", "Size"),
      choice("/primitives/avatar", "shape", "Shape"),
      {
        kind: "choice",
        name: "status",
        label: "Status",
        options: ["none", ...(docProp("/primitives/avatar", "status")?.options ?? [])],
        default: "none",
      },
      toggle("ring", "Ring", false),
    ],
    render: ({ props }) => {
      const status = s(props.status);
      return (
        <Avatar
          name={s(props.name) || "?"}
          size={s(props.size) as "md"}
          shape={s(props.shape) as "squircle"}
          status={status === "none" ? undefined : (status as "online")}
          ring={props.ring === true}
        />
      );
    },
  },
  {
    ...primitive("progress", "Display"),
    controls: [range("value", "Value", 0, 100, 60)],
    render: ({ props }) => <Progress value={n(props.value)} className="w-64" />,
  },
  {
    ...primitive("tooltip", "Overlays"),
    controls: [
      text("content", "Content", "Copied to clipboard"),
      text("label", "Trigger", "Hover me"),
      choice("/primitives/tooltip", "side", "Side"),
    ],
    render: ({ props, feedback }) => (
      <Tooltip content={s(props.content)} side={s(props.side) as "top"} onFeedback={feedback}>
        <Button variant="secondary">{s(props.label)}</Button>
      </Tooltip>
    ),
  },
  {
    ...primitive("popover", "Overlays"),
    controls: [
      text("label", "Trigger", "Share"),
      choice("/primitives/popover", "side", "Side"),
      choice("/primitives/popover", "align", "Align"),
    ],
    render: ({ props, feedback }) => (
      <Popover
        trigger={<Button variant="secondary">{s(props.label)}</Button>}
        side={s(props.side) as "bottom"}
        align={s(props.align) as "center"}
        onFeedback={feedback}
      >
        <p className="w-56 text-sm text-muted-foreground">Anyone with the link can view this page.</p>
      </Popover>
    ),
  },
  {
    ...primitive("dialog", "Overlays"),
    controls: [text("label", "Trigger", "Delete project"), text("title", "Title", "Delete this project?")],
    render: ({ props, feedback }) => (
      <Dialog
        trigger={<Button variant="destructive">{s(props.label)}</Button>}
        title={s(props.title)}
        description="This cannot be undone."
        onFeedback={feedback}
      />
    ),
  },
  {
    ...primitive("dropdown-menu", "Overlays"),
    controls: [text("label", "Trigger", "Options"), choice("/primitives/dropdown-menu", "align", "Align")],
    render: ({ props, feedback }) => (
      <DropdownMenu
        trigger={<Button variant="secondary">{s(props.label)}</Button>}
        items={MENU}
        align={s(props.align) as "start"}
        onFeedback={feedback}
      />
    ),
  },
];

export const entry = (id: string) => ENTRIES.find((e) => e.id === id);

export const defaults = (e: StudioEntry): Record<string, StudioValue> =>
  Object.fromEntries(e.controls.map((c) => [c.name, c.default]));

export const canFlyInto = (from: string, to: string) => !!entry(from)?.flyInto?.includes(to);

const TRIGGER_LABELS: Record<string, string> = { exit: "On fly-through", "after-delay": "After delay", tap: "On tap" };
export const triggerLabel = (trigger: string) => TRIGGER_LABELS[trigger] ?? `On ${trigger}`;

// every element can be tapped, and every screen can move on by itself
export const triggers = (e: StudioEntry) => [...e.events, e.kind === "section" ? "after-delay" : "tap"];

export const transitionsFor = (from: string, to?: string) =>
  TRANSITIONS.filter((t) => t !== "fly-through" || (to !== undefined && canFlyInto(from, to)));

// unnamed screens of the same kind get numbered so links and layers stay readable
export function screenName(section: StudioSection, sections: StudioSection[]) {
  if (section.name) return section.name;
  const base = entry(section.entry)?.name ?? "Screen";
  const same = sections.filter((s) => s.entry === section.entry);
  return same.length > 1 ? `${base} ${same.indexOf(section) + 1}` : base;
}
