"use client";

import * as React from "react";
import { Brain, Feather, Sparkles, Zap } from "lucide-react";
import { AiPromptBox, type PromptModel } from "@/components/ui/ai-prompt-box";
import { useVoiceAudio, type VoiceBarState } from "@/components/ui/voice-bar";

const MODELS: PromptModel[] = [
  { id: "nova", name: "Nova", provider: "Frontier", icon: <Sparkles className="size-4" />, description: "Best for hard, open-ended work", speed: 3, intelligence: 5 },
  { id: "nova-mini", name: "Nova Mini", provider: "Frontier", icon: <Zap className="size-4" />, description: "Quick answers at a lower cost", speed: 5, intelligence: 3 },
  { id: "sage", name: "Sage", provider: "Reasoning", icon: <Brain className="size-4" />, description: "Thinks step by step before replying", speed: 2, intelligence: 5 },
  { id: "quill", name: "Quill", provider: "Writing", icon: <Feather className="size-4" />, description: "Tuned for drafting and editing prose", speed: 4, intelligence: 4 },
];

const QUESTION = "What should I pack for a weekend in Lisbon?";
const REPLY = "Light layers, comfy shoes for the hills, and a jacket for the evening breeze.";

export default function Demo() {
  const [state, setState] = React.useState<VoiceBarState>("idle");
  const [transcript, setTranscript] = React.useState("");
  const [stream, setStream] = React.useState<MediaStream | null>(null);
  const audio = useVoiceAudio(stream);
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([]);
  const session = React.useRef(0);

  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  React.useEffect(() => clear, []);
  React.useEffect(() => () => stream?.getTracks().forEach((t) => t.stop()), [stream]);

  const at = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
  const streamWords = (text: string, start: number, step: number) => {
    const words = text.split(" ");
    words.forEach((_, i) => at(start + i * step, () => setTranscript(words.slice(0, i + 1).join(" "))));
    return start + words.length * step;
  };

  const stop = () => {
    session.current++;
    clear();
    setTranscript("");
    setStream(null);
  };

  const startVoice = () => {
    clear();
    setTranscript("");
    const id = ++session.current;
    // a denied mic still plays the scripted conversation on a simulated voice
    navigator.mediaDevices
      ?.getUserMedia({ audio: true })
      .then((s) => (id === session.current ? setStream(s) : s.getTracks().forEach((t) => t.stop())))
      .catch(() => {});
    const heard = streamWords(QUESTION, 900, 280);
    at(heard + 700, () => {
      setTranscript("");
      setState("thinking");
    });
    at(heard + 2500, () => setState("speaking"));
    const spoken = streamWords(REPLY, heard + 2700, 240);
    at(spoken + 1600, () => {
      setState("idle");
      stop();
    });
  };

  return (
    <div className="relative flex h-full min-h-[500px] items-center justify-center px-4">
      <div className="flex w-full max-w-[560px] flex-col items-center gap-3">
        <AiPromptBox
          models={MODELS}
          state={state}
          onStateChange={setState}
          transcript={transcript}
          onVoiceStart={startVoice}
          onCancel={stop}
          onSubmit={() => new Promise((resolve) => setTimeout(resolve, 1800))}
          {...(stream ? audio : {})}
        />
        <span className="text-xs text-muted-foreground select-none">
          Pick a model, type and press Enter, or tap the waveform to talk
        </span>
      </div>
    </div>
  );
}
