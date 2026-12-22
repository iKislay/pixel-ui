"use client";

import { LittleWorld, type LittleWorldProps } from "@/components/ui/little-world";

export type DrawbridgeProps = Omit<LittleWorldProps, "scene">;

export function Drawbridge(props: DrawbridgeProps) {
  return <LittleWorld scene="drawbridge" {...props} />;
}
