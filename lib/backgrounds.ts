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
        range: [1, 6, 1],
        type: 'number',
        default: '4',
        description:
          "How many jellyfish swim at once.",
      },
    ],
    usage: `import { AsciiJellyfish } from "@/components/ui/pixel/ascii-jellyfish"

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
        range: [1, 5, 1],
        type: 'number',
        default: '3',
        description:
          "How many butterflies fly at once. Keep it small so the scene stays calm.",
      },
    ],
    usage: `import { AsciiButterflies } from "@/components/ui/pixel/ascii-butterflies"

export function Demo() {
  return <AsciiButterflies variant="color" className="h-96 w-full rounded-2xl" />
}`,
    credits: ["Inspired by stackedlol/ascii-sharks"],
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
      { name: "glyphs", options: ["·/$£", "·/€¥", "·-+#", "·:*@"], type: "string", default: '"·/$£"', description: "Four characters, from the low ground to the highest ridge." },
      { name: "color", type: "string", default: '"#959089" dark, "#3d3a36" light', description: "Hex colour of the ridges. Lower ground fades from it toward the background." },
      { name: "background", type: "string", default: '"#0c0c0b" dark, "#f4f2ee" light', description: "Hex fill behind the glyphs." },
      { name: "speed", range: [0, 4, 0.05], type: "number", default: "0.9", description: "How fast the terrain moves. 0 holds it still." },
      { name: "scale", range: [0.03, 0.4, 0.01], type: "number", default: "0.13", description: "How much terrain fits in the frame. Smaller is broader hills." },
      { name: "contourSpacing", range: [0.02, 0.3, 0.01], type: "number", default: "0.08", description: "The gap between contour bands. Smaller draws more of them." },
      { name: "cellWidth", range: [6, 32, 1], type: "number", default: "12", description: "Width of one glyph cell in px." },
      { name: "cellHeight", range: [6, 32, 1], type: "number", default: "14", description: "Height of one glyph cell in px." },
      { name: "fontSize", range: [6, 32, 1], type: "number", default: "12", description: "Glyph size in px." },
      { name: "fontFamily", type: "string", default: '"ui-monospace, monospace"', description: "Font used for the glyphs." },
      { name: "opacity", range: [0, 1, 0.05], type: "number", default: "1", description: "Opacity of the glyph layer, from 0 to 1." },
      { name: "paused", type: "boolean", default: "false", description: "Freezes the terrain on its current frame." },
    ],
    controls: [{ name: "palette", type: '"ash" | "mint" | "amber" | "rose"', description: "Demo colours for light and dark, passed as the colour props." }],
    usage: `import { LedgerTerrain } from "@/components/ui/pixel/ledger-terrain"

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
      { name: "pixelSize", range: [1, 12, 0.5], type: "number", default: "2.5", description: "Size of one dither dot in px." },
      { name: "density", range: [0, 1, 0.01], type: "number", default: "0.74", description: "How much of the frame is dots, from 0 to 1." },
      { name: "speed", range: [0, 6, 0.1], type: "number", default: "1", description: "How fast the bands drift. 0 holds them still." },
      { name: "scale", range: [0.25, 4, 0.05], type: "number", default: "1", description: "Wave size. Higher packs more bands into the frame." },
      { name: "angle", range: [-90, 90, 1], type: "number", default: "0", description: "Turns the bands, in degrees." },
      { name: "matrix", type: "2 | 4 | 8", default: "8", options: ["8", "4", "2"], description: "Dither pattern size. 2 is coarse and blocky, 8 is fine." },
      { name: "interactive", type: "boolean", default: "true", description: "Bends the pattern around a mouse pointer." },
      { name: "warp", range: [0, 1, 0.01], type: "number", default: "0.22", description: "How hard the pointer bends the pattern." },
      { name: "warpRadius", range: [0.05, 1, 0.01], type: "number", default: "0.3", description: "How far the bend reaches, as a share of the frame height." },
      { name: "paused", type: "boolean", default: "false", description: "Freezes the bands on their current frame." },
    ],
    controls: [{ name: "palette", type: '"cobalt" | "ink" | "forest" | "ember"', description: "Demo colours for light and dark, passed as the colour props." }],
    usage: `import { DitherTide } from "@/components/ui/pixel/dither-tide"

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
      { name: "cellSize", range: [5, 24, 1], type: "number", default: "10", description: "Width of one braille character in px. Its height is 1.6 times this." },
      { name: "scale", range: [0.01, 0.2, 0.005], type: "number", default: "0.06", description: "How much land fits in the frame. Smaller is broader hills." },
      { name: "contrast", range: [0, 1, 0.05], type: "number", default: "1", description: "How sharply ridges stand out from valleys, from 0 to 1." },
      { name: "floor", type: "boolean", default: "true", description: "Keeps one faint dot in empty cells so valleys read as ground." },
      { name: "speed", range: [0, 4, 0.05], type: "number", default: "1", description: "How fast the hills drift. 0 holds them still." },
      { name: "opacity", range: [0, 1, 0.05], type: "number", default: "1", description: "Opacity of the dots, from 0 to 1." },
      { name: "paused", type: "boolean", default: "false", description: "Freezes the hills on their current frame." },
    ],
    controls: [{ name: "palette", type: '"silver" | "phosphor" | "amber" | "ice"', description: "Demo colours for light and dark, passed as the colour props." }],
    usage: `import { BrailleHills } from "@/components/ui/pixel/braille-hills"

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
      { name: "opacity", range: [0, 1, 0.01], type: "number", default: "0.2", description: "Strength of the grain, from 0 to 1." },
      { name: "blendMode", options: ["auto", "soft-light", "overlay", "multiply", "screen", "normal"], type: '"auto" | CSSProperties["mixBlendMode"]', default: '"auto"', description: "How the grain mixes with what is under it. Auto uses multiply on light and screen on dark." },
      { name: "grainSize", range: [1, 6, 1], type: "number", default: "1", description: "Size of one grain in px. Larger reads coarser." },
      { name: "fps", range: [1, 30, 1], type: "number", default: "12", description: "How many times a second the grain jumps." },
      { name: "vignette", range: [0, 1, 0.05], type: "number", default: "0.35", description: "How much the grain fades out of the middle, from 0 to 1. 0 is even all over." },
      { name: "tint", type: '"mono" | "warm" | "cool" | "color"', default: '"mono"', options: ["mono", "warm", "cool", "color"], description: "Colour of the grain. Color mixes every hue." },
      { name: "fixed", type: "boolean", default: "false", description: "Pins the grain over the whole viewport. Off, it fills the nearest positioned parent." },
      { name: "paused", type: "boolean", default: "false", description: "Freezes the grain on its current frame." },
    ],
    usage: `import { FilmGrain } from "@/components/ui/pixel/film-grain"

export function Demo() {
  return (
    <div className="relative h-96 w-full rounded-2xl bg-neutral-100">
      <FilmGrain />
    </div>
  )
}`,
  },
  {
    name: "Rising Glow",
    href: "/backgrounds/rising-glow",
    released: "2026-12-10",
    category: "display",
    registry: "rising-glow",
    description: "A soft coloured glow that rises behind a headline and fills the frame as you scroll.",
    source: `${SITE_REPO}/blob/main/components/ui/rising-glow.tsx`,
    interaction:
      "On first view the glow rises from the bottom edge and settles behind the headline. Scroll or drag over it and the glow keeps climbing until it floods the frame, while the plain lines blur away and the italic line stays sharp. At either end the page scrolls on as normal. Follows your light or dark theme. Honors prefers-reduced-motion: the glow jumps straight to its resting point.",
    props: [
      { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', options: ["auto", "light", "dark"], description: "Auto follows your light or dark theme." },
      { name: "shape", type: '"twin" | "dome" | "spire"', default: '"twin"', options: ["twin", "dome", "spire"], description: "Twin rises as two offset peaks, dome as one wide bell, spire as one narrow peak." },
      { name: "lines", type: "string[]", default: "[]", description: "Plain headline lines. They blur out as the glow fills the frame." },
      { name: "emphasis", type: "string", default: '""', description: "The italic line that stays sharp. Leave both empty for no headline." },
      { name: "color", type: "string", default: '"#6db1f0" light, "#2f7fd0" dark', description: "Hex colour of the main glow. The frame tints toward it as the glow rises." },
      { name: "glow", type: "string", default: '"#75e1ff" light, "#3fc3ea" dark', description: "Colour of the lighter glow behind it." },
      { name: "background", type: "string", default: '"#ffffff" light, "#05070c" dark', description: "Hex colour of the frame before the glow rises." },
      { name: "textColor", type: "string", default: '"#ffffff"', description: "Colour of the headline." },
      { name: "rest", range: [0, 0.45, 0.01], type: "number", default: "0.2", description: "Where the glow settles on first view, from 0 (hidden) to 0.45 (full)." },
      { name: "blur", range: [0, 160, 1], type: "number", default: "70", description: "Softness of the glow edge in px, at a 900px tall frame." },
      { name: "glowOpacity", range: [0, 1, 0.05], type: "number", default: "0.8", description: "Opacity of the glow, from 0 to 1." },
      { name: "textBlur", range: [0, 20, 0.5], type: "number", default: "5", description: "How far the plain lines blur in px, at a 900px tall frame." },
      { name: "smoothing", range: [0, 0.95, 0.01], type: "number", default: "0.7", description: "How lazily the glow follows your scroll, from 0 (instant) to 0.95." },
      { name: "introMs", range: [0, 5000, 100], type: "number", default: "1800", description: "Length of the first rise in ms. 0 skips it." },
      { name: "scrollHeights", type: "number", default: "11", description: "How many frame heights of scrolling run the whole effect." },
      { name: "interactive", type: "boolean", default: "true", description: "Lets wheel and drag move the glow. Off, it only plays the first rise." },
    ],
    controls: [{ name: "palette", type: '"sky" | "mint" | "peach" | "lilac"', description: "Demo colours for light and dark, passed as the colour props." }],
    usage: `import { RisingGlow } from "@/components/ui/pixel/rising-glow"

export function Demo() {
  return <RisingGlow lines={["We build the", "small details"]} emphasis="that matter" className="h-96 w-full rounded-2xl" />
}`,
  },
];
