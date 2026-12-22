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
      "The ship rides a slow swell with a wake behind it while a helicopter circles overhead. Every 11 seconds a jet taxis onto the bow catapult and launches. Drag or use the arrow keys to turn the view; let go and it drifts on. Screen readers hear a carrier at sea. Honors prefers-reduced-motion: a still scene you can still turn.",
    props: [
      { name: "theme", type: '"blueprint" | "paper" | "night"', description: 'The palette. Defaults to "blueprint".' },
      { name: "className", type: "string", description: "Merged onto the root. It fills its width at 16:9; size it with w-* or aspect-*." },
    ],
    usage: `import { Carrier } from "@/components/ui/pixel/carrier"

export function Demo() {
  return <Carrier theme="blueprint" />
}`,
  },
];