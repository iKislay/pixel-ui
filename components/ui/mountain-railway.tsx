"use client";

import { LittleWorld, type LittleWorldProps } from "@/components/ui/pixel/little-world";

export type MountainRailwayProps = Omit<LittleWorldProps, "scene">;

export function MountainRailway(props: MountainRailwayProps) {
  return <LittleWorld scene="railway" {...props} />;
}
