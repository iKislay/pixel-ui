export type SectionGroup = "build" | "feel" | "studio";

export type Section = {
  id: string;
  label: string;
  href: string;
  group: SectionGroup;
  live: boolean;
  description?: string;
  preview?: string;
};

// a section stays out of the nav and sitemap until it has something to show
export const SECTIONS: Section[] = [
  {
    id: "components",
    label: "Components",
    href: "/components",
    group: "build",
    live: true,
    description: "Animated React components built with Tailwind CSS and Motion. Install any with the shadcn CLI.",
    preview: "dimension-hero",
  },
  {
    id: "primitives",
    label: "Primitives",
    href: "/components#primitives",
    group: "build",
    live: true,
    description: "Small, accessible building blocks: buttons, inputs, selects, dialogs and menus.",
    preview: "primitives",
  },
  {
    id: "illustrations",
    label: "Illustrations",
    href: "/illustrations",
    group: "build",
    live: true,
    description: "Small animated pictures for the moments between screens, like an email that just went out.",
    preview: "mail-sent",
  },
  {
    id: "backgrounds",
    label: "Backgrounds",
    href: "/backgrounds",
    group: "build",
    live: true,
    description: "Living scenes drawn in ASCII that sit behind a page or a block and react to the pointer.",
    preview: "ascii-jellyfish",
  },
  { id: "screens", label: "Screens", href: "/screens", group: "build", live: false },
  {
    id: "charts",
    label: "Charts",
    href: "/charts",
    group: "build",
    live: true,
    description: "Hand-drawn SVG charts: line, area, bar, donut, heatmap and sparkline.",
    preview: "charts",
  },
  { id: "styles", label: "Styles", href: "/styles", group: "feel", live: false },
  {
    id: "sounds",
    label: "Sounds",
    href: "/sounds",
    group: "feel",
    live: true,
    description: "UI sounds made in code, not audio files. Tap to hear one, retune it, copy its code.",
    preview: "sounds",
  },
  { id: "haptics", label: "Haptics", href: "/haptics", group: "feel", live: false },
  { id: "effects", label: "Effects", href: "/effects", group: "feel", live: false },
  {
    id: "templates",
    label: "Templates",
    href: "/templates",
    group: "studio",
    live: true,
    description: "Whole flows built from primitives, wired page to page. Open one in the studio and make it yours.",
    preview: "templates",
  },
  {
    id: "studio",
    label: "Studio",
    href: "/studio",
    group: "studio",
    live: true,
    description: "Lay out pages from blocks and primitives, wire them together and play the result.",
    preview: "studio",
  },
];

export const sectionFor = (href: string) =>
  SECTIONS.find((section) => href.startsWith(`${section.href}/`));

export const liveSections = SECTIONS.filter((section) => section.live);

export const PRODUCTS = liveSections.map(({ id, label, href, description, preview }) => ({
  id,
  name: label,
  href,
  description,
  registry: preview,
}));

export const EXTRA_LINKS = [
  { label: "MCP", href: "/mcp" },
  { label: "Pricing", href: "/pricing" },
];

export const NAV_LINKS = [
  ...liveSections.map(({ label, href }) => ({ label, href })),
  ...EXTRA_LINKS,
];
