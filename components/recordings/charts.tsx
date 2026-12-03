"use client";

import ChartDemo from "@/components/charts/demos";
import Player, { type Cursor, type Point, type RecordingProps, type Script } from "./Player";

// a point inside an element, as a fraction of the recording card the cursor moves in
const spot = (el: Element, fx: number, fy: number): Point => {
  const card = el.closest("[inert]")!.parentElement!.getBoundingClientRect();
  const box = el.getBoundingClientRect();
  return {
    x: (box.left + box.width * fx - card.left) / card.width,
    y: (box.top + box.height * fy - card.top) / card.height,
  };
};

// react builds pointer enter and leave from over and out pairs
const hover = (to: Element, from?: Element) => {
  from?.dispatchEvent(new PointerEvent("pointerout", { bubbles: true, relatedTarget: to }));
  to.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, relatedTarget: from ?? null }));
};

async function sweep(cursor: Cursor) {
  const plot = cursor.find("[data-rec=line] [aria-roledescription=chart]");
  await cursor.move(spot(plot, 0.08, 0.55), { track: plot });
  await cursor.move(spot(plot, 0.55, 0.4), { track: plot, duration: 1600 });
  await cursor.wait(500);
  await cursor.move(spot(plot, 0.94, 0.3), { track: plot, duration: 1200 });
  await cursor.wait(700);
  plot.dispatchEvent(new PointerEvent("pointerout", { bubbles: true, relatedTarget: null }));
}

async function legend(cursor: Cursor) {
  const rows = Array.from(cursor.find("[data-rec=donut]").querySelectorAll("li"));
  let last: Element | undefined;
  for (const row of rows.slice(0, 3)) {
    await cursor.move(row, { duration: 500 });
    hover(row, last);
    last = row;
    await cursor.wait(900);
  }
  hover(cursor.find("[data-rec=donut]"), last);
}

const script: Script = async (cursor) => {
  await cursor.wait(900);
  await sweep(cursor);
  await legend(cursor);
  await cursor.wait(600);
};

export default function ChartsRecording(props: RecordingProps) {
  return (
    <Player width={520} height={420} script={script} {...props}>
      <div className="flex h-full flex-col justify-center gap-3 px-6">
        <div data-rec="line" className="rounded-[20px] bg-background p-4 shadow-sm">
          <ChartDemo slug="line-chart" compact />
        </div>
        <div data-rec="donut" className="rounded-[20px] bg-background p-4 shadow-sm [&_[role=group]]:max-w-36">
          <ChartDemo slug="donut-chart" compact />
        </div>
      </div>
    </Player>
  );
}
