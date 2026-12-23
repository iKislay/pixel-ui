"use client";

import { Carrier } from "@/components/ui/carrier";
import Player, { type RecordingProps, type Script } from "./Player";

// the draft-in and the first launch play out before the cursor turns the ship to follow the landing
const script: Script = async (cursor) => {
  const root = cursor.find("[data-slot=carrier]");
  await cursor.wait(5600);
  await cursor.click({ x: 0.66, y: 0.56 }, root);
  await cursor.move({ x: 0.36, y: 0.5 }, { track: root, duration: 1400 });
  root.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerType: "mouse" }));
  await cursor.wait(5200);
};

export default function CarrierRecording(props: RecordingProps) {
  return (
    <Player width={480} height={300} script={script} {...props}>
      <div className="flex h-full items-center justify-center p-3">
        <Carrier className="w-full" />
      </div>
    </Player>
  );
}
