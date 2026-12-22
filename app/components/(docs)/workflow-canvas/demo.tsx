"use client";

import { Funnel, Mail, UserPlus, UserRound } from "lucide-react";
import { WorkflowCanvas, type WorkflowNode } from "@/components/ui/workflow-canvas";

export const WORKFLOW: WorkflowNode[] = [
  { id: "trigger", type: "Trigger", group: "User activity", title: "User registered", detail: "User registered on the platform", icon: <UserRound />, tone: "blue" },
  { id: "filter", parent: "trigger", type: "Logic", group: "Conditions", title: "Filter", detail: "User tag = VIP", icon: <Funnel />, tone: "violet" },
  { id: "main", parent: "filter", branch: "No", type: "Action", group: "User management", title: "Add contact to audience", detail: "Audience = Main Audience", icon: <UserPlus />, tone: "orange" },
  { id: "vip", parent: "filter", branch: "Yes", type: "Action", group: "User management", title: "Add contact to audience", detail: "Audience = VIP Audience", icon: <UserPlus />, tone: "orange" },
  { id: "welcome", parent: "main", type: "Action", group: "Messaging", title: "Send email", detail: "Template = Welcome Email", icon: <Mail />, tone: "orange" },
  { id: "onboarding", parent: "vip", type: "Action", group: "Messaging", title: "Send email", detail: "Template = VIP Onboarding Email", icon: <Mail />, tone: "orange" },
];

export default function Demo() {
  return (
    <div className="flex h-full min-h-[600px] items-center justify-center p-6">
      <WorkflowCanvas nodes={WORKFLOW} path={["trigger", "filter", "vip", "onboarding"]} className="h-[600px] max-w-5xl" />
    </div>
  );
}
