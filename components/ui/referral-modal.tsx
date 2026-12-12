"use client";

import * as React from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Check, Copy, Link2, X } from "lucide-react";
import { RisingGlow } from "@/components/ui/pixel/rising-glow";
import { cn } from "@/lib/utils";

export type ReferralModalFeedback = "copy" | "close";

export type ReferralModalProps = Omit<React.ComponentProps<"section">, "title"> & {
  title: React.ReactNode;
  description?: React.ReactNode;
  link: string;
  preview?: React.ReactNode;
  stub?: React.ReactNode;
  background?: React.ReactNode;
  action?: React.ReactNode;
  onClose?: () => void;
  onFeedback?: (event: ReferralModalFeedback) => void;
};

const DEFAULT_BACKGROUND = <RisingGlow lines={[]} emphasis="" interactive={false} />;
const RISE = { type: "spring", stiffness: 220, damping: 26, delay: 0.15 } as const;

// two masks intersected, each punching one half circle, so the notches show whatever is behind
function notches(edge: "top" | "bottom"): React.CSSProperties {
  const y = edge === "top" ? "0" : "100%";
  const mask = `radial-gradient(circle 9px at 0 ${y}, transparent 98%, #000), radial-gradient(circle 9px at 100% ${y}, transparent 98%, #000)`;
  return { maskImage: mask, WebkitMaskImage: mask, maskComposite: "intersect", WebkitMaskComposite: "source-in" };
}

export function ReferralModal({
  title,
  description,
  link,
  preview,
  stub,
  background = DEFAULT_BACKGROUND,
  action,
  onClose,
  onFeedback,
  className,
  ...props
}: ReferralModalProps) {
  const id = React.useId();
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = () =>
    navigator.clipboard.writeText(link).then(
      () => {
        setCopied(true);
        onFeedback?.("copy");
      },
      () => setCopied(false),
    );

  return (
    <MotionConfig reducedMotion="user">
      <section
        data-slot="referral-modal"
        aria-labelledby={`${id}-title`}
        className={cn("w-full max-w-[400px] rounded-[30px] border bg-card p-2 text-card-foreground shadow-2xl shadow-black/10", className)}
        {...props}
      >
        <div className="relative isolate h-52 overflow-hidden rounded-[22px] bg-muted">
          {background && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 *:absolute *:inset-0 *:size-full">
              {background}
            </div>
          )}
          {preview && (
            <div className="absolute inset-0 flex items-center justify-center">
              <motion.div
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={RISE}
                className="w-[62%] drop-shadow-[0_10px_24px_rgb(0_0_0/0.25)]"
              >
                <div className={cn("rounded-t-2xl bg-card text-card-foreground", !stub && "rounded-b-2xl")} style={stub ? notches("bottom") : undefined}>
                  {preview}
                </div>
                {stub && (
                  <div className="relative rounded-b-2xl bg-card text-card-foreground" style={notches("top")}>
                    <span aria-hidden="true" className="absolute inset-x-3 top-0 border-t-2 border-dashed border-border" />
                    {stub}
                  </div>
                )}
              </motion.div>
            </div>
          )}
          {onClose && (
            <button
              type="button"
              aria-label="Close"
              onClick={() => {
                onFeedback?.("close");
                onClose();
              }}
              className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full bg-white/25 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.4)] ring-1 ring-white/30 backdrop-blur-md outline-none transition-colors hover:bg-white/35 focus-visible:ring-2 focus-visible:ring-white"
            >
              <X aria-hidden="true" className="size-4" strokeWidth={2.5} />
            </button>
          )}
        </div>

        <div className="flex flex-col items-center gap-5 px-5 pb-5 pt-6 text-center">
          <div className="flex flex-col gap-2">
            <h2 id={`${id}-title`} className="text-2xl font-semibold tracking-tight">
              {title}
            </h2>
            {description && <p className="mx-auto max-w-[30ch] text-sm leading-relaxed text-muted-foreground">{description}</p>}
          </div>

          <div className="flex h-10 w-full max-w-[260px] items-center gap-2 rounded-xl border bg-background pl-3 pr-1">
            <Link2 aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate text-left font-mono text-xs text-foreground/80">{link}</span>
            <button
              type="button"
              onClick={() => void copy()}
              className="inline-flex h-7 shrink-0 items-center rounded-lg bg-sky-500 px-2.5 text-xs font-medium text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.3)] outline-none transition-colors hover:bg-sky-600 focus-visible:ring-2 focus-visible:ring-sky-500/50 focus-visible:ring-offset-1"
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={copied ? "copied" : "copy"}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="inline-flex items-center gap-1"
                >
                  {copied ? <Check aria-hidden="true" className="size-3.5" /> : <Copy aria-hidden="true" className="size-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </motion.span>
              </AnimatePresence>
            </button>
            <span role="status" className="sr-only">
              {copied ? "Link copied." : ""}
            </span>
          </div>

          {action && <div className="w-full max-w-[260px]">{action}</div>}
        </div>
      </section>
    </MotionConfig>
  );
}

export default ReferralModal;
