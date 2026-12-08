"use client";

import { DawnSky } from "@/components/ui/dawn-sky";
import DemoSearch from "@/components/preview/DemoSearch";
import { usePreviewControl } from "@/components/preview/PreviewControls";

export default function Page() {
  const [variant] = usePreviewControl("variant", "dawn");

  return (
    <div className="relative h-full min-h-[500px] w-full overflow-hidden">
      <DawnSky variant={variant === "day" || variant === "dusk" ? variant : "dawn"} className="absolute inset-0" />
      <div className="relative flex h-full min-h-[500px] items-center justify-center pb-16">
        <DemoSearch />
      </div>
    </div>
  );
}
