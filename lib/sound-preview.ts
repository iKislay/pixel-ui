"use client";

import { useEffect, useState } from "react";
import { usePreviewControl } from "@/components/preview/PreviewControls";
import { play } from "@/components/studio/sound";
import { components } from "@/lib/components";
import type { ProStatus } from "@/lib/pro-status";

let asked: Promise<boolean> | undefined;

// undefined until answered; asked once per page load, and only on pages with sound or pro source
export function usePro(enabled = true) {
  const [pro, setPro] = useState<boolean>();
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

// the onFeedback a demo passes: plays the component's library sound for each event while sound is on
export function useFeedbackSound(href: string) {
  const { on } = useSoundPreview();
  const sounds = components.find((c) => c.href === href)?.sound;
  return on && sounds ? (event: string) => play(sounds[event]) : undefined;
}

export const soundWiring = (tag: string, sounds: Record<string, string>) =>
  `import { playSound, SOUNDS } from "@/lib/pixel/sound"

const SOUND = {
${Object.entries(sounds).map(([event, name]) => `  ${event}: "${name}",`).join("\n")}
} as const

<${tag} onFeedback={(event) => playSound(SOUNDS[SOUND[event]])} />`;
