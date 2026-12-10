"use client";

import { useEffect, useState } from "react";
import { DotGlobe, type DotGlobeAnimation } from "@/components/ui/dot-globe";
import Player, { type RecordingProps, type Script } from "./Player";

const STEPS: [DotGlobeAnimation, string][] = [
  ["think", "Thinking"],
  ["search", "Searching"],
  ["read", "Reading a file"],
  ["parallel", "Running tools in parallel"],
];

function Cycle() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 2600);
    return () => clearInterval(id);
  }, []);

  const [animation, label] = STEPS[step];
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 text-foreground">
      <DotGlobe animation={animation} label={label} />
      <span className="text-sm text-muted-foreground">{label}</span>
    </div>
  );
}

const script: Script = async (cursor) => {
  await cursor.wait(STEPS.length * 2600);
};

export default function DotGlobeRecording(props: RecordingProps) {
  return (
    <Player width={360} height={300} script={script} showCursor={false} {...props}>
      <Cycle />
    </Player>
  );
}
