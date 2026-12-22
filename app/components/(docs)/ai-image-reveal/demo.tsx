"use client";

import { useEffect, useState } from "react";
import { AIImageReveal } from "@/components/ui/ai-image-reveal";
import { usePropValues } from "@/components/preview/PreviewControls";

const IMAGES: Record<string, { id: string; prompt: string }> = {
  lake: { id: "1470770841072-f978cf4d019e", prompt: "A quiet lake beneath the mountains" },
  desert: { id: "1509316785289-025f5b846b35", prompt: "Wind-carved dunes at golden hour" },
  forest: { id: "1448375240586-882707db888b", prompt: "Morning light through a pine forest" },
};

const RATIOS: Record<string, number> = { "1:1": 1, "4:3": 4 / 3, "16:9": 16 / 9 };

export default function Demo() {
  const { image = "lake", aspect = "4:3", generate, ...p } = usePropValues();
  const [shown, setShown] = useState("");
  const pick = IMAGES[String(image)] ?? IMAGES.lake;
  const run = `${image}|${generate}`;

  // stands in for a model call: no url for a moment, then the finished image
  useEffect(() => {
    const id = setTimeout(() => setShown(run), 1800);
    return () => clearTimeout(id);
  }, [run]);

  return (
    <div className="flex h-full min-h-[500px] w-full items-center justify-center p-6">
      <AIImageReveal
        src={shown === run ? `https://images.unsplash.com/photo-${pick.id}?auto=format&fit=crop&w=900&q=85` : null}
        alt={pick.prompt}
        prompt={pick.prompt}
        aspectRatio={RATIOS[String(aspect)] ?? 4 / 3}
        className="max-w-md"
        {...p}
      />
    </div>
  );
}
