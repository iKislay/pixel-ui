"use client";

import { LittleWorld, type LittleWorldProps } from "@/components/ui/little-world";

export type LaunchSiteProps = Omit<LittleWorldProps, "scene">;

export function LaunchSite(props: LaunchSiteProps) {
  return <LittleWorld scene="launch" {...props} />;
}
