"use client";

import { BrailleHills } from "@/components/ui/braille-hills";
import { OtpInput } from "@/components/ui/otp-input";
import { useBackgroundControls } from "@/lib/background-controls";

// silver is undefined so the component's own theme defaults show through
const PALETTES: Record<string, { dark: string; light: string } | undefined> = {
  silver: undefined,
  phosphor: { dark: "#6dff9e", light: "#11743a" },
  amber: { dark: "#ffb347", light: "#8a4f00" },
  ice: { dark: "#8fd6ff", light: "#155c8a" },
};

export default function Demo() {
  const { theme, dark, str, num } = useBackgroundControls("/backgrounds/braille-hills");

  return (
    <BrailleHills
      theme={theme}
      color={PALETTES[str("palette")]?.[dark ? "dark" : "light"]}
      floor={str("floor") === "on"}
      paused={str("paused") === "on"}
      cellSize={num("cellSize")}
      scale={num("scale")}
      contrast={num("contrast")}
      speed={num("speed")}
      opacity={num("opacity")}
      className="h-full min-h-[500px]"
    >
      <div className="flex h-full min-h-[500px] items-center justify-center pb-16">
        <OtpInput />
      </div>
    </BrailleHills>
  );
}
