"use client";

import { BrailleHills } from "@/components/ui/braille-hills";
import { LockKeyhole } from "lucide-react";
import { Caption } from "@/components/ui/caption";
import { Card, CardTitle } from "@/components/ui/card";
import { IconTile } from "@/components/ui/icon-tile";
import { OtpInput } from "@/components/ui/otp-input";
import { ResendTimer } from "@/components/ui/resend-timer";
import { useBackgroundControls } from "@/lib/background-controls";

// silver is undefined so the component's own theme defaults show through
const PALETTES: Record<string, { dark: string; light: string } | undefined> = {
  silver: undefined,
  phosphor: { dark: "#6dff9e", light: "#11743a" },
  amber: { dark: "#ffb347", light: "#8a4f00" },
  ice: { dark: "#8fd6ff", light: "#155c8a" },
};

export default function Demo() {
  const { dark, str, num } = useBackgroundControls("/backgrounds/braille-hills");

  return (
    <BrailleHills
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
        <Card className="w-full max-w-sm items-center bg-card/85 text-center backdrop-blur-md">
          <IconTile label="Secure sign in" tone="dark" size="md">
            <LockKeyhole />
          </IconTile>
          <div className="flex flex-col gap-1">
            <CardTitle>Check your email</CardTitle>
            <Caption>We sent a six digit code to ada@example.com</Caption>
          </div>
          <OtpInput onVerify={async (code) => code === "123456"} />
          <ResendTimer seconds={30} />
        </Card>
      </div>
    </BrailleHills>
  );
}
