"use client";

import { Carrier } from "@/components/ui/carrier";
import Player, { type RecordingProps, type Script } from "./Player";

const script: Script = async (cursor) => {
  await cursor.wait(6000);
};

export default function CarrierRecording(props: RecordingProps) {
  return (
    <Player script={script} showCursor={false} {...props}>
      <div className="flex h-full items-center justify-center p-4">
        <Carrier className="w-full" />
      </div>
    </Player>
  );
}
