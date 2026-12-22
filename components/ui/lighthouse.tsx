"use client";

import { LittleWorld, type LittleWorldProps } from "@/components/ui/little-world";

export type LighthouseProps = Omit<LittleWorldProps, "scene">;

export function Lighthouse(props: LighthouseProps) {
  return <LittleWorld scene="lighthouse" {...props} />;
}
