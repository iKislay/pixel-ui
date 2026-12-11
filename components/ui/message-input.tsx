"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type MouseEvent } from "react";
import { animate, AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUp, Mic, MicOff, Plus, X } from "lucide-react";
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
const LIVE = 56;
const VB_W = 200;
const VB_H = 28;
const MID = VB_H / 2;

const thickness = (levels: number[], i: number) => Math.max(0.7, levels[i] * 12) * Math.min(1, (i + 1) / 8);

// your voice as one ribbon, oldest on the left tapering to a point, newest at the pen tip on the right
const ribbon = (levels: number[]) => {
  if (levels.length < 2) return "";
  const step = VB_W / (LIVE - 1);
  const x = (i: number) => VB_W - (levels.length - 1 - i) * step;
  const edge = (sign: number, order: number[]) => {
    const pts = order.map((i) => [x(i), MID + sign * thickness(levels, i)] as const);
    let d = "";
    for (let k = 1; k < pts.length - 1; k++) {
      const [mx, my] = [(pts[k][0] + pts[k + 1][0]) / 2, (pts[k][1] + pts[k + 1][1]) / 2];
      d += `Q${pts[k][0].toFixed(1)} ${pts[k][1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
    }
    const [lx, ly] = pts[pts.length - 1];
    return { start: pts[0], d: d + `L${lx.toFixed(1)} ${ly.toFixed(1)}` };
  };
  const forward = levels.map((_, i) => i);
  const top = edge(-1, forward);
  const bottom = edge(1, forward.toReversed());
  return `M${top.start[0].toFixed(1)} ${MID}L${top.start[0].toFixed(1)} ${top.start[1].toFixed(1)}${top.d}L${bottom.start[0].toFixed(1)} ${bottom.start[1].toFixed(1)}${bottom.d}Z`;
};

type Grain = { sx: number; sy: number; cx: number; cy: number; ex: number; ey: number; delay: number; fly: number; rgb: string; alpha: number };

const CELL = 3;
const PAD = 72;
const bez = (a: number, c: number, b: number, t: number) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * c + t * t * b;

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
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const form = useRef<HTMLFormElement>(null);
  const strip = useRef<SVGSVGElement>(null);
  const warp = useRef<SVGFEDisplacementMapElement>(null);
  const bin = useRef<HTMLButtonElement>(null);
  const lid = useRef<SVGGElement>(null);
  const sendButton = useRef<HTMLButtonElement>(null);
  const leaving = useRef<"send" | "discard" | null>(null);
  const dust = useRef<HTMLCanvasElement>(null);
  const [shattering, setShattering] = useState(0);
  const [ring, setRing] = useState(0);
  const level = live && live !== "denied" ? (live.levels.at(-1) ?? 0) : 0;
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
      }, 60);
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
    // eslint-disable-next-line react-hooks/purity -- stop only runs from handlers; the exit variants reading leaving fool the compiler
    const duration = (performance.now() - s.t0) / 1000;
    s.recorder.onstop = () => {
      s.stream.getTracks().forEach((t) => t.stop());
      void s.ctx.close();
      if (!keep) return;
      const blob = new Blob(s.chunks, { type: s.recorder.mimeType });
      onVoice?.({ blob, src: URL.createObjectURL(blob), duration, waveform: s.levels.length ? s.levels : [0] });
    };
    s.recorder.stop();
    leaving.current = keep ? "send" : "discard";
    if (!reduce && keep) whoosh();
    else if (!reduce) scatter(s.levels.slice(-LIVE));
    setLive(null);
    setTimeout(() => field.current?.focus({ preventScroll: true }));
  };

  // the ribbon wobbles through a displacement wave while it is pulled taut into the send button
  const whoosh = () => {
    if (strip.current)
      animate(strip.current, { scaleY: [1, 0.08, 0.08], scaleX: [1, 1, 0] }, { duration: 0.5, times: [0, 0.4, 1], ease: [0.6, 0, 0.4, 1] });
    animate(0, 1, {
      duration: 0.5,
      ease: "easeOut",
      onUpdate: (t) => warp.current?.setAttribute("scale", String(Math.sin(t * Math.PI) * 18)),
    });
    if (sendButton.current) animate(sendButton.current, { scale: [1, 0.8, 1.12, 1] }, { duration: 0.5, delay: 0.25, ease: "easeOut" });
    setRing((n) => n + 1);
  };

  // the ribbon shatters into pixels on a 3px grid; each flies one curve into the open bin, drawn on a canvas so it stays smooth
  const scatter = (levels: number[]) => {
    const box = strip.current?.getBoundingClientRect();
    const can = bin.current?.getBoundingClientRect();
    const root = form.current?.getBoundingClientRect();
    const canvas = dust.current;
    const ctx = canvas?.getContext("2d");
    if (!box || !can || !root || !canvas || !ctx || levels.length < 2) return;
    strip.current!.style.opacity = "0";
    const dpr = window.devicePixelRatio || 1;
    const w = root.width + PAD * 2;
    const h = root.height + PAD * 2;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const ink = getComputedStyle(form.current!).color;
    const sx = box.width / VB_W;
    const sy = box.height / VB_H;
    const step = VB_W / (LIVE - 1);
    const cx = can.left + can.width / 2 - root.left + PAD;
    const cy = can.top + can.height / 2 - root.top + PAD;
    // the bin icon is 18px in a 24 unit box, so its rim sits 4.5px above the centre and its body is 12px wide
    const rim = cy - 4.5;
    const left = box.left - root.left + PAD;
    const mid = box.top - root.top + PAD + MID * sy;
    let grains: Grain[] = [];
    levels.forEach((_, i) => {
      const x = left + (VB_W - (levels.length - 1 - i) * step) * sx;
      const half = thickness(levels, i) * sy;
      const along = (x - left) / box.width;
      for (let off = -half; off <= half; off += CELL) {
        const y = mid + off;
        const ex = cx + (Math.random() - 0.5) * 8;
        grains.push({
          sx: x,
          sy: y,
          cx: x + (Math.random() - 0.35) * 56,
          cy: Math.min(y, rim) - 40 - Math.random() * 50,
          ex,
          ey: rim + 7,
          delay: 0,
          fly: 0.55 + Math.random() * 0.2,
          rgb: along > 0.86 ? "rgb(239 68 68)" : ink,
          alpha: along > 0.86 ? 1 : 0.3 + along * 0.55,
        });
      }
    });
    if (grains.length > 160) grains = grains.filter((_, k) => k % Math.ceil(grains.length / 160) === 0);
    const far = Math.max(...grains.map((g) => g.sx - cx), 1);
    for (const g of grains) g.delay = ((g.sx - cx) / far) * 0.32 + Math.random() * 0.05;
    const snap = (v: number) => Math.round(v / CELL) * CELL;
    const hidden = (x: number, y: number) => y > rim + 1 && Math.abs(x - cx) < 6.5;
    const plot = (x: number, y: number, rgb: string, a: number) => {
      const px = snap(x);
      const py = snap(y);
      if (hidden(px, py) || a <= 0) return;
      ctx.globalAlpha = a;
      ctx.fillStyle = rgb;
      ctx.fillRect(px - 1.25, py - 1.25, 2.5, 2.5);
    };
    form.current!.querySelectorAll<HTMLElement>("[data-fade]").forEach((el) => animate(el, { opacity: 0, filter: "blur(4px)" }, { duration: 0.15 }));
    if (lid.current) animate(lid.current, { rotate: [0, 50, 50, -8, 0], y: [0, -2.5, -2.5, 0, 0] }, { duration: 1.5, times: [0, 0.08, 0.84, 0.93, 1] });
    animate(bin.current!, { rotate: [0, 0, -12, 9, -5, 0], scale: [1, 1.08, 1.08, 0.94, 1.02, 1], color: "rgb(239 68 68)" }, { duration: 1.7, times: [0, 0.08, 0.84, 0.9, 0.95, 1] });
    const id = Date.now();
    setShattering(id);
    const t0 = performance.now();
    const frame = (now: number) => {
      const t = (now - t0) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      let alive = false;
      for (const g of grains) {
        const tl = t - g.delay;
        if (tl < 0) {
          alive = true;
          plot(g.sx, g.sy, g.rgb, g.alpha);
          continue;
        }
        if (tl >= g.fly) continue;
        alive = true;
        const k = 1 - Math.pow(1 - tl / g.fly, 3);
        const k2 = Math.max(0, k - 0.12);
        plot(bez(g.sx, g.cx, g.ex, k2), bez(g.sy, g.cy, g.ey, k2), g.rgb, g.alpha * 0.4);
        plot(bez(g.sx, g.cx, g.ex, k), bez(g.sy, g.cy, g.ey, k), g.rgb, Math.min(1, g.alpha + 0.25));
      }
      ctx.globalAlpha = 1;
      if (alive) requestAnimationFrame(frame);
      else setTimeout(() => setShattering((n) => (n === id ? 0 : n)), 350);
    };
    requestAnimationFrame(frame);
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
      ref={form}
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
            exit="leave"
            variants={{
              leave: () =>
                reduce
                  ? { opacity: 0 }
                  : leaving.current === "discard"
                    ? { opacity: 0, transition: { delay: 1.65, duration: 0.18 } }
                    : leaving.current === "send"
                      ? { opacity: [1, 1, 0], transition: { duration: 0.5, times: [0, 0.75, 1] } }
                      : { opacity: 0, x: -16, filter: "blur(4px)" },
            }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-y-1.5 right-12 left-1.5 z-10 flex items-center gap-2"
          >
            {live === "denied" ? (
              <p role="alert" className="flex items-center gap-2 pl-2.5 text-[13px] text-foreground/55">
                <MicOff className="size-4" /> Allow the microphone to record
              </p>
            ) : (
              <>
                <motion.button
                  ref={bin}
                  type="button"
                  aria-label="Discard recording"
                  onClick={(event) => {
                    event.stopPropagation();
                    stop(false);
                  }}
                  initial="rest"
                  whileHover="peek"
                  className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-foreground/45 outline-hidden transition-[color,background-color] hover:bg-foreground/[0.06] hover:text-red-500 focus-visible:ring-2 focus-visible:ring-brand/50 motion-reduce:transition-none"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-[18px] overflow-visible">
                    {/* the lid flips open before the first pixel lands and shuts after the last */}
                    <motion.g
                      ref={lid}
                      style={{ originX: 1, originY: 1 }}
                      variants={{
                        rest: { rotate: 0, y: 0 },
                        peek: { rotate: 18, y: -1, transition: { type: "spring", stiffness: 500, damping: 18 } },
                      }}
                    >
                      <path d="M3 6h18" />
                      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
                    </motion.g>
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                    <path d="M10 11v6M14 11v6" />
                  </svg>
                </motion.button>
                <motion.span
                  data-fade
                  role="timer"
                  aria-label="Recording"
                  className="relative flex h-5 shrink-0 overflow-hidden text-[13px] font-medium text-foreground/70 tabular-nums"
                >
                  {Math.floor(live.secs / 60)}:
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={Math.floor(live.secs)}
                      initial={reduce ? { opacity: 0 } : { y: 10, opacity: 0, filter: "blur(2px)" }}
                      animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                      exit={reduce ? { opacity: 0 } : { y: -10, opacity: 0, filter: "blur(2px)" }}
                      transition={{ type: "spring", stiffness: 500, damping: 32 }}
                    >
                      {String(Math.floor(live.secs % 60)).padStart(2, "0")}
                    </motion.span>
                  </AnimatePresence>
                </motion.span>
                <motion.svg
                  ref={strip}
                  aria-hidden
                  viewBox={`0 0 ${VB_W} ${VB_H}`}
                  preserveAspectRatio="none"
                  style={{ originX: 1 }}
                  className="h-7 min-w-0 flex-1 overflow-visible text-foreground"
                >
                  <defs>
                    <linearGradient id={`${uid}-ink`} gradientUnits="userSpaceOnUse" x1="0" x2={VB_W}>
                      <stop offset="0" stopColor="currentColor" stopOpacity="0" />
                      <stop offset="0.3" stopColor="currentColor" stopOpacity="0.28" />
                      <stop offset="0.8" stopColor="currentColor" stopOpacity="0.6" />
                      <stop offset="1" stopColor="rgb(239 68 68)" />
                    </linearGradient>
                    <filter id={`${uid}-warp`} x="-10%" y="-200%" width="120%" height="500%">
                      <feTurbulence type="fractalNoise" baseFrequency="0.035 0.4" numOctaves={2} seed={3} />
                      <feDisplacementMap ref={warp} in="SourceGraphic" scale={0} xChannelSelector="R" yChannelSelector="G" />
                    </filter>
                  </defs>
                  <path d={ribbon(live.levels)} fill={`url(#${uid}-ink)`} filter={`url(#${uid}-warp)`} />
                </motion.svg>
                {/* the pen tip the ribbon flows out of, breathing with your voice */}
                <motion.span
                  data-fade
                  aria-hidden
                  className="relative -ml-1.5 grid size-2.5 shrink-0 place-items-center"
                >
                  <span className="absolute inset-0 rounded-full bg-red-500/40 motion-safe:animate-ping" />
                  <span
                    style={{ scale: 1 + level * 0.6 }}
                    className="size-2.5 rounded-full bg-red-500 shadow-[0_0_10px_2px_rgb(239_68_68/0.5)] transition-[scale] duration-100"
                  />
                </motion.span>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <canvas ref={dust} aria-hidden className="pointer-events-none absolute -top-[72px] -left-[72px] z-20" />
      {/* a glow behind the send button that swells with your voice, and a ring that ripples out on send */}
      <AnimatePresence>
        {recording && !reduce && (
          <motion.span
            key="halo"
            aria-hidden
            className="pointer-events-none absolute right-1.5 bottom-1.5 size-9 rounded-full bg-brand/30"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1.1 + level * 0.6, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 16 }}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {!!ring && (
          <span key={ring} aria-hidden className="pointer-events-none absolute right-1.5 bottom-1.5 size-9">
            {[0, 0.1].map((delay) => (
              <motion.span
                key={delay}
                className="absolute inset-0 rounded-full border-2 border-brand"
                initial={{ scale: 1, opacity: 0 }}
                animate={{ scale: [1, 2.6], opacity: [0, 0.55, 0] }}
                transition={{ duration: 0.7, delay: 0.3 + delay, ease: "easeOut" }}
                onAnimationComplete={() => delay && setRing((n) => (n === ring ? 0 : n))}
              />
            ))}
          </span>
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
              live ? "invisible" : shattering ? "opacity-0" : "transition-[color,background-color,opacity]",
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
      {emoji && <EmojiPicker disabled={disabled} onSelect={insert} className={cn("size-9 [&_svg]:size-5", live ? "invisible" : shattering ? "opacity-0" : "transition-opacity duration-300")} />}
      {/* stays focusable but faded while the pixels fall, then fades back once the bin shuts */}
      <div className={cn("relative min-w-0 flex-1 self-center", live ? "invisible" : shattering ? "opacity-0" : "transition-opacity duration-300")}>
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
        ref={sendButton}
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
