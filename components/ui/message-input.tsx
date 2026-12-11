"use client";

import { useRef, useState, type ComponentProps } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUp, Mic } from "lucide-react";
import { cn } from "@/lib/utils";
import { EmojiPicker } from "@/components/ui/emoji-picker";

export type MessageInputFeedback = "send" | "voice";

export type MessageInputProps = Omit<ComponentProps<"form">, "onSubmit" | "onChange"> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  onSend?: (text: string, from: DOMRect) => void;
  onVoice?: () => void;
  emoji?: boolean;
  lift?: boolean;
  placeholder?: string;
  disabled?: boolean;
  onFeedback?: (event: MessageInputFeedback) => void;
};

const SPRING = { type: "spring", stiffness: 500, damping: 30 } as const;

export function MessageInput({
  value,
  defaultValue = "",
  onValueChange,
  onSend,
  onVoice,
  emoji = true,
  placeholder = "Message",
  disabled = false,
  onFeedback,
  lift = true,
  className,
  ...props
}: MessageInputProps) {
  const reduce = useReducedMotion() ?? false;
  const field = useRef<HTMLTextAreaElement>(null);
  const [own, setOwn] = useState(defaultValue);
  const [ghost, setGhost] = useState<{ id: number; text: string } | null>(null);
  const text = value ?? own;
  const ready = text.trim().length > 0 && !disabled;
  const voice = !ready && !!onVoice && !disabled;

  const change = (next: string) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };

  const send = () => {
    if (!ready) return;
    onFeedback?.("send");
    onSend?.(text.trim(), field.current!.getBoundingClientRect());
    if (!reduce) setGhost({ id: Date.now(), text });
    change("");
    field.current?.focus({ preventScroll: true });
  };

  const insert = (picked: string) => {
    const el = field.current!;
    const start = el.selectionStart ?? text.length;
    change(text.slice(0, start) + picked + text.slice(el.selectionEnd ?? start));
    // after the picker hands focus back to its button
    setTimeout(() => {
      el.focus({ preventScroll: true });
      el.setSelectionRange(start + picked.length, start + picked.length);
    });
  };

  return (
    <form
      data-slot="message-input"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
      onClick={(event) => {
        // clicks inside the portaled emoji panel still bubble here through react
        if (event.currentTarget.contains(event.target as Node)) field.current?.focus({ preventScroll: true });
      }}
      className={cn(
        "relative flex w-full cursor-text items-end gap-2 rounded-[24px] bg-foreground/[0.05] p-1.5 ring-1 ring-inset ring-foreground/[0.06] transition-[background-color,box-shadow] duration-200 [corner-shape:squircle] has-focus-visible:bg-background has-focus-visible:ring-2 has-focus-visible:ring-brand/50 has-disabled:opacity-50 motion-reduce:transition-none",
        emoji ? "pl-1.5" : "pl-4",
        className,
      )}
      {...props}
    >
      {emoji && <EmojiPicker disabled={disabled} onSelect={insert} className="size-9 [&_svg]:size-5" />}
      <div className="relative min-w-0 flex-1 self-center">
        <textarea
          ref={field}
          rows={1}
          value={text}
          disabled={disabled}
          placeholder={placeholder}
          aria-label={placeholder}
          onChange={(event) => change(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              send();
            }
          }}
          className="block max-h-36 w-full resize-none bg-transparent py-1.5 text-[14px] leading-6 text-foreground outline-hidden [field-sizing:content] placeholder:text-foreground/40 disabled:cursor-not-allowed"
        />
        {/* the sent words lift out of the field while it clears, so sending feels like letting go */}
        <AnimatePresence>
          {ghost && lift && (
            <motion.span
              key={ghost.id}
              aria-hidden
              initial={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              animate={{ opacity: 0, y: -28, filter: "blur(6px)" }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              onAnimationComplete={() => setGhost((g) => (g?.id === ghost.id ? null : g))}
              className="pointer-events-none absolute inset-x-0 top-0 truncate py-1.5 text-[14px] leading-6 text-foreground"
            >
              {ghost.text}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <motion.button
        type={voice ? "button" : "submit"}
        aria-label={voice ? "Record voice message" : "Send"}
        disabled={!ready && !voice}
        onClick={(event) => {
          if (!voice) return;
          event.stopPropagation();
          onFeedback?.("voice");
          onVoice?.();
        }}
        whileTap={(ready || voice) && !reduce ? { scale: 0.86 } : undefined}
        transition={SPRING}
        className="relative grid size-9 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-full text-foreground/35 outline-hidden transition-colors duration-200 enabled:hover:text-foreground/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-default"
      >
        {/* the brand fill grows from a dot as soon as there is something to send */}
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-full bg-brand shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]"
          initial={false}
          animate={{ scale: ready ? 1 : reduce ? 1 : 0.2, opacity: ready ? 1 : 0 }}
          transition={reduce ? { duration: 0.15 } : SPRING}
        />
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={voice ? "voice" : (ghost?.id ?? "idle")}
            className={cn("relative transition-colors duration-200", ready && "text-brand-foreground", voice && "text-foreground/60")}
            initial={reduce ? { opacity: 0 } : { y: 18, opacity: 0 }}
            animate={{ y: 0, opacity: 1, rotate: ready || voice ? 0 : 90 }}
            exit={reduce ? { opacity: 0 } : { y: -22, opacity: 0 }}
            transition={SPRING}
          >
            {voice ? <Mic className="size-[18px]" strokeWidth={2.25} /> : <ArrowUp className="size-[18px]" strokeWidth={2.5} />}
          </motion.span>
        </AnimatePresence>
      </motion.button>
    </form>
  );
}
