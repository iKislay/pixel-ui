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
];
