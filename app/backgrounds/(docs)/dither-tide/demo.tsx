"use client";

import { DitherTide } from "@/components/ui/dither-tide";
import { MetalButton } from "@/components/ui/metal-button";
import { useBackgroundControls } from "@/lib/background-controls";

// cobalt is undefined so the component's own theme defaults show through
const PALETTES: Record<string, { dark: [string, string]; light: [string, string] } | undefined> = {
  cobalt: undefined,
  ink: { light: ["#16181d", "#f2f1ee"], dark: ["#d9dce2", "#0c0d10"] },
  forest: { light: ["#1f6b45", "#eef3ec"], dark: ["#3fae78", "#08110c"] },
  ember: { light: ["#d9481f", "#f6efe8"], dark: ["#ff6a3d", "#120906"] },
};

export default function Demo() {
  const { theme, dark, str, num } = useBackgroundControls("/backgrounds/dither-tide");
  const palette = PALETTES[str("palette")]?.[dark ? "dark" : "light"];

  return (
    <DitherTide
      theme={theme}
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
        <MetalButton preset="chromatic">
          <button type="button" className="rounded-full bg-black px-6 py-3 text-white">
            Upgrade to Pro
          </button>
        </MetalButton>
      </div>
    </DitherTide>
  );
}
