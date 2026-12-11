"use client";

import { useEffect, useState } from "react";
import { usePreviewControl } from "@/components/preview/PreviewControls";
import type { ProStatus } from "@/lib/pro-status";

let asked: Promise<boolean> | undefined;

// asked once per page load, and only on pages with sound
export function usePro(enabled = true) {
  const [pro, setPro] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    asked ??= fetch("/api/pro")
      .then((res) => res.json() as Promise<{ status: ProStatus }>)
      .then(({ status }) => status === "yes")
      .catch(() => false);
    void asked.then(setPro);
  }, [enabled]);
  return pro;
}

// sound is a pro feature: off by default, on for pro users who can copy it
export function useSoundPreview(enabled = true) {
  const pro = usePro(enabled);
  const [value, setValue] = usePreviewControl("sound", pro ? "on" : "off");
  return { on: value === "on", pro, setOn: (on: boolean) => setValue(on ? "on" : "off") };
}

export const soundWiring = (tag: string, sounds: Record<string, string>) =>
  `import { playSound, SOUNDS } from "@/lib/sound"

const SOUND = {
${Object.entries(sounds).map(([event, name]) => `  ${event}: "${name}",`).join("\n")}
} as const

<${tag} onFeedback={(event) => playSound(SOUNDS[SOUND[event]])} />`;
