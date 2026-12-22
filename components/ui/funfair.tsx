"use client";

import { LittleWorld, type LittleWorldProps } from "@/components/ui/pixel/little-world";

export type FunfairProps = Omit<LittleWorldProps, "scene">;

export function Funfair(props: FunfairProps) {
  return <LittleWorld scene="funfair" {...props} />;
}
