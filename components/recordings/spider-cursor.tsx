"use client";

import { SpiderCursor } from "@/components/ui/spider-cursor";
import Player, { type Cursor, type RecordingProps, type Script } from "./Player";

const POWERS = [
  ["Wall-crawling", "Great for stakeouts. Terrible for touchscreens."],
  ["Spider-sense", "Tingles before danger, landlords, and group projects."],
  ["Web fluid", "Homemade. Dissolves in one hour, same as my confidence."],
  ["Super strength", "Can lift a bus. Cannot open a pickle jar while anyone is watching."],
];

const RED = "rounded-full bg-red-600 px-4 py-2 text-sm font-medium text-white";
const GHOST = "rounded-full border px-4 py-2 text-sm font-medium";

function scroll(cursor: Cursor, deltaY: number) {
  const page = cursor.find("[data-slot=spider-cursor] section");
  page.dispatchEvent(new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY }));
}

// the spider is the cursor here, so every move is tracked and the player's own arrow stays hidden
const script: Script = async (cursor) => {
  const root = cursor.find("[data-slot=spider-cursor]");
  await cursor.wait(400);
  await cursor.move({ x: 0.3, y: 0.3 }, { track: root, duration: 900 });
  await cursor.move({ x: 0.62, y: 0.42 }, { track: root, duration: 1000 });
  const book = cursor.find("button", "Book a rescue");
  await cursor.move(book, { track: root });
  // pressed on the button itself so the spider wraps it in a web
  await cursor.click(book);
  await cursor.wait(1400);
  await cursor.click({ x: 0.85, y: 0.2 }, root);
  await cursor.wait(1200);
  await cursor.move({ x: 0.5, y: 0.55 }, { track: root, duration: 900 });
  scroll(cursor, 240);
  await cursor.wait(1600);
  scroll(cursor, 240);
  await cursor.wait(1600);
  await cursor.move({ x: 0.4, y: 0.35 }, { track: root, duration: 900 });
  scroll(cursor, -600);
  await cursor.wait(2000);
};

export default function SpiderCursorRecording(props: RecordingProps) {
  return (
    <Player width={520} height={380} script={script} showCursor={false} {...props}>
      <SpiderCursor className="h-full w-full">
        <nav className="flex items-center justify-between border-b px-6 py-4">
          <span className="text-sm font-semibold">webhead.nyc</span>
          <button className={RED}>Hire me</button>
        </nav>
        <section className="px-6 py-12 text-center">
          <h1 className="mx-auto max-w-md text-3xl font-semibold tracking-tight">
            Your friendly neighborhood web developer.
          </h1>
          <div className="mt-6 flex justify-center gap-3">
            <button className={RED}>Book a rescue</button>
            <button className={GHOST}>Watch me miss a bus</button>
          </div>
        </section>
        <section className="border-t px-6 py-12">
          <h2 className="text-xl font-semibold">What one radioactive bite gets you</h2>
          <div className="mt-6 grid grid-cols-2 gap-3">
            {POWERS.map(([title, body]) => (
              <div key={title} className="rounded-xl border p-4">
                <h3 className="text-sm font-medium">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{body}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="border-t px-6 py-14 text-center">
          <h2 className="mx-auto max-w-sm text-2xl font-semibold tracking-tight">
            With great power comes a great electricity bill.
          </h2>
          <button className={`mt-6 ${RED}`}>Fund the web fluid</button>
        </section>
      </SpiderCursor>
    </Player>
  );
}
