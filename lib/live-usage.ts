"use client";

import { usePathname } from "next/navigation";
import { usePreviewValues } from "@/components/preview/PreviewControls";
import { swatchProp, type ComponentItem } from "@/lib/components";
import { BACKGROUND_CONTROLS } from "@/lib/background-controls";

type Value = string | number | boolean | { jsx: string };
type Props = Record<string, Value | undefined>;
type Read = (name: string) => string | undefined;
type Live = { tag?: string; props: Props; imports?: string[] };

const onOff = (v?: string) => (v === undefined ? undefined : v === "on");
const num = (v?: string) => (v === undefined ? undefined : Number(v));
const json = (v?: string) => (v ? (JSON.parse(v) as Record<string, string | number>) : {});
const literal = (style: Record<string, unknown>) =>
  Object.keys(style).length ? { jsx: `{ ${Object.entries(style).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(", ")} }` } : undefined;

const ascii = (r: Read): Live => ({ props: { variant: r("variant"), count: num(r("count")) } });

const PRICING_BACKGROUND: Record<string, string> = {
  "rising glow": `<RisingGlow lines={[]} emphasis="" interactive={false} />`,
};

function liveBackground(r: Read): Live {
  const bg = r("background");
  const name = bg && bg !== "none" ? bg.replace(/(^| )(\w)/g, (_, __, c: string) => c.toUpperCase()) : undefined;
  return {
    props: { background: bg === undefined ? undefined : { jsx: name ? (PRICING_BACKGROUND[bg] ?? `<${name} />`) : "null" } },
    imports: name ? [`import { ${name} } from "@/components/ui/pixel/${bg!.replace(/ /g, "-")}"`] : [],
  };
}

const LIVE: Record<string, (read: Read) => Live> = {
  "/backgrounds/ascii-butterflies": ascii,
  "/backgrounds/ascii-jellyfish": ascii,
  "/components/swarm-reveal": (r) => ({
    props: { variant: r("variant"), cursors: num(r("cursors")), status: onOff(r("status")) },
  }),
  "/primitives/comic-glitch-text": (r) => ({ props: { loop: onOff(r("loop")) } }),
  "/components/dimension-hero": (r) => ({ props: { headline: r("headline"), tagline: r("tagline") } }),
  "/components/ai-image-reveal": (r) => ({ props: { density: num(r("density")) } }),
  "/components/member-selector": (r) => ({ props: { maxVisible: num(r("maxVisible")) } }),
  "/components/poster-sphere": (r) => ({
    props: { size: r("size"), smoothness: r("smoothness"), movement: r("movement") },
  }),
  "/components/referral-modal": liveBackground,
  "/components/referral-reward-modal": liveBackground,
  "/components/pricing-section": (r) => {
    const live = liveBackground(r);
    return { ...live, tag: "PricingCard", props: { ...live.props, halo: r("halo") } };
  },
  "/components/distortion-wave": (r) => {
    const live = r("dw-live");
    const resolution = r("dw-resolution");
    return {
      props: {
        type: r("dw-type") === "scene" ? undefined : r("dw-type"),
        palette: r("dw-palette") === "scene" ? undefined : r("dw-palette"),
        live: live === undefined || live === "animations" ? live : live === "on",
        capture: r("dw-capture") === undefined ? undefined : r("dw-capture") === "picture",
        resolution: resolution === "display" ? undefined : num(resolution?.replace("x", "")),
        reducedMotion: r("dw-motion"),
        waveStyle: literal(json(r("dw-style"))),
      },
    };
  },
  "/components/voice-glow": (r) => ({
    props: {
      type: r("vg-type"),
      colorVariant: r("vg-variant"),
      theme: r("vg-theme"),
      processing: onOff(r("vg-processing")),
      active: onOff(r("vg-active")),
      paused: onOff(r("vg-paused")),
      ...json(r("vg-style")),
    },
  }),
  "/primitives/metal-button": (r) => {
    const glow = r("mt-glow");
    return {
      tag: "MetalButton",
      props: {
        preset: r("mt-preset"),
        variant: r("mt-variant"),
        innerShadow: onOff(r("mt-inner")),
        disableGlow: glow === undefined ? undefined : glow === "off",
        paused: onOff(r("mt-paused")),
        ...json(r("mt-style")),
      },
    };
  },
  "/primitives/badge": (r) => ({ props: { variant: r("variant"), size: r("size") } }),
  "/primitives/avatar": (r) => ({
    props: { shape: r("shape"), size: r("size"), ring: r("ring") === undefined ? undefined : r("ring") === "show" },
  }),
};

// palettes are theme-dependent colours in the preview, so they stay out of the snippet
function backgroundProps(r: Read): Props {
  return Object.fromEntries(
    Object.entries(json(r("bg-style")))
      .filter(([key]) => key !== "palette")
      .map(([key, v]) => [key, v === "on" || v === "off" ? v === "on" : key === "matrix" ? Number(v) : v]),
  );
}

function format(name: string, value: Value) {
  if (value === true) return name;
  if (typeof value === "object") return `${name}={${value.jsx}}`;
  if (typeof value === "string" && !value.includes('"')) return `${name}="${value}"`;
  return `${name}={${JSON.stringify(value)}}`;
}

export function withProps(code: string, tag: string, props: Props, imports: string[] = []) {
  const entries = Object.entries(props).filter((e): e is [string, Value] => e[1] !== undefined);
  const open = new RegExp(`<${tag}(?=[\\s/>])`).exec(code);
  if (!entries.length || !open) return code;

  const from = open.index + open[0].length;
  let depth = 0;
  let quote = false;
  let end = from;
  for (; end < code.length; end++) {
    const c = code[end];
    if (depth === 0 && c === '"') quote = !quote;
    else if (!quote && c === "{") depth++;
    else if (!quote && c === "}") depth--;
    else if (!quote && depth === 0 && c === ">") break;
  }
  if (code[end - 1] === "/") end--;

  let attrs = code.slice(from, end);
  for (const [name] of entries)
    attrs = attrs.replace(new RegExp(`\\s+${name}(=("[^"]*"|\\{[^{}]*\\}|\\{\\{[^{}]*\\}\\}))?(?=[\\s/>]|$)`), "");
  const trail = /\s*$/.exec(attrs)![0];
  const indent = /\n([ \t]*)\S/.exec(attrs);
  const sep = indent ? `\n${indent[1]}` : " ";
  attrs = attrs.slice(0, attrs.length - trail.length) + entries.map(([n, v]) => sep + format(n, v)).join("") + trail;

  let next = code.slice(0, from) + attrs + code.slice(end);
  const missing = imports.filter((line) => !next.includes(line));
  if (missing.length) {
    const lines = next.split("\n");
    const last = lines.findLastIndex((line) => line.startsWith("import "));
    lines.splice(last + 1, 0, ...missing);
    next = lines.join("\n");
  }
  return next;
}

// the snippet keeps its authored form until a control is touched, then carries each touched value
export function useLiveUsage(item?: ComponentItem) {
  const pathname = usePathname();
  const read = usePreviewValues();
  const usage = item?.usage;
  if (!usage) return usage;

  const live = LIVE[pathname]?.(read) ?? { props: pathname in BACKGROUND_CONTROLS ? backgroundProps(read) : {} };
  const swatch = swatchProp(item);
  if (swatch) live.props[swatch.name] ??= read(swatch.name);
  const tag = live.tag ?? /import \{\s*(\w+)[^}]*\} from "@\/components\/ui\//.exec(usage)?.[1];
  return tag ? withProps(usage, tag, live.props, live.imports) : usage;
}
