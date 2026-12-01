"use client";

import { useEffect, useRef, useState } from "react";
import { VoiceBar, type VoiceBarState } from "@/components/ui/voice-bar";
import Player, { type RecordingProps, type Script } from "./Player";

const QUESTION = "What should I pack for a weekend in Lisbon?";
const REPLY = "Light layers, comfy shoes for the hills, and a jacket for the evening breeze.";

// no microphone in a recording, so the bar plays the conversation on its simulated voice
function Conversation() {
  const [state, setState] = useState<VoiceBarState>("idle");
  const [transcript, setTranscript] = useState("");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const at = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
  const say = (text: string, start: number, step: number) => {
    const words = text.split(" ");
    words.forEach((_, i) => at(start + i * step, () => setTranscript(words.slice(0, i + 1).join(" "))));
    return start + words.length * step;
  };

  const start = () => {
    const heard = say(QUESTION, 900, 280);
    at(heard + 700, () => {
      setTranscript("");
      setState("thinking");
    });
    at(heard + 2500, () => setState("speaking"));
    const spoken = say(REPLY, heard + 2700, 240);
    at(spoken + 1600, () => {
      setTranscript("");
      setState("idle");
    });
  };

  return (
    <VoiceBar
      state={state}
      onStateChange={setState}
      transcript={transcript}
      onVoiceStart={start}
      className="w-full"
    />
  );
}

const script: Script = async (cursor) => {
  await cursor.wait(900);
  await cursor.click("[data-slot=voice-bar] button[aria-label='Start voice mode']");
  await cursor.move({ x: 0.7, y: 0.85 });
  await cursor.wait(11000);
};

export default function VoiceBarRecording(props: RecordingProps) {
  return (
    <Player width={460} height={240} script={script} {...props}>
      <div className="flex h-full items-center justify-center px-6">
        <Conversation />
      </div>
    </Player>
  );
}
