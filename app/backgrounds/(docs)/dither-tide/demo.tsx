"use client";

import { DitherTide } from "@/components/ui/dither-tide";
import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription } from "@/components/ui/card";
import { MetalButton } from "@/components/ui/metal-button";
import { Switch } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";

const FEATURES = ["Every component and template", "Studio exports to code", "Priority requests"];
import { useBackgroundControls } from "@/lib/background-controls";

// cobalt is undefined so the component's own theme defaults show through
const PALETTES: Record<string, { dark: [string, string]; light: [string, string] } | undefined> = {
  cobalt: undefined,
  ink: { light: ["#16181d", "#f2f1ee"], dark: ["#d9dce2", "#0c0d10"] },
  forest: { light: ["#1f6b45", "#eef3ec"], dark: ["#3fae78", "#08110c"] },
  ember: { light: ["#d9481f", "#f6efe8"], dark: ["#ff6a3d", "#120906"] },
};

export default function Demo() {
  const { dark, str, num } = useBackgroundControls("/backgrounds/dither-tide");
  const palette = PALETTES[str("palette")]?.[dark ? "dark" : "light"];

  return (
    <DitherTide
      color={palette?.[0]}
      paperColor={palette?.[1]}
      matrix={Number(str("matrix")) as 2 | 4 | 8}
      interactive={str("interactive") === "on"}
      paused={str("paused") === "on"}
      pixelSize={num("pixelSize")}
      density={num("density")}
      speed={num("speed")}
      scale={num("scale")}
      angle={num("angle")}
      warp={num("warp")}
      warpRadius={num("warpRadius")}
      className="h-full min-h-[500px]"
    >
      <div className="flex h-full min-h-[500px] items-center justify-center pb-16">
        <Card className="w-full max-w-xs bg-card/90 backdrop-blur-md">
          <div className="flex items-center justify-between">
            <Badge tone="brand">Pro</Badge>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              Yearly
              <Switch defaultChecked />
            </label>
          </div>
          <div className="flex items-baseline gap-1">
            <Text variant="serif" as="span" className="text-5xl">
              $12
            </Text>
            <CardDescription>/ month</CardDescription>
          </div>
          <ul className="flex flex-col gap-2 text-sm">
            {FEATURES.map((feature) => (
              <li key={feature} className="flex items-center gap-2">
                <Check className="size-4 text-brand" />
                {feature}
              </li>
            ))}
          </ul>
          <MetalButton preset="chromatic" className="self-center">
            <button type="button" className="rounded-full bg-black px-6 py-3 text-white">
              Upgrade to Pro
            </button>
          </MetalButton>
        </Card>
      </div>
    </DitherTide>
  );
}
