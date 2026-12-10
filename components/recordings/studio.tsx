"use client";

import { useState } from "react";
import TemplatePreview from "@/components/gallery/TemplatePreview";
import { cn } from "@/lib/utils";
import Player, { type RecordingProps, type Script } from "./Player";

const ACCENTS = ["#1d7cf2", "#e5484d", "#30a46c", "#8e4ec6"];
const LIBRARY = ["Hero", "List item", "Search field", "Button", "Icon tile"];

function Studio() {
  const [accent, setAccent] = useState(ACCENTS[0]);
  return (
    <div className="flex h-full gap-2 p-3 text-[10px] font-medium">
      <div className="flex w-20 shrink-0 flex-col gap-1 rounded-xl bg-background p-2 shadow-sm">
        <p className="text-muted-foreground">Library</p>
        {LIBRARY.map((name) => (
          <span key={name} className="truncate rounded-md bg-muted px-1.5 py-1">
            {name}
          </span>
        ))}
      </div>
      <div className="flex min-w-0 flex-1 items-center">
        <TemplatePreview id="email" accent={accent} />
      </div>
      <div className="flex w-20 shrink-0 flex-col gap-1.5 rounded-xl bg-background p-2 shadow-sm">
        <p className="text-muted-foreground">Accent</p>
        <div className="grid grid-cols-2 gap-1.5">
          {ACCENTS.map((color) => (
            <button
              key={color}
              type="button"
              data-rec={color}
              onClick={() => setAccent(color)}
              style={{ background: color }}
              className={cn("aspect-square rounded-full", color === accent && "ring-2 ring-foreground/60 ring-offset-1")}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

const script: Script = async (cursor) => {
  await cursor.wait(1000);
  for (const color of [...ACCENTS.slice(1), ACCENTS[0]]) {
    await cursor.click(`[data-rec="${color}"]`);
    await cursor.wait(1300);
  }
};

export default function StudioRecording(props: RecordingProps) {
  return (
    <Player width={560} height={330} script={script} {...props}>
      <Studio />
    </Player>
  );
}
