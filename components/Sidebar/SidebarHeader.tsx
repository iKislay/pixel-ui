"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CaretUpDownIcon } from "@phosphor-icons/react";
import { BrandLogo } from "@/components/BrandLogo";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { liveSections } from "@/lib/sections";
import { cn } from "@/lib/utils";

export default function SidebarHeader({
  onNavigate,
  className,
}: {
  onNavigate?: () => void;
  className?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const current = liveSections.find(
    (section) => pathname === section.href || pathname.startsWith(`${section.href}/`),
  );

  return (
    <div className={cn("flex items-center min-w-0 gap-1.5", className)}>
      <Link
        href="/"
        onClick={onNavigate}
        className="group flex shrink-0 items-center rounded-lg transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand/60"
      >
        <BrandLogo textClassName="truncate" />
      </Link>
      {current && (
        <>
          <span aria-hidden className="text-foreground/20">/</span>
          <DropdownMenu
            trigger={
              <button
                type="button"
                aria-label={`Section: ${current.label}. Switch section`}
                className="flex min-w-0 cursor-pointer items-center gap-1 rounded-lg px-1 py-0.5 text-sm font-medium text-muted-foreground outline-none transition-colors duration-150 hover:text-foreground focus-visible:ring-1 focus-visible:ring-brand/60"
              >
                <span className="truncate">{current.label}</span>
                <CaretUpDownIcon aria-hidden className="size-3.5 shrink-0" />
              </button>
            }
            items={liveSections.map((section) => ({
              label: section.label,
              disabled: section.id === current.id,
              onSelect: () => {
                onNavigate?.();
                router.push(section.href);
              },
            }))}
          />
        </>
      )}
    </div>
  );
}
