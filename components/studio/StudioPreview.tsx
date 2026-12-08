"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Monitor, Smartphone, Tablet, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { PILL, PILL_BUTTON } from "@/components/studio/StudioPlayer";
import type { Node } from "@/lib/design/node";
import { SIZES, type Size } from "@/lib/design/responsive";

const DEVICES = [
  ["desktop", Monitor],
  ["tablet", Tablet],
  ["phone", Smartphone],
] as const;

// the player runs in a real iframe, so media queries and the components inside see the width they would on that device
export default function StudioPreview({ root, start, onOpenChange }: { root: Node; start?: string; onOpenChange: (open: boolean) => void }) {
  const [size, setSize] = useState<Size>("desktop");
  const [room, setRoom] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  const frame = useRef<HTMLIFrameElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onResize = () => setRoom({ w: window.innerWidth, h: window.innerHeight });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onOpenChange(false);
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      if (e.data?.type === "studio:ready") frame.current?.contentWindow?.postMessage({ type: "studio:doc", root, start }, e.origin);
      if (e.data?.type === "studio:close") onOpenChange(false);
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKey);
    window.addEventListener("message", onMessage);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("message", onMessage);
    };
  }, [root, start, onOpenChange]);

  const device = SIZES[size];
  const scale = Math.min(1, (room.w - 48) / device.w, (room.h - 112) / device.h);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Prototype preview"
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className={cn("fixed inset-0 z-[70] grid place-items-center overflow-hidden", size === "desktop" ? "bg-background" : "bg-card")}
    >
      <div
        style={size === "desktop" ? undefined : { width: device.w * scale, height: device.h * scale }}
        className={cn("relative", size === "desktop" ? "size-full" : "overflow-hidden rounded-[32px] shadow-xl ring-1 ring-foreground/10")}
      >
        <iframe
          ref={frame}
          title="Prototype"
          src="/studio/play"
          onLoad={() => frame.current?.focus()}
          style={size === "desktop" ? undefined : { width: device.w, height: device.h, transform: `scale(${scale})` }}
          className={cn("origin-top-left border-0 bg-background", size === "desktop" && "size-full")}
        />
      </div>

      <div className={cn(PILL, "fixed top-4 right-4 z-30")}>
        {DEVICES.map(([s, Icon]) => (
          <button key={s} type="button" aria-pressed={size === s} aria-label={`Preview on ${s}`} onClick={() => setSize(s)} className={PILL_BUTTON}>
            <Icon className="size-4" />
          </button>
        ))}
        <span className="mx-0.5 h-4 w-px bg-foreground/10" />
        <button ref={closeRef} type="button" aria-label="Close preview" onClick={() => onOpenChange(false)} className={PILL_BUTTON}>
          <X className="size-4" />
        </button>
      </div>
    </motion.div>
  );
}
