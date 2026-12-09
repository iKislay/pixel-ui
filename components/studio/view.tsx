"use client";

import { createContext, Suspense, useContext, type CSSProperties, type ReactNode } from "react";
import { RENDERERS } from "@/components/studio/render";
import { resolved, slotLayout, type Node } from "@/lib/design/node";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { frameSize, SCREEN, sitting } from "@/lib/design/classes";
import { definition, isPart, type Definition } from "@/lib/design/registry";
import { atSize, type Size } from "@/lib/design/responsive";

export type ChromeProps = {
  node: Node;
  def: Definition;
  free: boolean;
  className: string;
  style?: CSSProperties;
  children: ReactNode;
};

export type View = {
  Chrome: (p: ChromeProps) => ReactNode;
  fire: (node: Node, event: string) => void;
  size?: Size;
};

const Plain = ({ className, style, children }: ChromeProps) => (
  <div className={className} style={style}>
    {children}
  </div>
);

const ViewContext = createContext<View>({ Chrome: Plain, fire: () => {} });

export const ViewProvider = ViewContext.Provider;

// a lazy block holds its screen while it loads, a part holds a small spot
const Loading = ({ part }: { part: boolean }) => (
  <div role="status" aria-label="Loading" className={cn("grid place-items-center", part ? "size-10" : cn(SCREEN, "w-full"))}>
    <LoaderCircle className="size-5 animate-spin text-muted-foreground/60 motion-reduce:animate-none" />
  </div>
);

export function NodeView({ node: own, free = false }: { node: Node; free?: boolean }) {
  const { Chrome, fire, size = "desktop" } = useContext(ViewContext);
  const node = atSize(own, size);
  const def = definition(node.kind);
  const render = RENDERERS[node.kind];
  if (!def || !render) return null;

  const slot = (name: string) => {
    const free = slotLayout(node, name) === "free";
    return (node.slots[name] ?? []).map((c) => <NodeView key={c.id} node={c} free={free} />);
  };

  return (
    <Chrome
      node={node}
      def={def}
      free={free}
      className={sitting(def, free, resolved(node))}
      style={{
        ...(def.kind === "frame" ? frameSize(resolved(node)) : {}),
        ...(free && node.place ? { left: `${node.place.x * 100}%`, top: `${node.place.y * 100}%` } : {}),
      }}
    >
      <Suspense fallback={def.level === "background" ? null : <Loading part={isPart(def.level)} />}>
        {render({ node, props: resolved(node), slot, fire: (event) => fire(node, event) })}
      </Suspense>
    </Chrome>
  );
}
