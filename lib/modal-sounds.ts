"use client";

import { usePreviewControl } from "@/components/preview/PreviewControls";
import { play } from "@/components/studio/sound";

export const CLICK_SOUNDS = ["click", "tap", "pop", "bubble", "press", "tick"];

// events with a meaning of their own keep their sound; plain presses use the picked click
const SOUND_FOR: Record<string, string> = {
  copy: "copy",
  close: "close",
  remove: "delete",
  sent: "success",
  claimed: "success",
  join: "pop",
  error: "error",
};

export function useModalSounds() {
  const [on] = usePreviewControl("sounds", "on");
  const [click] = usePreviewControl("clickSound", CLICK_SOUNDS[0]);
  return (event: string) => {
    if (on === "on") play(SOUND_FOR[event] ?? click);
  };
}
