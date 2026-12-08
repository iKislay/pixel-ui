"use client";

import { lazy, type ComponentType, type ReactNode } from "react";
import { DEMOS as PRIMITIVE_DEMOS } from "@/components/primitives/demos";
import { DIMENSION_HEADLINE, DIMENSION_TAGLINE } from "@/components/Description/SidebarControls";
import { components } from "@/lib/components";
import { primitives } from "@/lib/primitives";

export type StudioKind = "component" | "primitive";

export type StudioField = { name: string; label: string; placeholder: string };

export type StudioEntry = {
  id: string;
  kind: StudioKind;
  slug: string;
  name: string;
  description: string;
  href: string;
  // fills the screen in the preview
  section: boolean;
  // calls onDone by itself, so it can flow into the next block without a button
  finishes: boolean;
  fields: StudioField[];
  render: (props: { fields: Record<string, string>; onDone: () => void }) => ReactNode;
};

const DimensionHero = lazy(() => import("@/components/ui/dimension-hero").then((m) => ({ default: m.DimensionHero })));
const GalleryCorridor = lazy(() =>
  import("@/components/ui/gallery-corridor").then((m) => ({ default: m.GalleryCorridor })),
);

const DEMOS: Record<string, ComponentType> = {
  "poster-sphere": lazy(() => import("@/app/components/(docs)/poster-sphere/demo")),
  "swarm-reveal": lazy(() => import("@/app/components/(docs)/swarm-reveal/demo")),
  "comic-glitch-text": lazy(() => import("@/app/components/(docs)/comic-glitch-text/demo")),
  "metal-button": lazy(() => import("@/app/components/(docs)/metal-button/demo")),
  "passkey-button": lazy(() => import("@/app/components/(docs)/passkey-button/demo")),
  "otp-input": lazy(() => import("@/app/components/(docs)/otp-input/demo")),
  "voice-bar": lazy(() => import("@/app/components/(docs)/voice-bar/demo")),
  "audio-chat-room": lazy(() => import("@/app/components/(docs)/audio-chat-room/demo")),
  "member-selector": lazy(() => import("@/app/components/(docs)/member-selector/demo")),
  toast: lazy(() => import("@/app/components/(docs)/toast/demo")),
  "theme-toggle": lazy(() => import("@/app/components/(docs)/theme-toggle/demo")),
  "pull-to-refresh": lazy(() => import("@/app/components/(docs)/pull-to-refresh/demo")),
  "spider-cursor": lazy(() => import("@/app/components/(docs)/spider-cursor/demo")),
  "ascii-jellyfish": lazy(() => import("@/app/components/(docs)/ascii-jellyfish/demo")),
  "ascii-butterflies": lazy(() => import("@/app/components/(docs)/ascii-butterflies/demo")),
  "tracked-butterfly-ascii": lazy(() => import("@/app/components/(docs)/tracked-butterfly-ascii/demo")),
};

const base = (kind: StudioKind, slug: string) => {
  const href = `/${kind}s/${slug}`;
  const item = (kind === "component" ? components : primitives).find((c) => c.href === href);
  return {
    id: `${kind}:${slug}`,
    kind,
    slug,
    href,
    name: item?.name ?? slug,
    description: item?.description ?? "",
    section: false,
    finishes: false,
    fields: [],
  };
};

export const ENTRIES: StudioEntry[] = [
  {
    ...base("component", "dimension-hero"),
    section: true,
    finishes: true,
    fields: [
      { name: "headline", label: "Headline", placeholder: DIMENSION_HEADLINE },
      { name: "tagline", label: "Tagline", placeholder: DIMENSION_TAGLINE },
    ],
    render: ({ fields, onDone }) => (
      <DimensionHero
        headline={fields.headline || undefined}
        tagline={fields.tagline || undefined}
        onFlyThrough={onDone}
        className="size-full"
      />
    ),
  },
  {
    ...base("component", "gallery-corridor"),
    section: true,
    render: () => <GalleryCorridor className="size-full" />,
  },
  ...Object.entries(DEMOS).map(([slug, Demo]) => ({ ...base("component", slug), render: () => <Demo /> })),
  ...Object.entries(PRIMITIVE_DEMOS).map(([slug, Demo]) => ({
    ...base("primitive", slug),
    render: () => (
      <div className="flex min-h-[320px] items-center justify-center p-8">
        <Demo />
      </div>
    ),
  })),
];

export const entry = (id: string) => ENTRIES.find((e) => e.id === id);
