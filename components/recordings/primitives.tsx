"use client";

import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, type ButtonStatus } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import Player, { type Cursor, type RecordingProps, type Script } from "./Player";

const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;

function Settings() {
  const [status, setStatus] = useState<ButtonStatus>("idle");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const save = () => {
    setStatus("loading");
    timers.current.push(setTimeout(() => setStatus("success"), 1100));
  };

  return (
    <Card className="flex w-full flex-col gap-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <CardTitle>Notifications</CardTitle>
          <CardDescription>Choose what reaches you.</CardDescription>
        </div>
        <Badge tone="brand" dot>
          3 new
        </Badge>
      </div>

      <label className="flex items-center justify-between text-sm font-medium">
        Push alerts
        <Switch data-rec="push" />
      </label>

      <label className="flex items-center gap-2.5 text-sm font-medium">
        <Checkbox data-rec="digest" />
        Weekly digest
      </label>

      <Slider aria-label="Volume" defaultValue={30} ticks={28} formatValue={(n) => `${n}%`} />

      <Button data-rec="save" status={status} onClick={save} className="self-end">
        Save
      </Button>
    </Card>
  );
}

// the stage is inert, so the slider is driven through the events react listens to
async function slide(cursor: Cursor, to: number) {
  const input = cursor.find("[data-slot=slider] input") as HTMLInputElement;
  const track = input.parentElement!;
  const from = Number(input.value);
  const steps = 14;
  for (let i = 1; i <= steps; i++) {
    setValue.call(input, String(Math.round(from + ((to - from) * i) / steps)));
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await cursor.wait(45);
  }
  track.dispatchEvent(new PointerEvent("pointerleave"));
}

const script: Script = async (cursor) => {
  await cursor.wait(500);
  await cursor.click("[data-rec=push]");
  await cursor.wait(450);
  await cursor.click("[data-rec=digest]");
  await cursor.wait(450);
  const track = cursor.find("[data-slot=slider]");
  await cursor.move({ x: 0.36, y: 0.63 }, { track });
  await Promise.all([cursor.move({ x: 0.66, y: 0.63 }, { track, duration: 700 }), slide(cursor, 72)]);
  await cursor.wait(400);
  await cursor.click("[data-rec=save]");
  await cursor.wait(2600);
};

export default function PrimitivesRecording(props: RecordingProps) {
  return (
    <Player width={420} height={330} script={script} {...props}>
      <div className="flex h-full items-center justify-center px-6">
        <Settings />
      </div>
    </Player>
  );
}
