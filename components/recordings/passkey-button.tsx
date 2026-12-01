"use client";

import { PasskeyButton } from "@/components/ui/passkey-button";
import Player, { type RecordingProps, type Script } from "./Player";

const pass = () => new Promise((resolve) => setTimeout(resolve, 1800));

const fail = () =>
  new Promise((_, reject) =>
    setTimeout(() => reject(new Error("No passkey found on this device.")), 1600),
  );

const script: Script = async (cursor) => {
  const ok = cursor.find("[data-take=pass] button");
  const bad = cursor.find("[data-take=fail] button");
  await cursor.wait(700);
  await cursor.click(ok, ok);
  await cursor.wait(3200);
  await cursor.click(bad, bad);
  await cursor.wait(3000);
};

export default function PasskeyButtonRecording(props: RecordingProps) {
  return (
    <Player width={400} height={260} script={script} {...props}>
      <div className="flex h-full flex-col items-center justify-center gap-5">
        <div data-take="pass">
          <PasskeyButton onVerify={pass} variant="primary" size="lg" />
        </div>
        <div data-take="fail">
          <PasskeyButton onVerify={fail} variant="outline" />
        </div>
      </div>
    </Player>
  );
}
