"use client";

import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { theme } from "@/components/studio/theme";
import { NodeView } from "@/components/studio/view";
import { HEAVY } from "@/lib/design/classes";
import { TEMPLATES } from "@/lib/design/templates";

const W = 1440;
const H = 900;

// a template's first page drawn live; pages with heavy scenes get their description instead, so a listing never spins up webgl
export default function TemplatePreview({ id, page: name, accent }: { id: string; page?: string; accent?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);
  const root = useMemo(() => TEMPLATES.find((t) => t.id === id)?.make(), [id]);
  const page = root?.slots.pages?.find((p) => p.props.name === name) ?? root?.slots.pages?.[0];

  useLayoutEffect(() => {
    const b = box.current;
    if (!b) return;
    const ro = new ResizeObserver(() => setScale(b.clientWidth / W));
    ro.observe(b);
    return () => ro.disconnect();
  }, []);

  if (!root || !page || [...(page.slots.blocks ?? []), ...(page.slots.background ?? [])].some((n) => HEAVY.has(n.kind))) {
    return <p className="max-w-56 text-balance text-center text-sm font-medium text-muted-foreground">{TEMPLATES.find((t) => t.id === id)?.description}</p>;
  }

  const look = theme(accent ? { ...root, props: { ...root.props, accent } } : root);
  return (
    <div ref={box} inert className="relative aspect-16/10 w-full overflow-hidden rounded-[28px] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_32px_-12px_rgba(0,0,0,0.12)]">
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
