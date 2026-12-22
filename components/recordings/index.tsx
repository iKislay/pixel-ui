"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { PRO_RECORDINGS } from "@pro/recordings";
import Fallback from "./Fallback";
import type { RecordingProps } from "./Player";

const RECORDINGS: Record<string, ComponentType<RecordingProps>> = {
  "theme-toggle": dynamic(() => import("./theme-toggle"), { ssr: false }),
  "audio-chat-room": dynamic(() => import("./audio-chat-room"), { ssr: false }),
  "otp-input": dynamic(() => import("./otp-input"), { ssr: false }),
  toast: dynamic(() => import("./toast"), { ssr: false }),
  "member-selector": dynamic(() => import("./member-selector"), { ssr: false }),
  "workflow-canvas": dynamic(() => import("./workflow-canvas"), { ssr: false }),
  "pricing-section": dynamic(() => import("./pricing-section"), { ssr: false }),
  "ascii-jellyfish": dynamic(() => import("./ascii").then((m) => m.Jellyfish), { ssr: false }),
  "ascii-butterflies": dynamic(() => import("./ascii").then((m) => m.Butterflies), { ssr: false }),
  "tracked-butterfly-ascii": dynamic(() => import("./ascii").then((m) => m.TrackedButterfly), { ssr: false }),
  "swarm-reveal": dynamic(() => import("./swarm-reveal"), { ssr: false }),
  "comic-glitch-text": dynamic(() => import("./comic-glitch-text"), { ssr: false }),
  "gallery-corridor": dynamic(() => import("./gallery-corridor"), { ssr: false }),
  "dimension-hero": dynamic(() => import("./dimension-hero"), { ssr: false }),
  "poster-sphere": dynamic(() => import("./poster-sphere"), { ssr: false }),
  "metal-button": dynamic(() => import("./metal-button"), { ssr: false }),
  "passkey-button": dynamic(() => import("./passkey-button"), { ssr: false }),
  "pull-to-refresh": dynamic(() => import("./pull-to-refresh"), { ssr: false }),
  "spider-cursor": dynamic(() => import("./spider-cursor"), { ssr: false }),
  primitives: dynamic(() => import("./primitives"), { ssr: false }),
  charts: dynamic(() => import("./charts"), { ssr: false }),
  "ledger-terrain": dynamic(() => import("./backgrounds").then((m) => m.Ledger), { ssr: false }),
  "dither-tide": dynamic(() => import("./backgrounds").then((m) => m.Tide), { ssr: false }),
  "braille-hills": dynamic(() => import("./backgrounds").then((m) => m.Braille), { ssr: false }),
  "film-grain": dynamic(() => import("./backgrounds").then((m) => m.Grain), { ssr: false }),
  "rising-glow": dynamic(() => import("./backgrounds").then((m) => m.Glow), { ssr: false }),
  "mail-sent": dynamic(() => import("./mail-sent"), { ssr: false }),
  "empty-mailbox": dynamic(() => import("./empty-mailbox"), { ssr: false }),
  "empty-calendar": dynamic(() => import("./empty-calendar"), { ssr: false }),
  packer: dynamic(() => import("./packer"), { ssr: false }),
  "launch-site": dynamic(() => import("./little-world").then((m) => m.LaunchSite), { ssr: false }),
  "lighthouse": dynamic(() => import("./little-world").then((m) => m.Lighthouse), { ssr: false }),
  "mountain-railway": dynamic(() => import("./little-world").then((m) => m.MountainRailway), { ssr: false }),
  "funfair": dynamic(() => import("./little-world").then((m) => m.Funfair), { ssr: false }),
  "drawbridge": dynamic(() => import("./little-world").then((m) => m.Drawbridge), { ssr: false }),
  carrier: dynamic(() => import("./carrier"), { ssr: false }),
  "heart-like": dynamic(() => import("./heart-like"), { ssr: false }),
  "dot-globe": dynamic(() => import("./dot-globe"), { ssr: false }),
  "ai-image-reveal": dynamic(() => import("./ai-image-reveal"), { ssr: false }),
  templates: dynamic(() => import("./templates"), { ssr: false }),
  studio: dynamic(() => import("./studio"), { ssr: false }),
  ...PRO_RECORDINGS,
};

export default function Recording({
  slug,
  ...props
}: RecordingProps & { slug?: string }) {
  const Recorded = slug ? RECORDINGS[slug] : undefined;
  return Recorded ? <Recorded {...props} /> : <Fallback />;
}
