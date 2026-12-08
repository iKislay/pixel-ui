"use client";

import { createContext, Suspense, useContext, type CSSProperties, type ReactNode } from "react";
import { RENDERERS } from "@/components/studio/render";
import { resolved, slotLayout, type Node } from "@/lib/design/node";
import { definition, type Definition } from "@/lib/design/registry";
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

// how a node sits in its parent: backgrounds fill it, blocks span it, placed items sit on their point, the rest keep their own size
const sitting = (def: Definition, free: boolean) =>
  def.level === "background"
    ? "absolute inset-0"
    : free
      ? "absolute -translate-x-1/2 -translate-y-1/2"
      : def.level === "primitive"
        ? "relative w-fit max-w-full"
        : "relative w-full";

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
      className={sitting(def, free)}
      style={free && node.place ? { left: `${node.place.x * 100}%`, top: `${node.place.y * 100}%` } : undefined}
    >
      <Suspense fallback={<span className="text-xs text-muted-foreground">Loading</span>}>
        {render({ node, props: resolved(node), slot, fire: (event) => fire(node, event) })}
      </Suspense>
    </Chrome>
  );
}
