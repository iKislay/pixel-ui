import type { ComponentItem } from "@/lib/components";
import { SITE_REPO } from "@/lib/site";

// pictures that tell a moment, placed like a primitive
export const illustrations: ComponentItem[] = [
  {
    href: "/illustrations/mail-sent",
    registry: "mail-sent",
    source: `${SITE_REPO}/blob/main/components/ui/mail-sent.tsx`,
    name: "Mail Sent",
    category: "success",
    released: "2026-12-09",
    description: "An envelope with a green tick, for the screen after an email goes out.",
    interaction:
      "The envelope rises into place, its flap draws itself shut, then a green tick pops onto its corner. Screen readers hear that an email was sent. Honors prefers-reduced-motion: it is simply there.",
    props: [{ name: "className", type: "string", description: "Merged onto the root. Size it with size-*, for example size-24." }],
    usage: `import { MailSent } from "@/components/ui/pixel/mail-sent"

export function Demo() {
  return <MailSent />
}`,
  },
  {
    href: "/illustrations/empty-mailbox",
    registry: "empty-mailbox",
    source: `${SITE_REPO}/blob/main/components/ui/empty-mailbox.tsx`,
    name: "Empty Mailbox",
    category: "empty",
    released: "2026-12-10",
    description: "A mailbox with its door open and nothing inside, for an empty inbox.",
    interaction:
      "The mailbox rises into place, then its door swings open to show it is empty. Screen readers hear that there is no mail. Honors prefers-reduced-motion: it is simply there, door open.",
    props: [{ name: "className", type: "string", description: "Merged onto the root. Size it with size-*, for example size-24." }],
    usage: `import { EmptyMailbox } from "@/components/ui/pixel/empty-mailbox"

export function Demo() {
  return <EmptyMailbox />
}`,
  },
  {
    href: "/illustrations/empty-calendar",
    registry: "empty-calendar",
    source: `${SITE_REPO}/blob/main/components/ui/empty-calendar.tsx`,
    name: "Empty Calendar",
    category: "empty",
    released: "2026-12-10",
    description: "A dazed calendar with nothing on it, for when there are no meetings yet.",
    interaction:
      "The calendar rises into place, then its dazed face pops in. Screen readers hear that there are no meetings. Honors prefers-reduced-motion: it is simply there.",
    props: [{ name: "className", type: "string", description: "Merged onto the root. Size it with size-*, for example size-24." }],
    usage: `import { EmptyCalendar } from "@/components/ui/pixel/empty-calendar"

export function Demo() {
  return <EmptyCalendar />
}`,
  },
  {
    href: "/illustrations/packer",
    registry: "packer",
    source: `${SITE_REPO}/blob/main/components/ui/packer.tsx`,
    name: "Packer",
    category: "files",
    released: "2026-12-22",
    description: "A machine that packs a heavy file into a light box, for a file being compressed.",
    interaction:
      "A photo file rides the belt into the machine. Its pixels fall into the window, merge by colour and get boxed up. The box drops out, gets stamped, a receipt prints, and the size counter falls from 8.6 MB to 1.2 MB. It loops. Screen readers hear a machine packing a file. Honors prefers-reduced-motion: it holds still on the packed box.",
    props: [{ name: "className", type: "string", description: "Merged onto the root. Size it with w-*, for example w-72; the height follows at 3:2." }],
    usage: `import { Packer } from "@/components/ui/pixel/packer"

export function Demo() {
  return <Packer />
}`,
  },
  {
    href: "/illustrations/carrier",
    registry: "carrier",
    source: `${SITE_REPO}/blob/main/components/ui/carrier.tsx`,
    name: "Carrier",
    category: "hero",
    released: "2026-12-22",
    description: "An aircraft carrier at sea drawn as a living technical figure, for a hero or an about page.",
    interaction:
      "The figure drafts itself in from stern to bow on a blueprint grid, then the ship rides a slow swell under drifting cloud shadows while a helicopter circles. Every 11 seconds a jet launches off the bow catapult, and between launches another lands on the angled deck and catches a wire. Numbered callouts follow their parts as you drag or use the arrow keys to turn the view; let go and it drifts on. Screen readers hear a carrier at sea. Honors prefers-reduced-motion: a still scene you can still turn.",
    props: [
      { name: "theme", type: '"blueprint" | "paper" | "night"', default: '"blueprint"', description: "The palette." },
      { name: "labels", type: "boolean", default: "true", description: "Shows the numbered callouts that name the island, catapult, angled deck, wires and helicopter." },
      { name: "className", type: "string", description: "Merged onto the root. It fills its width at 16:9; size it with w-* or aspect-*." },
    ],
    usage: `import { Carrier } from "@/components/ui/pixel/carrier"

export function Demo() {
  return <Carrier theme="blueprint" />
}`,
  },
  {
    href: "/illustrations/launch-site",
    registry: "launch-site",
    source: `${SITE_REPO}/blob/main/components/ui/launch-site.tsx`,
    name: "Launch Site",
    category: "3d",
    released: "2026-12-22",
    description: "A tiny launch site in 3D, for a page that has left orbit.",
    interaction:
      "The world turns slowly on its own and takes on the colour of whatever it sits on, so it has no card around it. Drag to turn it; double-click to set it straight. Honors prefers-reduced-motion: the scene and the orbit hold still.",
    props: [
      { name: "theme", type: '"colour" | "dark" | "paper" | "light" | "blueprint" | "sepia"', default: '"colour"', description: "The palette. colour paints the scene in full colour; the rest draw it in one ink." },
      { name: "orbit", type: "boolean", default: "true", description: "Turns the world slowly on its own. It rests while someone drags and picks up from where they left it." },
      { name: "drag", type: "boolean", default: "true", description: "Lets people drag to turn the world." },
      { name: "speed", type: "number", default: "1", options: ["0", "0.5", "1", "1.5", "2"], description: "How fast the scene's own life moves, from 0 (still) to 4." },
      { name: "turn", type: "number", default: "0", options: ["-90", "-60", "-30", "0", "30", "60", "90"], description: "The starting angle in degrees." },
      { name: "tilt", type: "number", default: "0", options: ["-20", "-10", "0", "10", "20", "30"], description: "Degrees the view is tipped up or down." },
      { name: "zoom", type: "number", default: "1", options: ["0.5", "0.75", "1", "1.25", "1.5"], description: "How close the view sits. Above 1 moves in." },
      { name: "className", type: "string", description: "Merged onto the root, which is 4:3 and full width by default." },
    ],
    usage: `import { LaunchSite } from "@/components/ui/pixel/launch-site"

export function Demo() {
  return <LaunchSite />
}`,
  },
  {
    href: "/illustrations/lighthouse",
    registry: "lighthouse",
    source: `${SITE_REPO}/blob/main/components/ui/lighthouse.tsx`,
    name: "Lighthouse",
    category: "3d",
    released: "2026-12-22",
    description: "A tiny lighthouse at sea in 3D, for a page that got lost.",
    interaction:
      "The world turns slowly on its own and takes on the colour of whatever it sits on, so it has no card around it. Drag to turn it; double-click to set it straight. Honors prefers-reduced-motion: the scene and the orbit hold still.",
    props: [
      { name: "theme", type: '"colour" | "dark" | "paper" | "light" | "blueprint" | "sepia"', default: '"colour"', description: "The palette. colour paints the scene in full colour; the rest draw it in one ink." },
      { name: "orbit", type: "boolean", default: "true", description: "Turns the world slowly on its own. It rests while someone drags and picks up from where they left it." },
      { name: "drag", type: "boolean", default: "true", description: "Lets people drag to turn the world." },
      { name: "speed", type: "number", default: "1", options: ["0", "0.5", "1", "1.5", "2"], description: "How fast the scene's own life moves, from 0 (still) to 4." },
      { name: "turn", type: "number", default: "0", options: ["-90", "-60", "-30", "0", "30", "60", "90"], description: "The starting angle in degrees." },
      { name: "tilt", type: "number", default: "0", options: ["-20", "-10", "0", "10", "20", "30"], description: "Degrees the view is tipped up or down." },
      { name: "zoom", type: "number", default: "1", options: ["0.5", "0.75", "1", "1.25", "1.5"], description: "How close the view sits. Above 1 moves in." },
      { name: "className", type: "string", description: "Merged onto the root, which is 4:3 and full width by default." },
    ],
    usage: `import { Lighthouse } from "@/components/ui/pixel/lighthouse"

export function Demo() {
  return <Lighthouse />
}`,
  },
  {
    href: "/illustrations/mountain-railway",
    registry: "mountain-railway",
    source: `${SITE_REPO}/blob/main/components/ui/mountain-railway.tsx`,
    name: "Mountain Railway",
    category: "3d",
    released: "2026-12-22",
    description: "A tiny mountain railway in 3D, for a page that missed the train.",
    interaction:
      "The world turns slowly on its own and takes on the colour of whatever it sits on, so it has no card around it. Drag to turn it; double-click to set it straight. Honors prefers-reduced-motion: the scene and the orbit hold still.",
    props: [
      { name: "theme", type: '"colour" | "dark" | "paper" | "light" | "blueprint" | "sepia"', default: '"colour"', description: "The palette. colour paints the scene in full colour; the rest draw it in one ink." },
      { name: "orbit", type: "boolean", default: "true", description: "Turns the world slowly on its own. It rests while someone drags and picks up from where they left it." },
      { name: "drag", type: "boolean", default: "true", description: "Lets people drag to turn the world." },
      { name: "speed", type: "number", default: "1", options: ["0", "0.5", "1", "1.5", "2"], description: "How fast the scene's own life moves, from 0 (still) to 4." },
      { name: "turn", type: "number", default: "0", options: ["-90", "-60", "-30", "0", "30", "60", "90"], description: "The starting angle in degrees." },
      { name: "tilt", type: "number", default: "0", options: ["-20", "-10", "0", "10", "20", "30"], description: "Degrees the view is tipped up or down." },
      { name: "zoom", type: "number", default: "1", options: ["0.5", "0.75", "1", "1.25", "1.5"], description: "How close the view sits. Above 1 moves in." },
      { name: "className", type: "string", description: "Merged onto the root, which is 4:3 and full width by default." },
    ],
    usage: `import { MountainRailway } from "@/components/ui/pixel/mountain-railway"

export function Demo() {
  return <MountainRailway />
}`,
  },
  {
    href: "/illustrations/funfair",
    registry: "funfair",
    source: `${SITE_REPO}/blob/main/components/ui/funfair.tsx`,
    name: "Funfair",
    category: "3d",
    released: "2026-12-22",
    description: "A tiny funfair in 3D, for a page that went for a ride.",
    interaction:
      "The world turns slowly on its own and takes on the colour of whatever it sits on, so it has no card around it. Drag to turn it; double-click to set it straight. Honors prefers-reduced-motion: the scene and the orbit hold still.",
    props: [
      { name: "theme", type: '"colour" | "dark" | "paper" | "light" | "blueprint" | "sepia"', default: '"colour"', description: "The palette. colour paints the scene in full colour; the rest draw it in one ink." },
      { name: "orbit", type: "boolean", default: "true", description: "Turns the world slowly on its own. It rests while someone drags and picks up from where they left it." },
      { name: "drag", type: "boolean", default: "true", description: "Lets people drag to turn the world." },
      { name: "speed", type: "number", default: "1", options: ["0", "0.5", "1", "1.5", "2"], description: "How fast the scene's own life moves, from 0 (still) to 4." },
      { name: "turn", type: "number", default: "0", options: ["-90", "-60", "-30", "0", "30", "60", "90"], description: "The starting angle in degrees." },
      { name: "tilt", type: "number", default: "0", options: ["-20", "-10", "0", "10", "20", "30"], description: "Degrees the view is tipped up or down." },
      { name: "zoom", type: "number", default: "1", options: ["0.5", "0.75", "1", "1.25", "1.5"], description: "How close the view sits. Above 1 moves in." },
      { name: "className", type: "string", description: "Merged onto the root, which is 4:3 and full width by default." },
    ],
    usage: `import { Funfair } from "@/components/ui/pixel/funfair"

export function Demo() {
  return <Funfair />
}`,
  },
  {
    href: "/illustrations/drawbridge",
    registry: "drawbridge",
    source: `${SITE_REPO}/blob/main/components/ui/drawbridge.tsx`,
    name: "Drawbridge",
    category: "3d",
    released: "2026-12-22",
    description: "A tiny drawbridge in 3D with the bridge up, for a page out of reach.",
    interaction:
      "The world turns slowly on its own and takes on the colour of whatever it sits on, so it has no card around it. Drag to turn it; double-click to set it straight. Honors prefers-reduced-motion: the scene and the orbit hold still.",
    props: [
      { name: "theme", type: '"colour" | "dark" | "paper" | "light" | "blueprint" | "sepia"', default: '"colour"', description: "The palette. colour paints the scene in full colour; the rest draw it in one ink." },
      { name: "orbit", type: "boolean", default: "true", description: "Turns the world slowly on its own. It rests while someone drags and picks up from where they left it." },
      { name: "drag", type: "boolean", default: "true", description: "Lets people drag to turn the world." },
      { name: "speed", type: "number", default: "1", options: ["0", "0.5", "1", "1.5", "2"], description: "How fast the scene's own life moves, from 0 (still) to 4." },
      { name: "turn", type: "number", default: "0", options: ["-90", "-60", "-30", "0", "30", "60", "90"], description: "The starting angle in degrees." },
      { name: "tilt", type: "number", default: "0", options: ["-20", "-10", "0", "10", "20", "30"], description: "Degrees the view is tipped up or down." },
      { name: "zoom", type: "number", default: "1", options: ["0.5", "0.75", "1", "1.25", "1.5"], description: "How close the view sits. Above 1 moves in." },
      { name: "className", type: "string", description: "Merged onto the root, which is 4:3 and full width by default." },
    ],
    usage: `import { Drawbridge } from "@/components/ui/pixel/drawbridge"

export function Demo() {
  return <Drawbridge />
}`,
  },
];
