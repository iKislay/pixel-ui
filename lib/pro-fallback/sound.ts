// stands in for pro/lib/sound when the private pro repo is not checked out
export const SOUNDS: Record<string, unknown> = {};

export function playSound(sound: unknown, volume?: number): void {
  void sound;
  void volume;
}
