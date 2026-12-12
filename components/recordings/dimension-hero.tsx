"use client";

import { DimensionHero } from "@/components/ui/dimension-hero";
import { DEMO_HERO } from "@/lib/demo-content";
import Player, { type RecordingProps, type Script } from "./Player";

const script: Script = async (cursor) => {
  const hero = cursor.find("[data-slot=dimension-hero]");
  const scroll = (deltaY: number) => hero.dispatchEvent(new WheelEvent("wheel", { deltaY, bubbles: true, cancelable: true }));
  await cursor.wait(3600);
  await cursor.move({ x: 0.5, y: 0.5 }, { track: hero, duration: 900 });
  scroll(100);
  await cursor.wait(1400);
  await cursor.move({ x: 0.22, y: 0.25 }, { track: hero, duration: 1200 });
  await cursor.wait(900);
  await cursor.move({ x: 0.8, y: 0.35 }, { track: hero, duration: 1400 });
  await cursor.wait(900);
  for (let i = 0; i < 4; i++) {
    scroll(-100);
    await cursor.wait(120);
  }
  await cursor.wait(1600);
};

export default function DimensionHeroRecording(props: RecordingProps) {
  return (
    <Player width={420} height={320} script={script} {...props}>
      <DimensionHero {...DEMO_HERO} className="h-full w-full" />
    </Player>
  );
}
