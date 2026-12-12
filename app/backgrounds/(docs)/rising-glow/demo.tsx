"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RisingGlow, type RisingGlowProps } from "@/components/ui/rising-glow";
import { DEMO_GLOW } from "@/lib/demo-content";
import { useBackgroundControls } from "@/lib/background-controls";

// sky is undefined so the component's own theme defaults show through; [dome, glow]
const PALETTES: Record<string, { dark: [string, string]; light: [string, string] } | undefined> = {
  sky: undefined,
  mint: { light: ["#4fcf9f", "#86f2cc"], dark: ["#1f9e78", "#3fd6a8"] },
  peach: { light: ["#f59a74", "#ffc59a"], dark: ["#c8603d", "#f08a5d"] },
  lilac: { light: ["#a48cf0", "#d0b8ff"], dark: ["#6c4fd0", "#9f7cf0"] },
};

export default function Demo() {
  const { dark, str, num } = useBackgroundControls("/backgrounds/rising-glow");
  const palette = PALETTES[str("palette")]?.[dark ? "dark" : "light"];

  return (
    <RisingGlow
      {...DEMO_GLOW}
      shape={str("shape") as RisingGlowProps["shape"]}
      color={palette?.[0]}
      glow={palette?.[1]}
      interactive={str("interactive") === "on"}
      rest={num("rest")}
      blur={num("blur")}
      glowOpacity={num("glowOpacity")}
      textBlur={num("textBlur")}
      smoothing={num("smoothing")}
      introMs={num("introMs")}
      className="h-full min-h-[500px]"
    >
      {/* clicks fall through to the glow so dragging still scrubs it */}
      <div className="pointer-events-none flex h-full flex-col items-center justify-between p-8 pb-20">
        <Badge tone="brand">Studio 2.0 is here</Badge>
        <div className="pointer-events-auto flex gap-2">
          <Button>Start building</Button>
          <Button variant="secondary">See the work</Button>
        </div>
      </div>
    </RisingGlow>
  );
}
