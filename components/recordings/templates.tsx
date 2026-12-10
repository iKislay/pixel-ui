"use client";

import { useState, type MouseEvent } from "react";
import TemplatePreview from "@/components/gallery/TemplatePreview";
import Player, { type Cursor, type RecordingProps, type Script } from "./Player";

const ROUTE = ["Sent", "Calendar", "Inbox"];

// the preview only draws pages, so a click on a page's name opens that page here
function Flow() {
  const [page, setPage] = useState("Inbox");
  const open = (event: MouseEvent) => {
    const name = (event.target as Element).textContent?.trim();
    if (name && ROUTE.includes(name)) setPage(name);
  };
  return (
    <div onClick={open} className="flex h-full items-center px-5">
      <TemplatePreview id="email" page={page} />
    </div>
  );
}

const go = (cursor: Cursor, name: string) => cursor.click(cursor.find("[inert] *", name));

const script: Script = async (cursor) => {
  await cursor.wait(1200);
  for (const name of ROUTE) {
    await go(cursor, name);
    await cursor.wait(1800);
  }
};

export default function TemplatesRecording(props: RecordingProps) {
  return (
    <Player width={520} height={390} script={script} {...props}>
      <Flow />
    </Player>
  );
}
