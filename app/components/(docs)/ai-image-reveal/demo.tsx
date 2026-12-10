"use client";

import { useEffect, useState } from "react";
import { AIImageReveal } from "@/components/ui/ai-image-reveal";
import { usePreviewControl } from "@/components/preview/PreviewControls";

const IMAGES: Record<string, { id: string; prompt: string }> = {
  lake: { id: "1470770841072-f978cf4d019e", prompt: "A quiet lake beneath the mountains" },
  desert: { id: "1509316785289-025f5b846b35", prompt: "Wind-carved dunes at golden hour" },
  forest: { id: "1448375240586-882707db888b", prompt: "Morning light through a pine forest" },
};

const RATIOS: Record<string, number> = { "1:1": 1, "4:3": 4 / 3, "16:9": 16 / 9 };

export default function Demo() {
  const [image] = usePreviewControl("image", "lake");
  const [ratio] = usePreviewControl("aspect", "4:3");
  const [density] = usePreviewControl("density", "1");
  const [generate] = usePreviewControl("generate", "0");
  const [shown, setShown] = useState("");
  const pick = IMAGES[image] ?? IMAGES.lake;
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
        aspectRatio={RATIOS[ratio] ?? 4 / 3}
        density={Number(density) || 1}
        className="max-w-md"
      />
    </div>
  );
}
