"use client";

import { LedgerTerrain } from "@/components/ui/ledger-terrain";
import DemoSearch from "@/components/preview/DemoSearch";
import { useBackgroundControls } from "@/lib/background-controls";

const PALETTES: Record<string, { colors: [string, string, string, string]; background: string }> = {
  ash: { colors: ["#1a1918", "#2c2a28", "#524e4a", "#959089"], background: "#0c0c0b" },
  mint: { colors: ["#0f1d17", "#173126", "#2f6b52", "#7fe0b3"], background: "#07100c" },
  amber: { colors: ["#1f160a", "#3a2810", "#7a5420", "#f0b35a"], background: "#0e0a05" },
  rose: { colors: ["#1f0f14", "#371a23", "#73354a", "#f08fb0"], background: "#0e070a" },
};

export default function Demo() {
  const { str, num } = useBackgroundControls("/backgrounds/ledger-terrain");
  const palette = PALETTES[str("palette")] ?? PALETTES.ash;

  return (
    <LedgerTerrain
      glyphs={str("glyphs")}
      colors={palette.colors}
      background={palette.background}
      paused={str("paused") === "on"}
      speed={num("speed")}
      scale={num("scale")}
      contourSpacing={num("contourSpacing")}
      cellWidth={num("cellWidth")}
      cellHeight={num("cellHeight")}
      fontSize={num("fontSize")}
      opacity={num("opacity")}
      className="h-full min-h-[500px]"
    >
      <div className="flex h-full min-h-[500px] items-center justify-center pb-16">
        <DemoSearch />
      </div>
    </LedgerTerrain>
  );
}
