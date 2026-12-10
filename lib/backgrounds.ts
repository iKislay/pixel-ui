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
  {
    name: "Dither Tide",
    href: "/backgrounds/dither-tide",
    released: "2026-12-10",
    category: "display",
    registry: "dither-tide",
    description: "Slow drifting bands of ordered dither in two colours, like a halftone print that breathes.",
    source: `${SITE_REPO}/blob/main/components/ui/dither-tide.tsx`,
    interaction:
      "Soft bands of dots roll across the frame like a slow tide. Move a mouse over it and the pattern bends around the pointer, then settles when you leave. Touch screens skip the bend. Follows your light or dark theme. Honors prefers-reduced-motion: the bands hold still.",
    props: [
      { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', options: ["auto", "light", "dark"], description: "Auto follows your light or dark theme." },
      { name: "color", type: "string", default: '"#1f2de6" light, "#4352ff" dark', description: "Hex colour of the dots." },
      { name: "paperColor", type: "string", default: '"#eef0f3" light, "#0b0d12" dark', description: "Hex colour behind the dots." },
      { name: "pixelSize", type: "number", default: "2.5", description: "Size of one dither dot in px." },
      { name: "density", type: "number", default: "0.74", description: "How much of the frame is dots, from 0 to 1." },
      { name: "speed", type: "number", default: "1", description: "How fast the bands drift. 0 holds them still." },
      { name: "scale", type: "number", default: "1", description: "Wave size. Higher packs more bands into the frame." },
      { name: "angle", type: "number", default: "0", description: "Turns the bands, in degrees." },
      { name: "matrix", type: "2 | 4 | 8", default: "8", options: ["8", "4", "2"], description: "Dither pattern size. 2 is coarse and blocky, 8 is fine." },
      { name: "interactive", type: "boolean", default: "true", description: "Bends the pattern around a mouse pointer." },
      { name: "warp", type: "number", default: "0.22", description: "How hard the pointer bends the pattern." },
      { name: "warpRadius", type: "number", default: "0.3", description: "How far the bend reaches, as a share of the frame height." },
      { name: "paused", type: "boolean", default: "false", description: "Freezes the bands on their current frame." },
    ],
    usage: `import { DitherTide } from "@/components/ui/dither-tide"

export function Demo() {
  return <DitherTide className="h-96 w-full rounded-2xl" />
}`,
  },
  {
    name: "Braille Hills",
    href: "/backgrounds/braille-hills",
    released: "2026-12-10",
    category: "display",
    registry: "braille-hills",
    description: "A slowly drifting landscape drawn in braille characters, each one a tiny grid of eight dots.",
    source: `${SITE_REPO}/blob/main/components/ui/braille-hills.tsx`,
    interaction:
      "Hills rise and sink as they drift past, with more dots lit on the ridges and fewer in the valleys. Anything you put inside sits on top. Follows your light or dark theme. Honors prefers-reduced-motion: the hills hold still.",
    props: [
      { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', options: ["auto", "light", "dark"], description: "Auto follows your light or dark theme." },
      { name: "color", type: "string", default: '"#c3cad4" dark, "#2f3642" light', description: "Colour of the dots." },
      { name: "background", type: "string", default: '"#0a0b0d" dark, "#f3f4f6" light', description: "Fill behind the dots." },
      { name: "cellSize", type: "number", default: "10", description: "Width of one braille character in px. Its height is 1.6 times this." },
      { name: "scale", type: "number", default: "0.06", description: "How much land fits in the frame. Smaller is broader hills." },
      { name: "contrast", type: "number", default: "1", description: "How sharply ridges stand out from valleys, from 0 to 1." },
      { name: "floor", type: "boolean", default: "true", description: "Keeps one faint dot in empty cells so valleys read as ground." },
      { name: "speed", type: "number", default: "1", description: "How fast the hills drift. 0 holds them still." },
      { name: "opacity", type: "number", default: "1", description: "Opacity of the dots, from 0 to 1." },
      { name: "paused", type: "boolean", default: "false", description: "Freezes the hills on their current frame." },
    ],
    usage: `import { BrailleHills } from "@/components/ui/braille-hills"

export function Demo() {
  return <BrailleHills className="h-96 w-full rounded-2xl" />
}`,
  },
  {
    name: "Film Grain",
    href: "/backgrounds/film-grain",
    released: "2026-12-10",
    category: "display",
    registry: "film-grain",
    description: "Flickering film grain that lays over a page or a single block.",
    source: `${SITE_REPO}/blob/main/components/ui/film-grain.tsx`,
    interaction:
      "Fine grain flickers over everything beneath it, jumping 12 times a second like real film, and gathers a little thicker toward the edges. Clicks pass straight through. Follows your light or dark theme. Honors prefers-reduced-motion: the grain holds still.",
    props: [
      { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', options: ["auto", "light", "dark"], description: "Auto follows your light or dark theme. It picks the blend when blendMode is auto." },
      { name: "opacity", type: "number", default: "0.2", description: "Strength of the grain, from 0 to 1." },
      { name: "blendMode", type: '"auto" | CSSProperties["mixBlendMode"]', default: '"auto"', description: "How the grain mixes with what is under it. Auto uses multiply on light and screen on dark." },
      { name: "grainSize", type: "number", default: "1", description: "Size of one grain in px. Larger reads coarser." },
      { name: "fps", type: "number", default: "12", description: "How many times a second the grain jumps." },
      { name: "vignette", type: "number", default: "0.35", description: "How much the grain fades out of the middle, from 0 to 1. 0 is even all over." },
      { name: "tint", type: '"mono" | "warm" | "cool" | "color"', default: '"mono"', options: ["mono", "warm", "cool", "color"], description: "Colour of the grain. Color mixes every hue." },
      { name: "fixed", type: "boolean", default: "false", description: "Pins the grain over the whole viewport. Off, it fills the nearest positioned parent." },
      { name: "paused", type: "boolean", default: "false", description: "Freezes the grain on its current frame." },
    ],
    usage: `import { FilmGrain } from "@/components/ui/film-grain"

export function Demo() {
  return (
    <div className="relative h-96 w-full rounded-2xl bg-neutral-100">
      <FilmGrain />
    </div>
  )
}`,
  },
];
