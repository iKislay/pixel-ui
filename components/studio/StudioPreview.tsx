"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronDown, ChevronUp, Monitor, Smartphone, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { canConnect, entry } from "@/components/studio/catalog";
import { Live, Surface, placeAt, play } from "@/components/studio/live";
import { chains, type StudioSection } from "@/lib/studio";

const EASE = [0.83, 0, 0.17, 1] as const;

const PILL_BUTTON =
  "grid size-8 cursor-pointer place-items-center rounded-full text-muted-foreground outline-none transition-[color,background-color,transform] duration-150 hover:text-foreground focus-visible:ring-1 focus-visible:ring-brand/60 active:scale-95 aria-pressed:bg-foreground/[0.07] aria-pressed:text-foreground";

function Section({ section, onExit }: { section: StudioSection; onExit?: () => void }) {
  return (
    <Surface section={section} onExit={onExit} className="h-svh">
      {section.elements.map((el) => (
        <div key={el.id} style={placeAt(el)} className="absolute z-10 -translate-x-1/2 -translate-y-1/2">
          <Live item={el} />
        </div>
      ))}
    </Surface>
  );
}

function Chain({ chain }: { chain: StudioSection[] }) {
  const [at, setAt] = useState(0);
  const reduced = useReducedMotion();

  if (chain.length === 1) return <Section section={chain[0]} />;

  const current = chain[at];
  const next = chain[at + 1];
  const advance = () => {
    if (!next) return;
    play(current.sounds.exit);
    setAt(at + 1);
  };

  return (
    <div className="relative h-svh overflow-hidden">
      <AnimatePresence initial={false}>
        <motion.div
          key={current.id}
          className="absolute inset-0"
          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 1.4 }}
          transition={{ duration: reduced ? 0 : 1, ease: EASE }}
        >
          <Section section={current} onExit={advance} />
        </motion.div>
      </AnimatePresence>
      <div className="absolute bottom-4 left-4 z-20 flex items-center gap-1 rounded-full bg-popover/90 p-1 shadow-lg backdrop-blur">
        <button
          type="button"
          aria-label="Back to the previous section"
          disabled={at === 0}
          onClick={() => setAt(at - 1)}
          className={cn(PILL_BUTTON, "disabled:pointer-events-none disabled:opacity-30")}
        >
          <ChevronUp className="size-4" />
        </button>
        <button
          type="button"
          aria-label={next ? `Continue into ${entry(next.entry)?.name}` : "Last section"}
          disabled={!next}
          onClick={advance}
          className={cn(PILL_BUTTON, "disabled:pointer-events-none disabled:opacity-30")}
        >
          <ChevronDown className="size-4" />
        </button>
      </div>
    </div>
  );
}

export default function StudioPreview({
  sections,
  onOpenChange,
}: {
  sections: StudioSection[];
  onOpenChange: (open: boolean) => void;
}) {
  const [phone, setPhone] = useState(false);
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
      className={cn("fixed inset-0 z-[70] overflow-y-auto", phone ? "bg-card" : "bg-background")}
    >
      <div className="fixed top-4 right-4 z-30 flex items-center gap-1 rounded-full bg-popover/90 p-1 shadow-lg backdrop-blur">
        <button type="button" aria-pressed={!phone} aria-label="Desktop width" onClick={() => setPhone(false)} className={PILL_BUTTON}>
          <Monitor className="size-4" />
        </button>
        <button type="button" aria-pressed={phone} aria-label="Phone width" onClick={() => setPhone(true)} className={PILL_BUTTON}>
          <Smartphone className="size-4" />
        </button>
        <span className="mx-0.5 h-4 w-px bg-foreground/10" />
        <button ref={closeRef} type="button" aria-label="Close preview" onClick={() => onOpenChange(false)} className={PILL_BUTTON}>
          <X className="size-4" />
        </button>
      </div>
      {/* shortcut: the phone frame narrows the page but media queries still see the real window, move to an iframe when that matters */}
      <div className={cn(phone && "mx-auto my-16 w-[390px] max-w-full overflow-hidden rounded-[45px] shadow-xl")}>
        {chains(sections, canConnect).map((chain) => (
          <Chain key={chain.map((s) => s.id).join()} chain={chain} />
        ))}
      </div>
    </motion.div>
  );
}
