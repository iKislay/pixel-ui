"use client";

import { Button } from "@/components/ui/button";
import { PricingCard, PricingSection } from "@/components/ui/pricing-section";
import Player, { type RecordingProps, type Script } from "./Player";

const FEATURES = ["10 videos / month", "Unlimited app integrations", "Smart prompt ideas", "Advanced dashboard analytics"].map((label) => ({ label }));

function Demo() {
  return (
    <div className="flex h-full justify-center p-10">
      <PricingSection
        title="Payment plans suitable for every team"
        description="We offer payment plans tailored to suit every team's needs and budget."
      >
        <PricingCard
          title="Plus"
          price="$15"
          period="per editor / month"
          action={
            <Button block variant="secondary" className="bg-foreground text-background hover:bg-foreground/85">
              Get started
            </Button>
          }
          features={FEATURES}
          footer="Need higher limits?"
          className="w-[360px]"
        />
        <PricingCard
          title="Pro"
          halo="dusk"
          price="$29"
          period="per editor / month"
          background={null}
          action={
            <Button block variant="secondary">
              Get started
            </Button>
          }
          features={FEATURES}
          footer="Need higher limits?"
          className="w-[360px]"
        />
      </PricingSection>
    </div>
  );
}

const script: Script = async (cursor) => {
  const plus = cursor.find("[data-slot=pricing-card]:first-child button");
  const pro = cursor.find("[data-slot=pricing-card]:last-child button");
  await cursor.wait(1800);
  await cursor.move({ x: 0.3, y: 0.72 }, { duration: 900 });
  await cursor.wait(400);
  await cursor.click(plus);
  await cursor.wait(700);
  await cursor.move({ x: 0.72, y: 0.75 }, { duration: 900 });
  await cursor.wait(400);
  await cursor.click(pro);
  await cursor.wait(1400);
};

export default function PricingSectionRecording(props: RecordingProps) {
  return (
    <Player width={880} height={900} script={script} {...props}>
      <Demo />
    </Player>
  );
}
