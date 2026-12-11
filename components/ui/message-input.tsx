"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUp, Mic, MicOff, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { EmojiPicker } from "@/components/ui/emoji-picker";

export type MessageInputFeedback = "send" | "voice";

export type MessageInputVoice = { blob: Blob; src: string; duration: number; waveform: number[] };

export type MessageInputProps = Omit<ComponentProps<"form">, "onSubmit" | "onChange"> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  onSend?: (text: string, from: DOMRect) => void;
  onVoice?: (note: MessageInputVoice) => void;
  emoji?: boolean;
  lift?: boolean;
  placeholder?: string;
  disabled?: boolean;
  onFeedback?: (event: MessageInputFeedback) => void;
};

const SPRING = { type: "spring", stiffness: 500, damping: 30 } as const;
const LIVE = 40;

type Session = {
  stream: MediaStream;
  ctx: AudioContext;
  recorder: MediaRecorder;
  chunks: Blob[];
  levels: number[];
  timer: number;
  t0: number;
};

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
  onKeyDown,
  ...props
}: MessageInputProps) {
  const reduce = useReducedMotion() ?? false;
  const field = useRef<HTMLTextAreaElement>(null);
  const [own, setOwn] = useState(defaultValue);
  const [ghost, setGhost] = useState<{ id: number; text: string } | null>(null);
  const text = value ?? own;
  const ready = text.trim().length > 0 && !disabled;
  const [live, setLive] = useState<{ levels: number[]; secs: number } | "denied" | null>(null);
  const session = useRef<Session>(null);
  const recording = !!live && live !== "denied";
  const voice = !ready && !recording && !!onVoice && !disabled;
  const armed = ready || recording;

  useEffect(
    () => () => {
      const s = session.current;
      if (!s) return;
      clearInterval(s.timer);
      s.recorder.stop();
      s.stream.getTracks().forEach((t) => t.stop());
      void s.ctx.close();
    },
    [],
  );

  const record = async () => {
    onFeedback?.("voice");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => chunks.push(event.data);
      recorder.start();
      const sample = new Uint8Array(analyser.fftSize);
      const levels: number[] = [];
      const t0 = performance.now();
      const timer = window.setInterval(() => {
        analyser.getByteTimeDomainData(sample);
        let sum = 0;
        for (const v of sample) sum += ((v - 128) / 128) ** 2;
        // speech rarely tops a quarter of full scale, so it is stretched to fill the bars
        levels.push(Math.min(1, Math.sqrt(sum / sample.length) * 4));
        setLive({ levels: levels.slice(-LIVE), secs: (performance.now() - t0) / 1000 });
      }, 80);
      session.current = { stream, ctx, recorder, chunks, levels, timer, t0 };
      setLive({ levels: [], secs: 0 });
    } catch {
      setLive("denied");
      setTimeout(() => setLive((l) => (l === "denied" ? null : l)), 2400);
    }
  };

  const stop = (keep: boolean) => {
    const s = session.current;
    if (!s) return;
    session.current = null;
    clearInterval(s.timer);
    const duration = (performance.now() - s.t0) / 1000;
    s.recorder.onstop = () => {
      s.stream.getTracks().forEach((t) => t.stop());
      void s.ctx.close();
      if (!keep) return;
      const blob = new Blob(s.chunks, { type: s.recorder.mimeType });
      onVoice?.({ blob, src: URL.createObjectURL(blob), duration, waveform: s.levels.length ? s.levels : [0] });
    };
    s.recorder.stop();
    setLive(null);
    setTimeout(() => field.current?.focus({ preventScroll: true }));
  };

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
      onKeyDown={(event) => {
        if (recording && event.key === "Escape") {
          event.preventDefault();
          stop(false);
        }
        onKeyDown?.(event);
      }}
      className={cn(
        "relative flex w-full cursor-text items-end gap-2 rounded-[24px] bg-foreground/[0.05] p-1.5 ring-1 ring-inset ring-foreground/[0.06] transition-[background-color,box-shadow] duration-200 [corner-shape:squircle] has-focus-visible:bg-background has-focus-visible:ring-2 has-focus-visible:ring-brand/50 has-disabled:opacity-50 motion-reduce:transition-none",
        emoji ? "pl-1.5" : "pl-4",
        className,
      )}
      {...props}
    >
      <AnimatePresence>
        {live && (
          <motion.div
            key="recording"
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: 16, filter: "blur(4px)" }}
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, x: -16, filter: "blur(4px)" }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-y-1.5 right-12 left-1.5 z-10 flex items-center gap-2"
          >
            {live === "denied" ? (
              <p role="alert" className="flex items-center gap-2 pl-2.5 text-[13px] text-foreground/55">
                <MicOff className="size-4" /> Allow the microphone to record
              </p>
            ) : (
              <>
                <button
                  type="button"
                  aria-label="Discard recording"
                  onClick={(event) => {
                    event.stopPropagation();
                    stop(false);
                  }}
                  className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-foreground/45 outline-hidden transition-colors hover:bg-foreground/[0.06] hover:text-red-500 focus-visible:ring-2 focus-visible:ring-brand/50"
                >
                  <Trash2 className="size-[18px]" />
                </button>
                <span className="flex shrink-0 items-center gap-1.5 text-[13px] font-medium text-foreground/70 tabular-nums" role="timer" aria-label="Recording">
                  <span className="size-2 rounded-full bg-red-500 motion-safe:animate-pulse" />
                  {Math.floor(live.secs / 60)}:{String(Math.floor(live.secs % 60)).padStart(2, "0")}
                </span>
                <span aria-hidden className="flex h-7 min-w-0 flex-1 items-center justify-end gap-[2px] overflow-hidden">
                  {live.levels.map((level, i) => (
                    <span
                      key={i}
                      style={{ height: `max(3px, ${Math.round(level * 100)}%)` }}
                      className="w-[2px] shrink-0 rounded-full bg-foreground/50 transition-[height] duration-100"
                    />
                  ))}
                </span>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      {emoji && <EmojiPicker disabled={disabled} onSelect={insert} className={cn("size-9 [&_svg]:size-5", live && "invisible")} />}
      <div className={cn("relative min-w-0 flex-1 self-center", live && "invisible")}>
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
        type={voice || recording ? "button" : "submit"}
        aria-label={voice ? "Record voice message" : recording ? "Send voice message" : "Send"}
        disabled={!armed && !voice}
        onClick={(event) => {
          if (!voice && !recording) return;
          event.stopPropagation();
          if (recording) stop(true);
          else void record();
        }}
        whileTap={(armed || voice) && !reduce ? { scale: 0.86 } : undefined}
        transition={SPRING}
        className="relative grid size-9 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-full text-foreground/35 outline-hidden transition-colors duration-200 enabled:hover:text-foreground/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-default"
      >
        {/* the brand fill grows from a dot as soon as there is something to send */}
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-full bg-brand shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]"
          initial={false}
          animate={{ scale: armed ? 1 : reduce ? 1 : 0.2, opacity: armed ? 1 : 0 }}
          transition={reduce ? { duration: 0.15 } : SPRING}
        />
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={voice ? "voice" : (ghost?.id ?? "idle")}
            className={cn("relative transition-colors duration-200", armed && "text-brand-foreground", voice && "text-foreground/60")}
            initial={reduce ? { opacity: 0 } : { y: 18, opacity: 0 }}
            animate={{ y: 0, opacity: 1, rotate: armed || voice ? 0 : 90 }}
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
