"use client";

import { BrailleHills } from "@/components/ui/braille-hills";
import { Button } from "@/components/ui/button";
import { DitherTide } from "@/components/ui/dither-tide";
import { FilmGrain } from "@/components/ui/film-grain";
import { LedgerTerrain } from "@/components/ui/ledger-terrain";
import { RisingGlow } from "@/components/ui/rising-glow";
import { DEMO_GLOW } from "@/lib/demo-content";
import Player, { type RecordingProps, type Script } from "./Player";

const still: Script = async (cursor) => {
  await cursor.wait(8000);
};

export function Ledger(props: RecordingProps) {
  return (
    <Player script={still} showCursor={false} {...props}>
      <LedgerTerrain className="absolute inset-0" />
    </Player>
  );
}

export function Braille(props: RecordingProps) {
  return (
    <Player script={still} showCursor={false} {...props}>
      <BrailleHills className="absolute inset-0" />
    </Player>
  );
}

export function Grain(props: RecordingProps) {
  return (
    <Player script={still} showCursor={false} {...props}>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-linear-to-br from-amber-100 via-rose-100 to-sky-200 dark:from-slate-900 dark:via-indigo-950 dark:to-rose-950">
        <p className="font-serif text-3xl italic">Midnight at the Odeon</p>
        <Button size="sm">Get tickets</Button>
        <FilmGrain opacity={0.35} />
      </div>
    </Player>
  );
}

// the tide listens on window, so pointer moves tracked on its canvas bubble up to it
const bend: Script = async (cursor) => {
  const tide = cursor.find("[data-slot=dither-tide]");
  await cursor.move({ x: 0.3, y: 0.4 }, { track: tide, duration: 1600 });
  await cursor.move({ x: 0.68, y: 0.58 }, { track: tide, duration: 2200 });
  await cursor.move({ x: 0.45, y: 0.3 }, { track: tide, duration: 1800 });
  await cursor.wait(800);
};

export function Tide(props: RecordingProps) {
  return (
    <Player script={bend} {...props}>
      <DitherTide className="absolute inset-0" />
    </Player>
  );
}

const rise: Script = async (cursor) => {
  const glow = cursor.find("[data-slot=rising-glow]");
  const wheel = (deltaY: number) => glow.dispatchEvent(new WheelEvent("wheel", { deltaY, bubbles: true, cancelable: true }));
  await cursor.wait(2200);
  await cursor.move({ x: 0.5, y: 0.55 }, { duration: 900 });
  for (let i = 0; i < 24; i++) {
    wheel(90);
    await cursor.wait(60);
  }
  await cursor.wait(1600);
  for (let i = 0; i < 24; i++) {
    wheel(-90);
    await cursor.wait(60);
  }
  await cursor.wait(1400);
};

export function Glow(props: RecordingProps) {
  return (
    <Player width={480} height={360} script={rise} {...props}>
      <RisingGlow {...DEMO_GLOW} className="h-full w-full" />
    </Player>
  );
}
