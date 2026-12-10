"use client";

import { lazy, type ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Caption, CaptionLink } from "@/components/ui/caption";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { ComicGlitchText } from "@/components/ui/comic-glitch-text";
import { Dialog } from "@/components/ui/dialog";
import { Disclosure } from "@/components/ui/disclosure";
import { FileCard } from "@/components/ui/file-card";
import { IconTile } from "@/components/ui/icon-tile";
import { ListItem } from "@/components/ui/list-item";
import { MonthCalendar } from "@/components/ui/month-calendar";
import { NavItem } from "@/components/ui/nav-item";
import { SearchField } from "@/components/ui/search-field";
import { SegmentedBar } from "@/components/ui/segmented-bar";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { MailSent } from "@/components/ui/mail-sent";
import { OtpInput } from "@/components/ui/otp-input";
import { PasskeyButton } from "@/components/ui/passkey-button";
import { Popover } from "@/components/ui/popover";
import { Progress } from "@/components/ui/progress";
import { ProviderButton, type Provider } from "@/components/ui/provider-button";
import { RadioGroup } from "@/components/ui/radio-group";
import { ResendTimer } from "@/components/ui/resend-timer";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs } from "@/components/ui/tabs";
import { Text, TEXT_STYLES, type TextStyle } from "@/components/ui/text";
import { Textarea } from "@/components/ui/textarea";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { ALIGN, CANVAS_HEIGHT, frameClass, frameStyle, GAPS, JUSTIFY, lines, paragraphClass, parts, PADDING, SCREEN, TEXT_SIZES, dayEvents } from "@/lib/design/classes";
import { ICONS } from "@/lib/design/icons";
import { runs } from "@/lib/design/markup";
import type { Node } from "@/lib/design/node";
import type { Value } from "@/lib/design/registry";

export type RenderContext = {
  node: Node;
  props: Record<string, Value>;
  // the children of a slot, already rendered
  slot: (name: string) => ReactNode;
  fire: (event: string) => void;
};

const DimensionHero = lazy(() => import("@/components/ui/dimension-hero").then((m) => ({ default: m.DimensionHero })));
const GalleryCorridor = lazy(() => import("@/components/ui/gallery-corridor").then((m) => ({ default: m.GalleryCorridor })));
const PosterSphere = lazy(() => import("@/components/ui/poster-sphere").then((m) => ({ default: m.PosterSphere })));
const LedgerTerrain = lazy(() => import("@/components/ui/ledger-terrain").then((m) => ({ default: m.LedgerTerrain })));
const DitherTide = lazy(() => import("@/components/ui/dither-tide").then((m) => ({ default: m.DitherTide })));
const BrailleHills = lazy(() => import("@/components/ui/braille-hills").then((m) => ({ default: m.BrailleHills })));
const FilmGrain = lazy(() => import("@/components/ui/film-grain").then((m) => ({ default: m.FilmGrain })));
const RisingGlow = lazy(() => import("@/components/ui/rising-glow").then((m) => ({ default: m.RisingGlow })));
const AsciiJellyfish = lazy(() => import("@/components/ui/ascii-jellyfish").then((m) => ({ default: m.AsciiJellyfish })));
const AsciiButterflies = lazy(() =>
  import("@/components/ui/ascii-butterflies").then((m) => ({ default: m.AsciiButterflies })),
);
const VoiceBar = lazy(() => import("@/components/ui/voice-bar").then((m) => ({ default: m.VoiceBar })));
const MetalButton = lazy(() => import("@/components/ui/metal-button").then((m) => ({ default: m.MetalButton })));

const s = (v: Value | undefined) => String(v ?? "");
const n = (v: Value | undefined) => Number(v ?? 0);
export const textStyle = (v: Value | undefined) => TEXT_STYLES[s(v) as TextStyle] ?? TEXT_STYLES.sans;

const options = (v: Value | undefined) => lines(v).map((label, i) => ({ value: `${i}`, label }));

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const glyph = (v: Value | undefined) => {
  const Glyph = ICONS[s(v)];
  return Glyph ? <Glyph /> : undefined;
};

const pass = () => new Promise((resolve) => setTimeout(resolve, 1800));
const fail = () => new Promise((_, reject) => setTimeout(() => reject(new Error("No passkey found on this device.")), 1600));

// what sits behind a page or block: its background slot, filling it
const Backdrop = ({ children }: { children: ReactNode }) => <div className="absolute inset-0 -z-10 overflow-hidden">{children}</div>;

export const RENDERERS: Record<string, (c: RenderContext) => ReactNode> = {
  template: ({ slot }) => slot("pages"),
  page: ({ slot }) => (
    <div className="@container relative isolate min-h-[var(--screen)]">
      <Backdrop>{slot("background")}</Backdrop>
      {slot("blocks")}
      {/* the page's own layer, where anything placed freely sits over its blocks */}
      <div className="pointer-events-none absolute inset-0 z-10 *:pointer-events-auto">{slot("items")}</div>
    </div>
  ),

  "dimension-hero": ({ props, fire }) => (
    <DimensionHero
      headline={s(props.headline) || undefined}
      tagline={s(props.tagline) || undefined}
      headlineStyle={textStyle(props.headlineStyle)}
      taglineStyle={textStyle(props.taglineStyle)}
      onFlyThrough={() => fire("exit")}
      className={cn(SCREEN, "w-full")}
    />
  ),
  "gallery-corridor": () => <GalleryCorridor className={cn(SCREEN, "w-full")} />,
  "poster-sphere": ({ props }) => (
    <PosterSphere
      size={s(props.size) as "sm" | "md" | "lg"}
      smoothness={s(props.smoothness) as "snappy" | "smooth" | "floaty"}
      movement={s(props.movement) as "drag" | "hover"}
      className={cn(SCREEN, "w-full")}
    />
  ),
  section: ({ props, slot }) =>
    props.layout === "free" ? (
      // free content is placed against the section itself, so it needs a height of its own
      <section className="relative isolate h-[calc(var(--screen)*0.75)] w-full">
        <Backdrop>{slot("background")}</Backdrop>
        {slot("content")}
      </section>
    ) : (
      <section className={cn("relative isolate flex flex-col", GAPS.md, ALIGN[s(props.align)], PADDING[s(props.padding)])}>
        <Backdrop>{slot("background")}</Backdrop>
        {slot("content")}
      </section>
    ),
  canvas: ({ props, slot }) => (
    <div className={cn("relative isolate w-full", CANVAS_HEIGHT[s(props.height)] ?? SCREEN)}>
      <Backdrop>{slot("background")}</Backdrop>
      {slot("items")}
    </div>
  ),

  "ascii-jellyfish": ({ props }) => (
    <AsciiJellyfish key={n(props.count)} variant={s(props.variant) as "color" | "mono"} count={n(props.count)} className="absolute inset-0" />
  ),
  "ascii-butterflies": ({ props }) => (
    <AsciiButterflies key={n(props.count)} variant={s(props.variant) as "color" | "mono"} count={n(props.count)} className="absolute inset-0" />
  ),

  text: ({ props }) => {
    const style = textStyle(props.style);
    const size = TEXT_SIZES[s(props.size)] ?? TEXT_SIZES.md;
    const content = s(props.content) || " ";
    return props.effect === "glitch" ? (
      <ComicGlitchText key={content} style={style} className={cn(size, "whitespace-nowrap")}>
        {content}
      </ComicGlitchText>
    ) : (
      <Text style={style} className={size}>
        {content}
      </Text>
    );
  },
  caption: ({ props, fire }) => (
    <Caption size={s(props.size) as "sm" | "xs"} onFeedback={fire} className="max-w-72">
      {runs(s(props.content)).map((run, i) =>
        run.as === "link" ? (
          <CaptionLink key={i} href="#" onClick={(e) => e.preventDefault()}>
            {run.text}
          </CaptionLink>
        ) : run.as === "bold" ? (
          <strong key={i}>{run.text}</strong>
        ) : (
          run.text
        ),
      )}
    </Caption>
  ),

  button: ({ props, fire }) => (
    <Button
      variant={s(props.variant) as "primary"}
      size={s(props.size) as "md"}
      status={s(props.status) as "idle"}
      block={props.block === true}
      aria-label={props.size === "icon" ? s(props.label) || undefined : undefined}
      onFeedback={fire}
    >
      {props.size === "icon" ? (glyph(props.icon) ?? "+") : (
        <>
          {glyph(props.icon)}
          {s(props.label)}
        </>
      )}
    </Button>
  ),
  "metal-button": ({ props, fire }) => (
    <MetalButton preset={s(props.preset) as "chromatic"}>
      <button
        type="button"
        onClick={() => fire("press")}
        className="cursor-pointer rounded-full bg-black px-6 py-3 text-sm font-semibold text-white"
      >
        {s(props.label)}
      </button>
    </MetalButton>
  ),
  "passkey-button": ({ props, fire }) => (
    <PasskeyButton
      labels={s(props.label) ? { idle: s(props.label) } : undefined}
      variant={s(props.variant) as "surface" | "primary" | "outline"}
      size={s(props.size) as "default" | "lg"}
      onVerify={props.outcome === "fails" ? fail : pass}
      onStatusChange={(status) => status !== "idle" && fire(status)}
      resetAfter={2400}
    />
  ),

  "provider-button": ({ props, fire }) => (
    <ProviderButton provider={s(props.provider) as Provider} onFeedback={fire}>
      {s(props.label) || undefined}
    </ProviderButton>
  ),
  "resend-timer": ({ props, fire }) => (
    <ResendTimer key={n(props.seconds)} seconds={n(props.seconds)} label={s(props.label) || undefined} onFeedback={fire} />
  ),

  switch: ({ props, fire }) => (
    <label className="flex items-center gap-2.5 text-sm font-medium whitespace-nowrap">
      <Switch key={String(props.checked)} defaultChecked={props.checked === true} onFeedback={fire} />
      {s(props.label)}
    </label>
  ),
  checkbox: ({ props, fire }) => (
    <label className="flex items-center gap-2.5 text-sm font-medium whitespace-nowrap">
      <Checkbox key={String(props.checked)} defaultChecked={props.checked === true} onFeedback={fire} />
      {s(props.label)}
    </label>
  ),
  "theme-toggle": ({ fire }) => <ThemeToggle onFeedback={fire} className="size-11 [&_svg]:size-5" />,

  input: ({ props, fire }) => <Input label={s(props.label)} className={props.block === true ? "w-full" : "w-64"} onFeedback={fire} />,
  textarea: ({ props, fire }) => (
    <Textarea placeholder={s(props.placeholder)} maxLength={n(props.maxLength)} rows={3} className={props.block === true ? "w-full" : "w-72"} onFeedback={fire} />
  ),
  "otp-input": ({ props, fire }) => (
    <OtpInput
      key={n(props.length)}
      label={s(props.label) || undefined}
      length={n(props.length)}
      onVerify={async (code) => {
        await wait(1200);
        const ok = code === s(props.code);
        fire(ok ? "success" : "error");
        return ok;
      }}
    />
  ),
  "voice-bar": ({ props, fire }) => (
    <VoiceBar
      placeholder={s(props.placeholder)}
      onVoiceStart={() => fire("voice")}
      onSubmit={() => fire("submit")}
      className="w-[min(560px,80vw)]"
    />
  ),

  select: ({ props, fire }) => (
    <Select
      options={options(props.options)}
      placeholder={s(props.placeholder)}
      aria-label={s(props.placeholder) || "Choose"}
      className="w-56"
      onFeedback={fire}
    />
  ),
  "radio-group": ({ props, fire }) => {
    const items = lines(props.options).map((line, i) => {
      const [label, ...rest] = line.split(":");
      return { value: `${i}`, label: label.trim(), description: rest.join(":").trim() || undefined };
    });
    return <RadioGroup key={s(props.options)} options={items} defaultValue={items[0]?.value} className="w-64" onFeedback={fire} />;
  },
  tabs: ({ props, fire }) => {
    const items = lines(props.tabs).map((t, i) => ({
      value: `${i}`,
      label: t,
      content: <p className="pt-3 text-sm text-muted-foreground">{t} goes here.</p>,
    }));
    return <Tabs key={s(props.tabs)} items={items} defaultValue={items[0]?.value} className="w-80" onFeedback={fire} />;
  },

  slider: ({ props, fire }) => (
    <Slider
      key={n(props.value)}
      defaultValue={n(props.value)}
      ticks={n(props.ticks) || undefined}
      aria-label="Value"
      className="w-64"
      onFeedback={fire}
    />
  ),
  progress: ({ props }) => <Progress value={n(props.value)} className="w-64" />,

  card: ({ props, slot }) => (
    <Card
      spotlight={props.spotlight === true}
      className={cn(props.size === "lg" ? "w-96" : "w-80", "text-left", props.look === "outline" && "bg-background shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_12px_40px_-16px_rgb(0_0_0/0.18)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]")}
    >
      {slot("title")}
      <div className="flex flex-col gap-3 empty:hidden">{slot("body")}</div>
      <div className="flex flex-wrap gap-2 empty:hidden">{slot("actions")}</div>
    </Card>
  ),
  badge: ({ props }) => (
    <Badge tone={s(props.tone) as "neutral"} variant={s(props.variant) as "soft"} size={s(props.size) as "md"}>
      {s(props.label)}
    </Badge>
  ),
  avatar: ({ props }) => {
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
  separator: ({ props }) => <Separator label={s(props.label) || undefined} className="w-64" />,
  "mail-sent": () => <MailSent />,

  tooltip: ({ props, fire }) => (
    <Tooltip content={s(props.content)} side={s(props.side) as "top"} onFeedback={fire}>
      <Button variant="secondary">{s(props.label)}</Button>
    </Tooltip>
  ),
  popover: ({ props, fire }) => (
    <Popover
      trigger={<Button variant="secondary">{s(props.label)}</Button>}
      side={s(props.side) as "bottom"}
      align={s(props.align) as "center"}
      onFeedback={fire}
    >
      <p className="w-56 text-sm text-muted-foreground">{s(props.content)}</p>
    </Popover>
  ),
  dialog: ({ props, fire }) => (
    <Dialog
      trigger={<Button variant="destructive">{s(props.label)}</Button>}
      title={s(props.title)}
      description={s(props.description) || undefined}
      onFeedback={fire}
    />
  ),
  "dropdown-menu": ({ props, fire }) => (
    <DropdownMenu
      trigger={<Button variant="secondary">{s(props.label)}</Button>}
      items={lines(props.items).map((l) =>
        l === "---" ? ("separator" as const) : l.startsWith("!") ? { label: l.slice(1).trim(), destructive: true } : { label: l },
      )}
      align={s(props.align) as "start"}
      onFeedback={fire}
    />
  ),

  "ledger-terrain": ({ props }) => (
    <LedgerTerrain theme={s(props.theme) as "auto"} speed={n(props.speed)} scale={n(props.scale)} className="absolute inset-0" />
  ),
  "dither-tide": ({ props }) => (
    <DitherTide theme={s(props.theme) as "auto"} matrix={n(props.matrix) as 8} density={n(props.density)} speed={n(props.speed)} className="absolute inset-0" />
  ),
  "braille-hills": ({ props }) => (
    <BrailleHills theme={s(props.theme) as "auto"} speed={n(props.speed)} scale={n(props.scale)} className="absolute inset-0" />
  ),
  "film-grain": ({ props }) => <FilmGrain theme={s(props.theme) as "auto"} tint={s(props.tint) as "mono"} opacity={n(props.opacity)} />,
  "rising-glow": ({ props }) => (
    <RisingGlow
      theme={s(props.theme) as "auto"}
      shape={s(props.shape) as "twin"}
      lines={lines(props.lines)}
      emphasis={s(props.emphasis)}
      interactive={props.interactive === true}
      className="absolute inset-0"
    />
  ),
  frame: ({ props, slot }) => (
    <div className={cn("relative isolate", frameClass(props))} style={frameStyle(props)}>
      <Backdrop>{slot("background")}</Backdrop>
      {slot("items")}
    </div>
  ),
  paragraph: ({ props }) => (
    <div className={paragraphClass(props)}>
      {lines(props.content).map((line, i) => (
        <p key={i}>
          {runs(line).map((run, j) =>
            run.as === "link" ? (
              <span key={j} className="text-brand underline">
                {run.text}
              </span>
            ) : run.as === "bold" ? (
              <strong key={j}>{run.text}</strong>
            ) : (
              run.text
            ),
          )}
        </p>
      ))}
    </div>
  ),
  "nav-item": ({ props, fire }) => (
    <NavItem
      icon={glyph(props.icon)}
      trailing={s(props.trailing) || undefined}
      active={props.active === true}
      tone={s(props.tone) as "default"}
      onFeedback={fire}
    >
      {s(props.label)}
    </NavItem>
  ),
  disclosure: ({ props, slot, fire }) => (
    <Disclosure
      key={String(props.open)}
      title={s(props.title)}
      icon={glyph(props.icon)}
      action={
        props.action === "none" ? undefined : (
          <IconTile label={`Add to ${s(props.title)}`} tone="plain">
            {glyph(props.action)}
          </IconTile>
        )
      }
      defaultOpen={props.open === true}
      onFeedback={fire}
    >
      {slot("items")}
    </Disclosure>
  ),
  "list-item": ({ props, fire }) => (
    <ListItem
      name={s(props.name) || "?"}
      subtitle={s(props.subtitle) || undefined}
      preview={s(props.preview) || undefined}
      hint={s(props.hint) || undefined}
      meta={s(props.meta) || undefined}
      chips={lines(props.chips)}
      trailing={glyph(props.trailing)}
      verified={props.verified === true}
      pinned={props.pinned === true}
      selected={props.selected === true}
      onFeedback={fire}
    />
  ),
  "file-card": ({ props, fire }) => <FileCard name={s(props.name)} size={s(props.size) || undefined} onFeedback={fire} />,
  "search-field": ({ props, fire }) => (
    <SearchField placeholder={s(props.placeholder)} shortcut={s(props.shortcut) || undefined} onFeedback={fire} />
  ),
  "icon-tile": ({ props, fire }) => (
    <IconTile label={s(props.label) || "Button"} tone={s(props.tone) as "neutral"} size={s(props.size) as "sm"} onFeedback={fire}>
      {glyph(props.icon)}
    </IconTile>
  ),
  "month-calendar": ({ props, fire }) => (
    <MonthCalendar
      key={n(props.today)}
      year={n(props.year)}
      month={n(props.month)}
      today={n(props.today) || undefined}
      events={dayEvents(props.events)}
      onFeedback={fire}
    />
  ),
  "segmented-bar": ({ props }) => <SegmentedBar label={s(props.label)} data={parts(props.parts)} legend={props.legend === true} />,
  group: ({ props, slot }) =>
    props.layout === "free" ? (
      <div className="relative" style={{ width: Number(props.w) || 360, height: Number(props.h) || 240 }}>
        {slot("items")}
      </div>
    ) : (
      <div
        className={cn(
          "flex",
          props.layout === "row" ? cn("flex-wrap items-center", JUSTIFY[s(props.align)]) : cn("flex-col", ALIGN[s(props.align)]),
          GAPS[s(props.gap)],
        )}
      >
        {slot("items")}
      </div>
    ),
  stack: ({ props, slot }) => (
    <div className={cn("flex flex-col", GAPS[s(props.gap)], ALIGN[s(props.align)])}>{slot("items")}</div>
  ),
  row: ({ props, slot }) => (
    <div className={cn("flex flex-wrap items-center", GAPS[s(props.gap)], JUSTIFY[s(props.justify)])}>{slot("items")}</div>
  ),
};
