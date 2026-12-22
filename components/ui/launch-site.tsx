"use client";

import { LittleWorld, type LittleWorldProps } from "@/components/ui/pixel/little-world";

export type LaunchSiteProps = Omit<LittleWorldProps, "scene">;

export function LaunchSite(props: LaunchSiteProps) {
  return <LittleWorld scene="launch" {...props} />;
}
