"use client";

import { WorkflowCanvas } from "@/components/ui/workflow-canvas";
import { WORKFLOW } from "@/app/components/(docs)/workflow-canvas/demo";
import Player, { type RecordingProps, type Script } from "./Player";

const script: Script = async (cursor) => {
  await cursor.wait(1400);
  await cursor.click('[data-slot="workflow-toolbar"] button:last-child');
  await cursor.wait(5600);
};

export default function WorkflowCanvasRecording(props: RecordingProps) {
  return (
    <Player width={640} height={460} script={script} {...props}>
      <WorkflowCanvas
        nodes={WORKFLOW}
        path={["trigger", "filter", "vip", "onboarding"]}
        className="h-full rounded-none border-0"
      />
    </Player>
  );
}
