"use client";

import { LittleWorld, type LittleWorldScene } from "@/components/ui/little-world";
import Player, { type RecordingProps, type Script } from "./Player";

const script: Script = async (cursor) => {
  await cursor.wait(6000);
};

const recording = (scene: LittleWorldScene) =>
  function LittleWorldRecording(props: RecordingProps) {
    return (
      <Player script={script} showCursor={false} {...props}>
        <LittleWorld scene={scene} className="aspect-auto size-full rounded-none" />
      </Player>
    );
  };

export const LaunchSite = recording("launch");
export const Lighthouse = recording("lighthouse");
export const MountainRailway = recording("railway");
export const Funfair = recording("funfair");
export const Drawbridge = recording("drawbridge");
