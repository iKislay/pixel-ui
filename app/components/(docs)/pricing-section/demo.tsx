"use client";

import type { ReactNode } from "react";
import { ChartNoAxesColumnIncreasing, Grid2x2Plus, Lightbulb, Video, WandSparkles } from "lucide-react";
import { PricingCard, PricingSection } from "@/components/ui/pricing-section";
import { Button } from "@/components/ui/button";
import { RisingGlow } from "@/components/ui/rising-glow";
import { DitherTide } from "@/components/ui/dither-tide";
import { BrailleHills } from "@/components/ui/braille-hills";
import { FilmGrain } from "@/components/ui/film-grain";
import { LedgerTerrain } from "@/components/ui/ledger-terrain";
import { AsciiJellyfish } from "@/components/ui/ascii-jellyfish";
import { AsciiButterflies } from "@/components/ui/ascii-butterflies";
import type { HALO_PALETTES } from "@/components/ui/halo-text";
import { usePreviewControl } from "@/components/preview/PreviewControls";
import { PRICING_BACKGROUNDS } from "@/components/Description/SidebarControls";

export const BACKGROUNDS: Record<(typeof PRICING_BACKGROUNDS)[number], ReactNode> = {
  "rising glow": <RisingGlow lines={[]} emphasis="" interactive={false} />,
  "dither tide": <DitherTide />,
  "braille hills": <BrailleHills />,
  "film grain": <FilmGrain />,
  "ledger terrain": <LedgerTerrain />,
  "ascii jellyfish": <AsciiJellyfish />,
  "ascii butterflies": <AsciiButterflies />,
  none: null,
};

const FEATURES = ["10 videos / month", "Unlimited app integrations", "Smart prompt ideas", "Advanced dashboard analytics", "AI-powered script generator"];
const ICONS = [<Video key="v" />, <Grid2x2Plus key="g" />, <Lightbulb key="l" />, <ChartNoAxesColumnIncreasing key="c" />, <WandSparkles key="w" />];

const PERIOD = (
  <>
    per editor / month
    <br />
    billed annually
  </>
);

export default function Demo() {
  const [background] = usePreviewControl("background", PRICING_BACKGROUNDS[0]);
  const [halo] = usePreviewControl("halo", "dusk");

  return (
    <div className="flex min-h-[640px] w-full justify-center px-6 py-14">
      <PricingSection
        title="Payment plans suitable for every team"
        description="We offer payment plans tailored to suit every team's needs and budget, ensuring accessibility and convenience for all."
        className="max-w-[51rem]"
      >
      <PricingCard
        title="Plus"
        price="$15"
        period={PERIOD}
        background={BACKGROUNDS[background as keyof typeof BACKGROUNDS]}
        action={
          <Button block variant="secondary" className="bg-foreground text-background hover:bg-foreground/85">
            Get started
          </Button>
        }
        features={FEATURES.map((label, i) => ({ label, icon: ICONS[i] }))}
        footer="Need higher limits?"
      />
      <PricingCard
        title="Plus"
        halo={halo as keyof typeof HALO_PALETTES}
        price="$15"
        period={<span className="text-foreground/50">{PERIOD}</span>}
        background={null}
        action={
          <Button block variant="secondary">
            Get started
          </Button>
        }
        features={FEATURES.map((label) => ({ label }))}
        footer="Need higher limits?"
      />
      </PricingSection>
    </div>
  );
}
