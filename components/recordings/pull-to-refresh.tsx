"use client";

import { useState } from "react";
import { PullToRefresh } from "@/components/ui/pull-to-refresh";
import Player, { type Cursor, type RecordingProps, type Script } from "./Player";

const EVENTS = [
  "Deployed main to production",
  "Merged fix for login redirect",
  "Preview ready for feat/search",
  "Rolled back edge config",
  "Build cache warmed",
  "Opened issue: flaky e2e test",
];

// a scripted pointer cannot take pointer capture, so the pull runs on the wheel path while the cursor drags down
async function pull(cursor: Cursor) {
  const feed = cursor.find("[data-slot=pull-to-refresh] li");
  await cursor.move({ x: 0.5, y: 0.3 });
  for (let i = 0; i < 12; i++) {
    setTimeout(() => feed.dispatchEvent(new WheelEvent("wheel", { bubbles: true, deltaY: -24 })), i * 70);
  }
  await cursor.move({ x: 0.5, y: 0.62 }, { duration: 900 });
}

function Feed() {
  const [items, setItems] = useState(() =>
    EVENTS.map((title, i) => ({ id: i, title, time: `${(i + 1) * 7}m ago` })),
  );

  const refresh = async () => {
    await new Promise((r) => setTimeout(r, 1200));
    setItems((prev) => [
      { id: prev.length, title: EVENTS.at(-1 - (prev.length % EVENTS.length))!, time: "just now" },
      ...prev,
    ]);
  };

  return (
    <PullToRefresh onRefresh={refresh} className="h-full w-full rounded-2xl border">
      <div className="sticky top-0 border-b bg-background/90 px-4 py-3 text-sm font-medium backdrop-blur">
        Activity
      </div>
      <ul>
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-3 border-b px-4 py-3">
            <span className="size-8 shrink-0 rounded-md bg-muted" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm">{item.title}</span>
              <span className="block text-xs text-muted-foreground">{item.time}</span>
            </span>
          </li>
        ))}
      </ul>
    </PullToRefresh>
  );
}

const script: Script = async (cursor) => {
  await cursor.wait(700);
  await pull(cursor);
  await cursor.wait(3200);
  await pull(cursor);
  await cursor.wait(3200);
};

export default function PullToRefreshRecording(props: RecordingProps) {
  return (
    <Player width={320} height={400} script={script} {...props}>
      <div className="h-full p-6">
        <Feed />
      </div>
    </Player>
  );
}
