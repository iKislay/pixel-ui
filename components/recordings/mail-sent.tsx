"use client";

import { MailSent } from "@/components/ui/mail-sent";
import Player, { type RecordingProps, type Script } from "./Player";

const script: Script = async (cursor) => {
  await cursor.wait(3200);
};

export default function MailSentRecording(props: RecordingProps) {
  return (
    <Player script={script} showCursor={false} {...props}>
      <div className="flex h-full items-center justify-center">
        <MailSent className="size-28" />
      </div>
    </Player>
  );
}
