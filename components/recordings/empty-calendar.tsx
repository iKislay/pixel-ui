"use client";

import { EmptyCalendar } from "@/components/ui/empty-calendar";
import Player, { type RecordingProps, type Script } from "./Player";

const script: Script = async (cursor) => {
  await cursor.wait(3200);
};

export default function EmptyCalendarRecording(props: RecordingProps) {
  return (
    <Player script={script} showCursor={false} {...props}>
      <div className="flex h-full items-center justify-center">
        <EmptyCalendar className="size-28" />
      </div>
    </Player>
  );
}
