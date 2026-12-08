"use client";

import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { theme } from "@/components/studio/theme";
import { NodeView } from "@/components/studio/view";
import { TEMPLATES } from "@/lib/design/templates";

const W = 1200;
const H = 800;
// crops the page edges, where templates leave room, so the middle reads larger
const ZOOM = 1.4;

// a template's first page drawn live; pages with blocks get their description instead, so a listing never spins up webgl
export default function TemplatePreview({ id }: { id: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);
  const root = useMemo(() => TEMPLATES.find((t) => t.id === id)?.make(), [id]);
  const page = root?.slots.pages?.[0];

  useLayoutEffect(() => {
    const b = box.current;
    if (!b) return;
    const ro = new ResizeObserver(() => setScale((ZOOM * b.clientWidth) / W));
    ro.observe(b);
    return () => ro.disconnect();
  }, []);

  if (!root || !page || page.slots.blocks?.length || page.slots.background?.length) {
    return <p className="max-w-56 text-balance text-center text-sm font-medium text-muted-foreground">{TEMPLATES.find((t) => t.id === id)?.description}</p>;
  }

  const look = theme(root);
  return (
    <div ref={box} className="relative aspect-4/3 w-full overflow-hidden rounded-[28px] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_32px_-12px_rgba(0,0,0,0.12)]">
      <div
        data-scheme={look["data-scheme"]}
        style={{ ...look.style, "--screen": `${H}px`, width: W, height: H, transform: `translate(-50%, -50%) scale(${scale})` } as CSSProperties}
        className="absolute top-1/2 left-1/2 bg-background text-foreground"
      >
        <NodeView node={page} />
      </div>
    </div>
  );
}
