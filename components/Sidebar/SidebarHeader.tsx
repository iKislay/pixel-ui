"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { ProductsPanel } from "@/components/GooeyNavbar";
import { liveSections } from "@/lib/sections";
import { cn } from "@/lib/utils";
import { firstHref } from "./SidebarNav";

export default function SidebarHeader({
  onNavigate,
  switcher = false,
  className,
}: {
  onNavigate?: () => void;
  switcher?: boolean;
  className?: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState({ left: 0, top: 0 });
  const ref = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const current = liveSections.find(
    (section) => pathname === section.href || pathname.startsWith(`${section.href}/`),
  );

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!ref.current?.contains(target) && !panelRef.current?.contains(target)) setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  const show = () => {
    const box = ref.current?.getBoundingClientRect();
    if (box) setAt({ left: box.left, top: box.bottom });
    setOpen(true);
  };

  return (
    <div className={cn("flex min-w-0 flex-1 items-center justify-between gap-3", className)}>
      <Link
        href="/"
        onClick={onNavigate}
        className="group flex shrink-0 items-center rounded-lg transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand/60"
      >
        <BrandLogo textClassName="truncate" />
      </Link>
      {switcher && current && (
        <div ref={ref} onMouseLeave={() => setOpen(false)} className="relative z-50 min-w-0">
          <button
            type="button"
            aria-label={`Section: ${current.label}. Switch section`}
            aria-expanded={open}
            aria-controls="products-panel"
            onMouseEnter={show}
            // hover already opened it, so a toggle here would close it on the same click
            onClick={show}
            className="block cursor-pointer truncate rounded-lg px-1 font-serif text-xl italic outline-none transition-opacity hover:opacity-75 focus-visible:ring-1 focus-visible:ring-brand/60"
          >
            {current.label}
          </button>
          {/* portalled: the sidebar's squircle clip-path would cut the panel off */}
          {open &&
            createPortal(
              <div ref={panelRef} style={at} onMouseLeave={() => setOpen(false)} className="fixed z-[60]">
                <ProductsPanel
                  pathname={pathname}
                  hrefFor={firstHref}
                  onClose={() => {
                    setOpen(false);
                    onNavigate?.();
                  }}
                />
              </div>,
              document.body,
            )}
        </div>
      )}
    </div>
  );
}
