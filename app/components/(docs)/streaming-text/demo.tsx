"use client";

import { useEffect, useState } from "react";
import { StreamingText } from "@/components/ui/streaming-text";
import { usePreviewControl } from "@/components/preview/PreviewControls";

const REPLY =
  "Sure. Streaming text shows a reply as the model writes it, so the reader can start before the answer is done. The newest words arrive tinted and settle into the body color a moment later, which keeps the eye on the edge of the text without pulling it away from what is already there.";
const WORDS = REPLY.split(" ");

export default function Demo() {
  const [color] = usePreviewControl("color", "#3b82f6");
  const [run] = usePreviewControl("stream", "0");

  return (
    <div className="flex h-full min-h-[500px] w-full items-center justify-center p-6">
      <Reply key={run} color={color} />
    </div>
  );
}

function Reply({ color }: { color: string }) {
  const [count, setCount] = useState(0);

  // stands in for tokens arriving from a model
  useEffect(() => {
    const id = setInterval(() => setCount((c) => (c >= WORDS.length ? c : c + 1)), 90);
    return () => clearInterval(id);
  }, []);

  return (
    <StreamingText
      text={WORDS.slice(0, count).join(" ")}
      streaming={count < WORDS.length}
      color={color}
      className="min-h-[9rem] max-w-sm"
    />
  );
}
