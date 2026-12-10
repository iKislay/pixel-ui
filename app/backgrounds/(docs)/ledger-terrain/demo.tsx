"use client";

import { LedgerTerrain } from "@/components/ui/ledger-terrain";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { SegmentedBar } from "@/components/ui/segmented-bar";
import { StatTile } from "@/components/ui/stat-tile";
import { useBackgroundControls } from "@/lib/background-controls";

// ash is undefined so the component's own theme defaults show through
const PALETTES: Record<string, { dark: string; light: string } | undefined> = {
  ash: undefined,
  mint: { dark: "#7fe0b3", light: "#1d6b4a" },
  amber: { dark: "#f0b35a", light: "#8a5a12" },
  rose: { dark: "#f08fb0", light: "#9c2f55" },
};

export default function Demo() {
  const { dark, str, num } = useBackgroundControls("/backgrounds/ledger-terrain");
  const palette = PALETTES[str("palette")];

  return (
    <LedgerTerrain
      glyphs={str("glyphs")}
      color={palette?.[dark ? "dark" : "light"]}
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
        <Card className="w-full max-w-lg bg-card/85 backdrop-blur-md">
          <div className="flex items-center justify-between gap-3">
            <CardTitle>December books</CardTitle>
            <Button size="sm" variant="secondary">
              Export
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <StatTile
              label="Revenue"
              value={48210}
              change={12.4}
              caption="vs last month"
              trend={[31, 34, 33, 38, 41, 40, 46, 48]}
              format={(n) => "$" + Math.round(n).toLocaleString()}
            />
            <StatTile
              label="Burn"
              value={18940}
              change={-3.1}
              caption="vs last month"
              trend={[22, 21, 23, 20, 19, 20, 18, 19]}
              format={(n) => "$" + Math.round(n).toLocaleString()}
              invert
            />
          </div>
          <SegmentedBar
            label="Where it went"
            data={[
              { label: "Payroll", value: 11200 },
              { label: "Cloud", value: 4100 },
              { label: "Tools", value: 2300 },
              { label: "Travel", value: 1340 },
            ]}
          />
        </Card>
      </div>
    </LedgerTerrain>
  );
}
