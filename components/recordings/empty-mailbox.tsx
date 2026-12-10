"use client";

import { EmptyMailbox } from "@/components/ui/empty-mailbox";
import Player, { type RecordingProps, type Script } from "./Player";

const script: Script = async (cursor) => {
  await cursor.wait(3200);
};

export default function EmptyMailboxRecording(props: RecordingProps) {
  return (
    <Player script={script} showCursor={false} {...props}>
      <div className="flex h-full items-center justify-center">
        <EmptyMailbox className="size-28" />
      </div>
    </Player>
  );
}
