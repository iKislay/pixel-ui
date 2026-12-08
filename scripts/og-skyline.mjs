import { readFile, writeFile } from "node:fs/promises";
import { ImageResponse } from "next/og.js";
import { createElement as h } from "react";
import { charAlpha, SKYLINE } from "../lib/ascii.ts";

// must match the skyline box in lib/og.tsx
const width = 1200 - 28 * 2 - 2;
const font = width / SKYLINE[0].length / 0.6;
const height = Math.ceil(SKYLINE.length * font * 0.78);

const rows = SKYLINE.map((line) => {
  const runs = [];
  for (const char of line) {
    const last = runs.at(-1);
    const alpha = char === " " ? (last?.alpha ?? 0) : charAlpha(char);
    if (last?.alpha === alpha) last.text += char;
    else runs.push({ text: char, alpha });
  }
  return h(
    "div",
    { style: { display: "flex" } },
    runs.map((run) =>
      h("span", { style: { whiteSpace: "pre", color: `rgba(255,255,255,${run.alpha})` } }, run.text),
    ),
  );
});

const image = new ImageResponse(
  h(
    "div",
    {
      style: {
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        // the live text version hung past its box, the canvas edge crops it the same way
        paddingTop: 1,
        overflow: "hidden",
        // satori clips neither radius nor overflow on an img, so the card's inner corners live here
        borderBottomLeftRadius: 35,
        borderBottomRightRadius: 35,
        fontFamily: "Geist Mono",
        fontSize: font,
        lineHeight: `${font * 0.78}px`,
      },
    },
    rows,
  ),
  {
    width,
    height,
    fonts: [{ name: "Geist Mono", data: await readFile("assets/fonts/GeistMono-Regular.ttf"), weight: 400 }],
  },
);

await writeFile("assets/og/skyline.png", Buffer.from(await image.arrayBuffer()));
console.log(`assets/og/skyline.png ${width}x${height}`);
