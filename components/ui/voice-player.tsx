"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type PointerEvent,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

export type VoicePlayerFeedback = "play" | "pause" | "speed";

export type VoicePlayerProps = Omit<ComponentProps<"div">, "children"> & {
  src?: string;
  duration?: number;
  waveform?: number[];
  bars?: number;
  speeds?: number[];
  unplayed?: boolean;
  onFeedback?: (event: VoicePlayerFeedback) => void;
};

const SPEEDS = [1, 1.2, 1.5, 2];
const STEP = 2;
const PLAY_EVENT = "voice-player:play";
const SPRING = { type: "spring", stiffness: 520, damping: 28 } as const;

const clock = (seconds: number) => {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

// squeezes any list of peaks into n bars, loudest bar scaled to full height
export const resample = (peaks: number[], n: number) => {
  if (!peaks.length) return [];
  const out = Array.from({ length: n }, (_, i) => {
    const from = Math.floor((i * peaks.length) / n);
    const to = Math.max(from + 1, Math.floor(((i + 1) * peaks.length) / n));
    return Math.max(...peaks.slice(from, to));
  });
  const top = Math.max(...out) || 1;
  return out.map((p) => Math.max(0.1, p / top));
};

// a believable shape for a note without real peaks, the same on server and client
const seeded = (n: number, seed: number) => {
  let s = seed >>> 0 || 1;
  return Array.from({ length: n }, (_, i) => {
    s = (s * 1664525 + 1013904223) >>> 0;
    const swell = 0.55 + 0.45 * Math.sin((Math.PI * (i + 0.5)) / n);
    return Math.round((0.2 + 0.8 * (s / 2 ** 32)) * swell * 100) / 100;
  });
};

export function VoicePlayer({
  src,
  duration = 0,
  waveform,
  bars = 32,
  speeds = SPEEDS,
  unplayed = false,
  onFeedback,
  className,
  ...props
}: VoicePlayerProps) {
  const reduce = useReducedMotion() ?? false;
  const id = useId();
  const audio = useRef<HTMLAudioElement>(null);
  const strokes = useRef<(HTMLSpanElement | null)[]>([]);
  const at = useRef(0);
  // how far the note has ever been heard; bars bloom from dots up to here and stay
  const reach = useRef(unplayed ? 0 : 1);
  const scrubbing = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [started, setStarted] = useState(false);
  const [speed, setSpeed] = useState(speeds[0] ?? 1);
  const [decoded, setDecoded] = useState<{ peaks: number[]; length: number }>();
  const [meta, setMeta] = useState<number>();
  // recorded webm reports an infinite duration, so the given one stands in
  const total = meta ?? decoded?.length ?? duration;

  const peaks = useMemo(
    () => resample(waveform ?? decoded?.peaks ?? seeded(bars, Math.round(duration * 997) + bars), bars),
    [waveform, decoded, bars, duration],
  );

  useEffect(() => {
    if (!src || waveform) return;
    let live = true;
    fetch(src)
      .then((r) => r.arrayBuffer())
      .then((buffer) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(buffer))
      .then((clip) => {
        const data = clip.getChannelData(0);
        const chunk = Math.max(1, Math.floor(data.length / 256));
        const raw = Array.from({ length: Math.ceil(data.length / chunk) }, (_, i) => {
          let max = 0;
          for (let j = i * chunk; j < Math.min(data.length, (i + 1) * chunk); j++) max = Math.max(max, Math.abs(data[j]));
          return max;
        });
        if (live) setDecoded({ peaks: raw, length: clip.duration });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [src, waveform]);

  // drawn straight onto the bars each frame, so playback never re-renders the waveform
  const paint = () => {
    const n = strokes.current.length;
    const ratio = total ? at.current / total : 0;
    reach.current = Math.max(reach.current, ratio);
    const head = ratio * n;
    strokes.current.forEach((el, i) => {
      if (!el) return;
      const grown = Math.min(1, Math.max(0, reach.current * n - i));
      const fill = Math.min(1, Math.max(0, head - i));
      el.style.height = `max(3px, ${(peaks[i] * grown * 100).toFixed(1)}%)`;
      el.style.opacity = String(fill ? 0.4 + 0.6 * fill : grown ? 0.4 : 0.3);
    });
  };
  const paintRef = useRef(paint);
  useLayoutEffect(() => {
    paintRef.current = paint;
    paint();
  });

  const finish = () => {
    audio.current?.pause();
    if (audio.current) audio.current.currentTime = 0;
    at.current = 0;
    reach.current = 1;
    setPlaying(false);
    setStarted(false);
    setElapsed(0);
  };
  const finishRef = useRef(finish);
  useLayoutEffect(() => {
    finishRef.current = finish;
  });

  useEffect(() => {
    if (!playing) return;
    const el = audio.current;
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      at.current = el ? el.currentTime : at.current + ((now - last) / 1000) * speed;
      last = now;
      if (!el && at.current >= total) return finishRef.current();
      paintRef.current();
      setElapsed(Math.floor(at.current));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed, total]);

  // one note plays at a time across the page
  useEffect(() => {
    const stop = (event: Event) => {
      if ((event as CustomEvent<string>).detail === id) return;
      audio.current?.pause();
      setPlaying(false);
    };
    window.addEventListener(PLAY_EVENT, stop);
    return () => window.removeEventListener(PLAY_EVENT, stop);
  }, [id]);

  const toggle = () => {
    if (playing) {
      audio.current?.pause();
      setPlaying(false);
      onFeedback?.("pause");
      return;
    }
    window.dispatchEvent(new CustomEvent(PLAY_EVENT, { detail: id }));
    const el = audio.current;
    if (el) {
      el.playbackRate = speed;
      el.play().catch(() => setPlaying(false));
    }
    setPlaying(true);
    setStarted(true);
    onFeedback?.("play");
  };

  const seek = (seconds: number) => {
    at.current = Math.min(total, Math.max(0, seconds));
    if (audio.current) audio.current.currentTime = at.current;
    setElapsed(Math.floor(at.current));
    setStarted(true);
    paint();
  };

  const ratio = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
  };

  const cycle = () => {
    const next = speeds[(speeds.indexOf(speed) + 1) % speeds.length];
    setSpeed(next);
    if (audio.current) audio.current.playbackRate = next;
    onFeedback?.("speed");
  };

  const blocked = !total && !src;

  return (
    <div
      data-slot="voice-player"
      data-playing={playing || undefined}
      className={cn("flex h-8 w-56 max-w-full items-center gap-2 select-none", className)}
      {...props}
    >
      <motion.button
        type="button"
        onClick={toggle}
        disabled={blocked}
        aria-label={playing ? "Pause voice message" : "Play voice message"}
        whileTap={reduce ? undefined : { scale: 0.8 }}
        transition={SPRING}
        className="-ml-1 grid size-8 shrink-0 cursor-pointer place-items-center rounded-full outline-hidden transition-colors hover:bg-current/10 focus-visible:ring-2 focus-visible:ring-current/40 disabled:cursor-default disabled:opacity-40"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={playing ? "pause" : "play"}
            initial={reduce ? { opacity: 0 } : { scale: 0.4, opacity: 0, filter: "blur(3px)" }}
            animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
            exit={reduce ? { opacity: 0 } : { scale: 0.4, opacity: 0, filter: "blur(3px)" }}
            transition={SPRING}
          >
            {playing ? (
              <Pause className="size-[18px] fill-current" strokeWidth={0} />
            ) : (
              <Play className="size-[18px] translate-x-px fill-current" strokeWidth={0} />
            )}
          </motion.span>
        </AnimatePresence>
      </motion.button>

      <div
        role="slider"
        tabIndex={blocked ? -1 : 0}
        aria-label="Seek"
        aria-valuemin={0}
        aria-valuemax={Math.round(total)}
        aria-valuenow={elapsed}
        aria-valuetext={`${clock(elapsed)} of ${clock(total)}`}
        onPointerDown={(event) => {
          if (blocked) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          scrubbing.current = true;
          seek(ratio(event) * total);
        }}
        onPointerMove={(event) => scrubbing.current && seek(ratio(event) * total)}
        onPointerUp={() => (scrubbing.current = false)}
        onPointerCancel={() => (scrubbing.current = false)}
        onKeyDown={(event) => {
          const to = { ArrowLeft: at.current - STEP, ArrowRight: at.current + STEP, Home: 0, End: total }[event.key];
          if (to === undefined || blocked) return;
          event.preventDefault();
          seek(to);
        }}
        className="flex h-full min-w-0 flex-1 cursor-pointer touch-none items-center gap-[2px] rounded-md outline-hidden focus-visible:ring-2 focus-visible:ring-current/40"
      >
        {peaks.map((peak, i) => (
          <span
            key={i}
            ref={(el) => {
              strokes.current[i] = el;
            }}
            style={{ height: unplayed ? "3px" : `${peak * 100}%` }}
            className="min-w-[2px] flex-1 rounded-full bg-current opacity-30 transition-[height,opacity] duration-500 ease-[cubic-bezier(0.34,1.7,0.5,1)] motion-reduce:transition-none"
          />
        ))}
      </div>

      <span className="shrink-0 text-[11px] font-medium tabular-nums opacity-60">{clock(started ? elapsed : total)}</span>
      <AnimatePresence initial={false}>
        {started && speeds.length > 1 && (
          <motion.button
            key="speed"
            type="button"
            onClick={cycle}
            aria-label={`Playback speed ${speed}×, press to change`}
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5, width: 0 }}
            animate={{ opacity: 1, scale: 1, width: "auto" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5, width: 0 }}
            whileTap={reduce ? undefined : { scale: 0.88 }}
            transition={SPRING}
            className="-mr-1 grid h-5 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-full bg-current/12 px-1.5 text-[10px] font-semibold tabular-nums outline-hidden focus-visible:ring-2 focus-visible:ring-current/40"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={speed}
                initial={reduce ? { opacity: 0 } : { y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={reduce ? { opacity: 0 } : { y: -10, opacity: 0 }}
                transition={SPRING}
               
              >
                {speed}×
              </motion.span>
            </AnimatePresence>
          </motion.button>
        )}
      </AnimatePresence>

      {src && (
        <audio
          ref={audio}
          src={src}
          preload="metadata"
          onLoadedMetadata={(event) => {
            const d = event.currentTarget.duration;
            if (Number.isFinite(d)) setMeta(d);
          }}
          onEnded={finish}
          className="hidden"
        />
      )}
    </div>
  );
}
