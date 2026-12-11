"use client";

import { useEffect, useRef, useState, type ComponentProps, type MouseEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUp, Mic, MicOff, Plus, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { EmojiPicker } from "@/components/ui/emoji-picker";

export type MessageInputFeedback = "send" | "voice";

export type MessageInputVoice = { blob: Blob; src: string; duration: number; waveform: number[] };

export type MessageInputImage = { file: File; src: string; width: number; height: number };

export type MessageInputProps = Omit<ComponentProps<"form">, "onSubmit" | "onChange"> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  onSend?: (text: string, from: DOMRect, images: MessageInputImage[]) => void;
  onVoice?: (note: MessageInputVoice) => void;
  attach?: boolean;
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
  attach = false,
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
  const picker = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<MessageInputImage[]>([]);
  const kept = useRef(images);
  const [dragging, setDragging] = useState(false);
  const ready = (text.trim().length > 0 || images.length > 0) && !disabled;
  const [live, setLive] = useState<{ levels: number[]; secs: number } | "denied" | null>(null);
  const session = useRef<Session>(null);
  const recording = !!live && live !== "denied";
  const voice = !ready && !recording && !!onVoice && !disabled;
  const armed = ready || recording;

  useEffect(() => {
    kept.current = images;
  }, [images]);
  useEffect(() => () => kept.current.forEach((image) => URL.revokeObjectURL(image.src)), []);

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

  const add = async (files: Iterable<File>) => {
    const picked = await Promise.all(
      [...files]
        .filter((file) => file.type.startsWith("image/"))
        .map(async (file) => {
          const src = URL.createObjectURL(file);
          const img = new Image();
          img.src = src;
          try {
            await img.decode();
          } catch {
            URL.revokeObjectURL(src);
            return null;
          }
          return { file, src, width: img.naturalWidth, height: img.naturalHeight };
        }),
    );
    const good = picked.filter((image) => image !== null);
    if (good.length) setImages((all) => [...all, ...good]);
  };

  const drop = (src: string) => {
    URL.revokeObjectURL(src);
    setImages((all) => all.filter((image) => image.src !== src));
    field.current?.focus({ preventScroll: true });
  };

  const unpick = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    drop(event.currentTarget.value);
  };

  const send = () => {
    if (!ready) return;
    onFeedback?.("send");
    // the urls go with the message now, so they are not revoked here
    onSend?.(text.trim(), field.current!.getBoundingClientRect(), images);
    setImages([]);
    if (!reduce && text.trim()) setGhost({ id: Date.now(), text });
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
      onDragOver={(event) => {
        if (!attach || disabled || recording || !event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false);
      }}
      onDrop={(event) => {
        if (!dragging) return;
        event.preventDefault();
        setDragging(false);
        void add(event.dataTransfer.files);
      }}
      onKeyDown={(event) => {
        if (recording && event.key === "Escape") {
          event.preventDefault();
          stop(false);
        }
        onKeyDown?.(event);
      }}
      className={cn(
        "relative flex w-full cursor-text flex-wrap items-end gap-x-2 rounded-[24px] bg-foreground/[0.05] p-1.5 ring-1 ring-inset ring-foreground/[0.06] transition-[background-color,box-shadow] duration-200 [corner-shape:squircle] has-focus-visible:bg-background has-focus-visible:ring-2 has-focus-visible:ring-brand/50 has-disabled:opacity-50 motion-reduce:transition-none",
        emoji || attach ? "pl-1.5" : "pl-4",
        dragging && "bg-brand/[0.06] ring-2 ring-brand/50",
        className,
      )}
      {...props}
    >
      <AnimatePresence initial={false}>
        {images.length > 0 && (
          <motion.div
            key="tray"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={reduce ? { duration: 0.15 } : { type: "spring", stiffness: 500, damping: 40 }}
            className="basis-full overflow-hidden"
          >
            <ul aria-label="Images to send" className="flex gap-2 overflow-x-auto px-1 pt-1.5 pb-2 [scrollbar-width:none]">
              <AnimatePresence initial={false} mode="popLayout">
                {images.map((image, i) => (
                  <motion.li
                    key={image.src}
                    layout={!reduce}
                    initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4, rotate: i % 2 ? 8 : -8, filter: "blur(6px)" }}
                    animate={{ opacity: 1, scale: 1, rotate: 0, filter: "blur(0px)" }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4, filter: "blur(6px)", transition: { duration: 0.16 } }}
                    transition={{ type: "spring", stiffness: 520, damping: 26, delay: reduce ? 0 : Math.min(i, 5) * 0.03 }}
                    className="group/image relative size-16 shrink-0"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={image.src}
                      alt={image.file.name}
                      className="size-full rounded-[14px] object-cover ring-1 ring-foreground/[0.08] ring-inset [corner-shape:squircle]"
                    />
                    <button
                      type="button"
                      aria-label={`Remove ${image.file.name}`}
                      value={image.src}
                      onClick={unpick}
                      className="absolute -top-1.5 -right-1.5 grid size-5 cursor-pointer place-items-center rounded-full bg-foreground text-background shadow-sm ring-2 ring-background outline-hidden transition-[scale,opacity] duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] focus-visible:ring-brand motion-reduce:transition-none pointer-fine:scale-50 pointer-fine:opacity-0 pointer-fine:group-hover/image:scale-100 pointer-fine:group-hover/image:opacity-100 pointer-fine:focus-visible:scale-100 pointer-fine:focus-visible:opacity-100"
                    >
                      <X className="size-3" strokeWidth={3} />
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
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
                  className="group/bin grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-foreground/45 outline-hidden transition-[color,background-color,scale] hover:bg-foreground/[0.06] hover:text-red-500 focus-visible:ring-2 focus-visible:ring-brand/50 active:scale-90 motion-reduce:transition-none"
                >
                  <Trash2 className="size-[18px] transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/bin:-rotate-12 motion-reduce:transition-none" />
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
      {attach && (
        <>
          <motion.button
            type="button"
            aria-label="Add images"
            disabled={disabled}
            onClick={(event) => {
              event.stopPropagation();
              picker.current?.click();
            }}
            whileTap={reduce ? undefined : { scale: 0.86 }}
            transition={SPRING}
            className={cn(
              "group/plus grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-foreground/50 outline-hidden transition-colors duration-200 hover:bg-foreground/[0.06] hover:text-foreground/80 focus-visible:ring-2 focus-visible:ring-brand/50 disabled:cursor-not-allowed",
              live && "invisible",
            )}
          >
            <Plus className="size-5 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/plus:rotate-90 motion-reduce:transition-none" />
          </motion.button>
          <input
            ref={picker}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(event) => {
              void add(event.target.files ?? []);
              event.target.value = "";
              field.current?.focus({ preventScroll: true });
            }}
          />
        </>
      )}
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
          onPaste={(event) => {
            const files = [...event.clipboardData.files].filter((file) => file.type.startsWith("image/"));
            if (!attach || !files.length) return;
            event.preventDefault();
            void add(files);
          }}
          onKeyDown={(event) => {
            if (event.key === "Backspace" && !text && images.length) {
              event.preventDefault();
              drop(images.at(-1)!.src);
            }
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
