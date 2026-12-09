import type { ComponentItem } from "@/lib/components";
import { SITE_REPO } from "@/lib/site";

// pictures that tell a moment, placed like a primitive
export const illustrations: ComponentItem[] = [
  {
    href: "/illustrations/mail-sent",
    registry: "mail-sent",
    source: `${SITE_REPO}/blob/main/components/ui/mail-sent.tsx`,
    name: "Mail Sent",
    category: "display",
    released: "2026-12-09",
    description: "An envelope with a green tick, for the screen after an email goes out.",
    interaction:
      "The envelope rises into place, its flap draws itself shut, then a green tick pops onto its corner. Screen readers hear that an email was sent. Honors prefers-reduced-motion: it is simply there.",
    props: [{ name: "className", type: "string", description: "Merged onto the root. Size it with size-*, for example size-24." }],
    usage: `import { MailSent } from "@/components/ui/mail-sent"

export function Demo() {
  return <MailSent />
}`,
  },
];
