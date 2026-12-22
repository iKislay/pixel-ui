"use client";

import { LittleWorld, type LittleWorldProps } from "@/components/ui/pixel/little-world";

export type LighthouseProps = Omit<LittleWorldProps, "scene">;

export function Lighthouse(props: LighthouseProps) {
  return <LittleWorld scene="lighthouse" {...props} />;
}
