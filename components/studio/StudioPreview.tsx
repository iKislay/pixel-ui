"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronDown, ChevronUp, Monitor, Smartphone, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { entry } from "@/components/studio/catalog";
import { BlockBody, play } from "@/components/studio/blocks";
import { chains, type Block } from "@/lib/studio";

const EASE = [0.83, 0, 0.17, 1] as const;

function Chain({ chain }: { chain: Block[] }) {
  const [at, setAt] = useState(0);
  const reduced = useReducedMotion();

  if (chain.length === 1) return <BlockBody block={chain[0]} stage onDone={() => {}} />;

  const block = chain[at];
  const next = chain[at + 1] && entry(chain[at + 1].entry);
  const advance = () => {
    if (!next) return;
    play(block.linkSound);
    setAt(at + 1);
  };

  return (
    <div
      className={cn(
        "relative overflow-hidden",
        chain.some((b) => entry(b.entry)?.section) ? "h-svh" : "min-h-[600px]",
      )}
    >
      <AnimatePresence initial={false}>
        <motion.div
          key={block.id}
          className="absolute inset-0 overflow-y-auto"
          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 1.4 }}
          transition={{ duration: reduced ? 0 : 1, ease: EASE }}
        >
          <BlockBody block={block} stage onDone={advance} />
        </motion.div>
      </AnimatePresence>
      <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 flex justify-center gap-2">
        {at > 0 && (
          <button
            type="button"
            onClick={() => setAt(at - 1)}
            aria-label="Back to the previous block"
            className="pointer-events-auto grid size-9 place-items-center rounded-full border bg-background/80 backdrop-blur transition-colors hover:bg-muted"
          >
            <ChevronUp className="size-4" />
          </button>
        )}
        {next && (
          <button
            type="button"
            onClick={advance}
            className="pointer-events-auto flex h-9 items-center gap-1.5 rounded-full border bg-background/80 px-4 text-xs font-medium backdrop-blur transition-colors hover:bg-muted"
          >
            Next: {next.name}
            <ChevronDown className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

export default function StudioPreview({
  blocks,
  onOpenChange,
}: {
  blocks: Block[];
  onOpenChange: (open: boolean) => void;
}) {
  const [mobile, setMobile] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      // escape inside the hero's 3d view leaves that view, not the preview
      if (e.key === "Escape" && !panelRef.current?.querySelector("[data-lifted]")) onOpenChange(false);
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onOpenChange]);

  return (
    <motion.div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-label="Preview"
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="fixed inset-0 z-[70] overflow-y-auto bg-background"
    >
      <div className="fixed top-3 right-3 z-20 flex items-center gap-1 rounded-full border bg-background/80 p-1 backdrop-blur">
        <button
          type="button"
          aria-pressed={!mobile}
          aria-label="Desktop width"
          onClick={() => setMobile(false)}
          className="grid size-8 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground aria-pressed:bg-muted aria-pressed:text-foreground"
        >
          <Monitor className="size-4" />
        </button>
        <button
          type="button"
          aria-pressed={mobile}
          aria-label="Phone width"
          onClick={() => setMobile(true)}
          className="grid size-8 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground aria-pressed:bg-muted aria-pressed:text-foreground"
        >
          <Smartphone className="size-4" />
        </button>
        <button
          ref={closeRef}
          type="button"
          aria-label="Close preview"
          onClick={() => onOpenChange(false)}
          className="grid size-8 place-items-center rounded-full transition-colors hover:bg-muted"
        >
          <X className="size-4" />
        </button>
      </div>
      {/* shortcut: the phone frame narrows the page but media queries still see the real window, move to an iframe when that matters */}
      <div className={cn("mx-auto", mobile && "my-16 w-[390px] max-w-full overflow-hidden rounded-[2rem] border")}>
        {chains(blocks).map((chain) => (
          <Chain key={chain.map((b) => b.id).join()} chain={chain} />
        ))}
      </div>
    </motion.div>
  );
}
