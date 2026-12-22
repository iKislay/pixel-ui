"use client";

import { Packer } from "@/components/ui/packer";
import Player, { type RecordingProps, type Script } from "./Player";

const script: Script = async (cursor) => {
  await cursor.wait(7400);
};

export default function PackerRecording(props: RecordingProps) {
  return (
    <Player script={script} showCursor={false} {...props}>
      <div className="flex h-full items-center justify-center">
        <Packer className="w-72" />
      </div>
    </Player>
  );
}
