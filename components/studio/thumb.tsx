"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { NodeView } from "@/components/studio/view";
import { build } from "@/lib/design/node";

// the real component, shrunk to fit and made inert, so a click on it means pick rather than use
export function Thumb({ kind, className }: { kind: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  const node = useMemo(() => build(kind), [kind]);

  useLayoutEffect(() => {
    const n = inner.current;
    const b = box.current;
    if (!n || !b) return;
    const ro = new ResizeObserver(() =>
      setScale(Math.min(0.75, (b.clientWidth - 12) / n.scrollWidth, (b.clientHeight - 12) / n.scrollHeight)),
    );
    ro.observe(n);
    ro.observe(b);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={box} inert className={cn("relative overflow-hidden rounded-xl bg-muted/60 transition-colors group-hover:bg-muted", className)}>
      <div
        ref={inner}
        style={{ transform: `translate(-50%, -50%) scale(${scale})` }}
        className="pointer-events-none absolute top-1/2 left-1/2 w-max"
      >
        <NodeView node={node} />
      </div>
    </div>
  );
}
