import { SOUNDS, playSound } from "@pro/sound";

export const SOUND_NAMES = Object.keys(SOUNDS);

export function play(name?: string) {
  if (name && name in SOUNDS) playSound(SOUNDS[name]);
}
