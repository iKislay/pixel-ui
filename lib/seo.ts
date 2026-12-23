import type { Metadata } from "next";
import { sectionFor } from "@/lib/sections";
import { type ComponentItem, activeComponent, galleryComponents } from "@/lib/components";
import {
  SITE_ALT_NAMES,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_REPO,
  SITE_URL,
} from "@/lib/site";

export const SITE_KEYWORDS = [
  "pixelui",
  "pixel ui",
  "pixel ui components",
  "react components",
  "next.js components",
  "shadcn registry",
  "shadcn components",
  "animated ui components",
  "framer motion components",
  "motion react",
  "tailwind css components",
  "free ui components",
  "copy paste components",
  "ui component library",
  "microinteractions",
];

const COMPONENT_INTERACTION_SNIPPETS: Record<string, string> = {
  "/components/referral-modal":
    "Share a fresh invite from a card with a live background and a one-click copy link.",
  "/components/referral-reward-modal":
    "Invite friends by email and watch each one fly into a notch until the reward unlocks.",
  "/components/audio-chat-room":
    "Click to open, join with live voice badges, and toggle mic controls.",
  "/components/toast":
    "Stack in a corner, fan out on hover, and morph in place.",
  "/components/workflow-canvas":
    "Pan, zoom and drag steps around, then press Test run to watch it flow down a branch.",
  "/components/visibility-toggle":
    "Tap, drag or scroll to roll who can see it, and watch each icon play as it lands.",
  "/components/member-selector":
    "Tap avatars to select, or search and filter members with keyboard navigation.",
  "/backgrounds/ascii-jellyfish":
    "Swims away from pointers and ripples on click.",
  "/backgrounds/ascii-butterflies":
    "Flits away on pointer proximity and scatters on click.",
  "/primitives/metal-button":
    "Hover the metal ring to dent it and watch the halo drift around the edge.",
  "/components/voice-glow":
    "Talk and colored light climbs up from the bottom edge, then sweeps as a beam while processing.",
  "/components/poster-sphere":
    "Drag a bulging wall of movie posters and click one to open it full screen.",
  "/components/gallery-corridor":
    "Scroll down a bending wireframe corridor and click a piece to peel it off the wall.",
  "/components/dimension-hero":
    "Scroll to turn the headline into 3D letters and swing around them.",
  "/primitives/comic-glitch-text":
    "Watch each word flicker in through comic panels and torn color slices.",
  "/components/ai-image-reveal":
    "Watch glowing dots swirl, gather into the generated image and melt away as it comes into focus.",
  "/components/swarm-reveal":
    "Cursors fly in, draw selection boxes, and build each element.",
  "/primitives/theme-toggle":
    "Click the button to switch themes with an expanding circular reveal.",
  "/components/pull-to-refresh":
    "Pull down to watch a masked pixel hero climb in and hold up the page.",
  "/components/tracked-butterfly-ascii":
    "Move to pull the tracking target across a pixel butterfly, and click to send a ring over its wings.",
  "/components/spider-cursor":
    "Scroll to swing the page on a web line, click to throw webs, and drag items by a thread.",
  "/primitives/otp-input":
    "Type a code into animated slots and watch it verify in place.",
  "/components/dot-globe":
    "Switch a dot sphere between ten agent states and tune each animation live.",
  "/components/agent-thinking":
    "Watch an agent think out loud under a spinning dot globe while its timer rolls up each second.",
  "/components/agent-timeline":
    "Watch AI agents work side by side in live lanes, and approve a waiting task right on its block.",
  "/components/cited-answer":
    "Watch an answer stream in with source chips, and hover one to read the quote that backs it.",
  "/components/streaming-text":
    "Watch a reply stream in word by word, the newest words tinted before they settle.",
  "/components/ai-prompt-box":
    "Pick a model from a pill that unfolds into a list, then type or talk to a wave of soft pixels.",
  "/components/voice-bar":
    "Type or talk and watch each spoken word form out of a wave of soft pixels.",
  "/primitives/passkey-button":
    "Press to capture the fingerprint ridge by ridge and watch it fold into a check.",
};

export function componentMetaDescription(item: ComponentItem): string {
  const snippet = COMPONENT_INTERACTION_SNIPPETS[item.href];
  if (snippet && item.description) {
    return `${item.description} ${snippet}`;
  }
  if (!item.interaction || !item.description) {
    return item.description ?? "";
  }
  const firstSentence = item.interaction.split(". ")[0]?.trim();
  if (firstSentence) {
    const candidate = `${item.description} ${firstSentence}.`;
    if (candidate.length <= 160) return candidate;
  }
  return item.description;
}

// a page without its own openGraph inherits the homepage's title and url, so every page sets its own
export function sectionMetadata({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  const full = `${title} | ${SITE_NAME}`;
  return {
    title,
    description,
    keywords: SITE_KEYWORDS,
    alternates: { canonical: path },
    openGraph: { title: full, description, url: path, siteName: SITE_NAME, locale: "en_US", type: "website" },
    twitter: { card: "summary_large_image", title: full, description },
  };
}

export function componentPageMetadata(href: string): Metadata {
  const item = activeComponent(href);
  if (!item) return {};

  const name = item.name.toLowerCase();
  const description = componentMetaDescription(item);
  const title = `${item.name}: Animated React Component`;

  return {
    title,
    description,
    keywords: [
      name,
      `${name} react`,
      `${name} component`,
      `animated ${name}`,
      `${name} shadcn`,
      `${name} interaction`,
      ...SITE_KEYWORDS,
    ],
    alternates: {
      canonical: item.href,
    },
    openGraph: {
      title: `${title} | ${SITE_NAME}`,
      description,
      url: item.href,
      siteName: SITE_NAME,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_NAME}`,
      description,
    },
  };
}

export function componentJsonLd(href: string) {
  const item = activeComponent(href);
  if (!item) return null;

  const section = sectionFor(item.href)?.label ?? "Components";
  const url = `${SITE_URL}${item.href}`;
  const description = componentMetaDescription(item);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          {
            "@type": "ListItem",
            position: 2,
            name: section,
            item: `${SITE_URL}/${section.toLowerCase()}`,
          },
          { "@type": "ListItem", position: 3, name: item.name, item: url },
        ],
      },
      {
        "@type": "SoftwareSourceCode",
        name: item.name,
        description,
        url,
        codeRepository: item.source ?? SITE_REPO,
        programmingLanguage: "TypeScript",
        runtimePlatform: "React",
        isPartOf: { "@id": `${SITE_URL}/#website` },
        license: `${SITE_REPO}/blob/main/LICENSE`,
        author: { "@id": `${SITE_URL}/#organization` },
      },
    ],
  };
}

export function siteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: SITE_NAME,
        alternateName: SITE_ALT_NAMES,
        url: SITE_URL,
        logo: `${SITE_URL}/logos/Pixelui.svg`,
        sameAs: [SITE_REPO],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: SITE_NAME,
        alternateName: SITE_ALT_NAMES,
        url: SITE_URL,
        description: SITE_DESCRIPTION,
        publisher: { "@id": `${SITE_URL}/#organization` },
        inLanguage: "en",
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${SITE_URL}/#software`,
        name: SITE_NAME,
        alternateName: SITE_ALT_NAMES,
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Web",
        url: SITE_URL,
        description: SITE_DESCRIPTION,
        softwareHelp: `${SITE_URL}/components`,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
    ],
  };
}

export function componentsJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${SITE_NAME} Components`,
    url: `${SITE_URL}/components`,
    isPartOf: { "@id": `${SITE_URL}/#website` },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: galleryComponents.length,
      itemListElement: galleryComponents.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        description: componentMetaDescription(item),
        url: `${SITE_URL}${item.href}`,
      })),
    },
  };
}
