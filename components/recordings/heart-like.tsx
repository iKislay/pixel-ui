"use client";

import { HeartLike } from "@/components/ui/heart-like";
import Player, { type RecordingProps, type Script } from "./Player";

const VARIANTS = ["liquid", "ember", "glitch", "burst"] as const;

const script: Script = async (cursor) => {
  await cursor.wait(400);
  for (const variant of VARIANTS) {
    await cursor.click(`[data-variant=${variant}]`);
    await cursor.wait(2500);
  }
  await cursor.move({ x: 0.5, y: 0.86 });
  await cursor.wait(900);
  for (const variant of VARIANTS) {
    await cursor.click(`[data-variant=${variant}]`);
    await cursor.wait(2500);
  }
};

export default function HeartLikeRecording(props: RecordingProps) {
  return (
    <Player width={400} height={260} script={script} {...props}>
      <div className="flex h-full items-center justify-center gap-4">
        {VARIANTS.map((variant) => (
          <HeartLike key={variant} variant={variant} className="size-20" />
        ))}
      </div>
    </Player>
  );
}
