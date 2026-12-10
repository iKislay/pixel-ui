"use client";

import { useEffect, useState } from "react";
import { AIImageReveal } from "@/components/ui/ai-image-reveal";
import Player, { type RecordingProps, type Script } from "./Player";

const PROMPT = "A quiet lake beneath the mountains";
const SRC = "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=900&q=85";

// stands in for a model call: no url for a moment, then the finished image
function Generation() {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    const id = setTimeout(() => setSrc(SRC), 1800);
    return () => clearTimeout(id);
  }, []);

  return <AIImageReveal src={src} alt={PROMPT} prompt={PROMPT} aspectRatio={4 / 3} className="w-full" />;
}

const script: Script = async (cursor) => {
  await cursor.wait(7000);
};

export default function AIImageRevealRecording(props: RecordingProps) {
  return (
    <Player width={420} height={340} script={script} showCursor={false} {...props}>
      <div className="flex h-full items-center justify-center px-6">
        <Generation />
      </div>
    </Player>
  );
}
