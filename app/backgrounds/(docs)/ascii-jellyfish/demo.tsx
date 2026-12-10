"use client";

import { AsciiJellyfish } from "@/components/ui/ascii-jellyfish";
import { Badge } from "@/components/ui/badge";
import { Text } from "@/components/ui/text";
import { SearchField } from "@/components/ui/search-field";
import { usePreviewControl } from "@/components/preview/PreviewControls";

const PROMPTS = ["What glows down here?", "Plan my next dive", "Name that jellyfish"];

export default function Page() {
  const [variantStr] = usePreviewControl("variant", "color");
  const [countStr] = usePreviewControl("count", "4");

  const variant = (variantStr === "mono" ? "mono" : "color") as "color" | "mono";
  const count = Number(countStr) || 4;

  return (
    <div className="relative h-full min-h-[500px] w-full overflow-hidden">
      <AsciiJellyfish variant={variant} count={count} className="absolute inset-0" />
      <div className="relative flex h-full min-h-[500px] flex-col items-center justify-center gap-5 px-6 pb-16">
        <Badge tone="brand">Live from 18 m below</Badge>
        <Text variant="serif" as="h2" className="text-center text-4xl">
          Ask the reef guide
        </Text>
        <SearchField className="w-full max-w-md" placeholder="Ask about anything you see..." />
        <div className="flex flex-wrap justify-center gap-2">
          {PROMPTS.map((prompt) => (
            <Badge key={prompt} variant="outline">
              {prompt}
            </Badge>
          ))}
        </div>
      </div>
    </div>
  );
}
