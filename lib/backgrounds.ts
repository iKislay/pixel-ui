import type { ComponentItem } from "@/lib/components";
import { SITE_REPO } from "@/lib/site";

// full scenes that sit behind a page or a block
export const backgrounds: ComponentItem[] = [
  {
    name: "Ascii Jellyfish",
    href: "/backgrounds/ascii-jellyfish",
    released: "2026-11-05",
    category: "display",
    registry: "ascii-jellyfish",
    description:
      "Translucent jellyfish drawn as ASCII glyphs, pulsing through the water with trailing tentacles.",
    source: `${SITE_REPO}/blob/main/components/ui/ascii-jellyfish.tsx`,
    interaction:
      "Jellyfish squeeze their glowing bells, glide, and drift while their tentacles sway behind. Light shimmers across each bell and every pulse pushes the plankton aside. They wander anywhere inside their container but never leave it. Move the pointer near one and it swims away. Click to send a ripple and startle the ones close by. Honors prefers-reduced-motion.",
    props: [
      {
        name: "variant",
        type: '"color" | "mono"',
        default: '"color"',
        options: ["color", "mono"],
        description:
          "Color tints them in pale and deep blues. Mono uses greys only. Both follow your light or dark theme.",
      },
      {
        name: "count",
        type: 'number',
        default: '4',
        description:
          "How many jellyfish swim at once.",
      },
    ],
    usage: `import { AsciiJellyfish } from "@/components/ui/ascii-jellyfish"

export function Demo() {
  return <AsciiJellyfish variant="color" className="h-96 w-full rounded-2xl" />
}`,
    credits: ["Inspired by stackedlol/ascii-sharks"],
  },
  {
    name: "Ascii Butterflies",
    href: "/backgrounds/ascii-butterflies",
    released: "2026-11-05",
    category: "display",
    registry: "ascii-butterflies",
    description:
      "A few butterflies drawn as ASCII glyphs, flapping on wandering paths and landing now and then.",
    source: `${SITE_REPO}/blob/main/components/ui/ascii-butterflies.tsx`,
    interaction:
      "Butterflies drift slowly from one side of their container to the other, beating their wings up and down and turning to face where they go. They never leave the container. Now and then one lands and slowly opens and closes its wings. Move the pointer near one and it flits away. Click to scatter the ones close by. Honors prefers-reduced-motion.",
    props: [
      {
        name: "variant",
        type: '"color" | "mono"',
        default: '"color"',
        options: ["color", "mono"],
        description:
          "Color mixes blue, teal, pink, yellow and orange wings. Mono uses greys only. Both follow your light or dark theme.",
      },
      {
        name: "count",
        type: 'number',
        default: '3',
        description:
          "How many butterflies fly at once. Keep it small so the scene stays calm.",
      },
    ],
    usage: `import { AsciiButterflies } from "@/components/ui/ascii-butterflies"

export function Demo() {
  return <AsciiButterflies variant="color" className="h-96 w-full rounded-2xl" />
}`,
    credits: ["Inspired by stackedlol/ascii-sharks"],
  },
  {
    name: "Dawn Sky",
    href: "/backgrounds/dawn-sky",
    released: "2026-12-09",
    category: "display",
    registry: "dawn-sky",
    description: "A soft painted sky with drifting clouds over rolling hills.",
    source: `${SITE_REPO}/blob/main/components/ui/dawn-sky.tsx`,
    interaction:
      "The clouds drift slowly from side to side behind whatever sits on top. It is drawn with gradients, so there is no picture to load. Honors prefers-reduced-motion: the clouds hold still.",
    props: [
      {
        name: "variant",
        type: '"dawn" | "day" | "dusk"',
        default: '"dawn"',
        options: ["dawn", "day", "dusk"],
        description: "The time of day.",
      },
    ],
    usage: `import { DawnSky } from "@/components/ui/dawn-sky"

export function Demo() {
  return <DawnSky variant="dawn" className="h-96 w-full rounded-2xl" />
}`,
  },
  {
    name: "Ledger Terrain",
    href: "/backgrounds/ledger-terrain",
    released: "2026-12-10",
    category: "display",
    registry: "ledger-terrain",
    description: "A dark rolling terrain drawn in currency glyphs, with bright contour lines tracing the hills.",
    source: `${SITE_REPO}/blob/main/components/ui/ledger-terrain.tsx`,
    interaction:
      "Hills and valleys of glyphs drift slowly across the frame, and contour bands slide over them like a moving map. Anything you put inside sits on top. Follows your light or dark theme. Honors prefers-reduced-motion: the terrain holds still.",
    props: [
      { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', options: ["auto", "light", "dark"], description: "Auto follows your light or dark theme." },
      { name: "glyphs", type: "string", default: '"·/$£"', description: "Four characters, from the low ground to the highest ridge." },
      { name: "color", type: "string", default: '"#959089" dark, "#3d3a36" light', description: "Hex colour of the ridges. Lower ground fades from it toward the background." },
      { name: "background", type: "string", default: '"#0c0c0b" dark, "#f4f2ee" light', description: "Hex fill behind the glyphs." },
      { name: "speed", type: "number", default: "0.9", description: "How fast the terrain moves. 0 holds it still." },
      { name: "scale", type: "number", default: "0.13", description: "How much terrain fits in the frame. Smaller is broader hills." },
      { name: "contourSpacing", type: "number", default: "0.08", description: "The gap between contour bands. Smaller draws more of them." },
      { name: "cellWidth", type: "number", default: "12", description: "Width of one glyph cell in px." },
      { name: "cellHeight", type: "number", default: "14", description: "Height of one glyph cell in px." },
      { name: "fontSize", type: "number", default: "12", description: "Glyph size in px." },
      { name: "fontFamily", type: "string", default: '"ui-monospace, monospace"', description: "Font used for the glyphs." },
      { name: "opacity", type: "number", default: "1", description: "Opacity of the glyph layer, from 0 to 1." },
      { name: "paused", type: "boolean", default: "false", description: "Freezes the terrain on its current frame." },
    ],
    usage: `import { LedgerTerrain } from "@/components/ui/ledger-terrain"

export function Demo() {
  return <LedgerTerrain className="h-96 w-full rounded-2xl" />
}`,
  },
];
