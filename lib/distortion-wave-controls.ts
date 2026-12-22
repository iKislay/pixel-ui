"use client";

import type { WaveStyleInput, WaveType } from "distortion-waves";
import { usePropValues } from "@/components/preview/PreviewControls";

const RESOLUTION: Record<string, number | undefined> = { display: undefined, "1x": 1, "0.5x": 0.5 };

// merges the sidebar's touched values over a scene's own type and palette; every other number is a waveStyle key
export function useWaveControls(own: { type?: WaveType; palette?: string }) {
  const { type, palette, live = "on", capture = "picture", resolution = "display", reducedMotion = "system", scrub, progress = 0.4, ...style } = usePropValues();

  return {
    type: (type as WaveType | undefined) ?? own.type,
    palette: (palette as string | undefined) ?? own.palette,
    waveStyle: style as WaveStyleInput,
    live: live === "on" ? true : live === "off" ? false : ("animations" as const),
    capture: capture === "picture",
    resolution: RESOLUTION[String(resolution)],
    reducedMotion: reducedMotion as "system" | "always" | "never",
    scrub: scrub === true ? Number(progress) : null,
  };
}
