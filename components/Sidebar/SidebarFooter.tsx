import Link from "next/link";
import { ArrowUpRight, AudioLines, LayoutTemplate, PencilRuler, type LucideIcon } from "lucide-react";
import Tooltip from "../Tooltip";
import { NavbarActions } from "../NavbarActions";
import { linkedSections } from "./SidebarNav";

const ICONS: Record<string, LucideIcon> = {
  sounds: AudioLines,
  templates: LayoutTemplate,
  studio: PencilRuler,
};

export default function SidebarFooter({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="mt-6 flex shrink-0 flex-wrap items-center justify-between gap-2">
      <NavbarActions />
      <nav aria-label="More sections" className="flex items-center">
        {linkedSections.map((section) => {
          const Icon = ICONS[section.id] ?? ArrowUpRight;
          return (
            // aligned to the end so the sidebar's clip path does not cut the label off
            <Tooltip key={section.id} label={section.label} align="end">
              <Link
                href={section.href}
                prefetch={false}
                onClick={onNavigate}
                aria-label={section.label}
                className="flex size-7 items-center justify-center rounded-[10px] text-foreground/45 outline-none transition-colors duration-150 hover:bg-foreground/[0.05] hover:text-foreground focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-brand/60"
              >
                <Icon aria-hidden className="size-4" />
              </Link>
            </Tooltip>
          );
        })}
      </nav>
    </div>
  );
}
