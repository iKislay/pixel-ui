"use client";

import { useEffect, useId, useRef, type ComponentProps } from "react";
import { backOut, cubicBezier, easeIn, easeInOut, easeOut, motion, useReducedMotion, useTime, useTransform, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";

export type PackerProps = ComponentProps<"div">;

const LOOP = 7.2;
// reduced motion holds this frame: crate out, stamped, receipt printed
const STILL = 0.905;

const ink = "#18181b";
const glass = "#bcd0f4";
const pink = "#ecb0c0";
const mint = "#a0e0b8";
const butter = "#ecd460";
const colors = ["#6d8fd8", pink, mint, butter];

const out = cubicBezier(0.22, 1, 0.36, 1);
const line = { stroke: ink, strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const thin = { ...line, strokeWidth: 1.3 };

// oblique projection: x right, d depth (0 front, 1 back), z up
const p = (x: number, d: number, z: number) => `${+(x - 12 * d).toFixed(2)} ${+(112 - z - 9 * d).toFixed(2)}`;
const poly = (...pts: string[]) => `M${pts.join("L")}Z`;

const box = (x: number, w: number, d0: number, d1: number, z0: number, z1: number) => ({
  front: poly(p(x, d0, z0), p(x, d0, z1), p(x + w, d0, z1), p(x + w, d0, z0)),
  left: poly(p(x, d0, z0), p(x, d0, z1), p(x, d1, z1), p(x, d1, z0)),
  top: poly(p(x, d0, z1), p(x, d1, z1), p(x + w, d1, z1), p(x + w, d0, z1)),
});

const machine = box(70, 68, 0, 1, 0, 70);
const belt = box(2, 68, 0.15, 0.85, 0, 8);
const stage = box(6, 152, -1.3, 1.15, -5, 0);
const crate = box(113, 18, 0, 0.6, 0, 15);
const mouth = poly(p(70, 0.15, 4), p(70, 0.15, 40), p(70, 0.85, 40), p(70, 0.85, 4));

// each colour lands four times, scattered, then merges into one block
const order = [0, 2, 1, 3, 2, 0, 3, 1, 1, 3, 0, 2, 3, 1, 2, 0];
const pixels = order.map((c, i) => {
  const k = order.slice(0, i).filter((o) => o === c).length;
  const row = i < 9 ? 0 : 1;
  return {
    c,
    start: 0.29 + i * 0.0085,
    spin: (i % 2 ? 1 : -1) * (14 + ((i * 7) % 20)),
    land: { x: row ? 83.5 + (i - 9) * 5 : 81 + i * 5, y: row ? 73 : 77.5 },
    merge: { x: 84 + c * 11 + (k % 2) * 4.5, y: k < 2 ? 77.5 : 73 },
    packed: { x: 95 + (c % 2) * 9 + (k % 2) * 4.5, y: (c < 2 ? 73 : 64) + (k < 2 ? 4.5 : 0) },
  };
});

export function Packer({ className, ...props }: PackerProps) {
  const reduce = useReducedMotion();
  const still = useRef(reduce);
  useEffect(() => {
    still.current = reduce;
  }, [reduce]);
  const id = useId();
  const time = useTime();
  const t = useTransform(time, (ms) => (still.current ? STILL : (ms / 1000 / LOOP) % 1));

  const fileX = useTransform(t, [0, 0.1, 0.13, 0.27, 0.9, 0.9001, 0.985, 1], [22, 22, 19, 78, 78, -30, 23.5, 22], {
    ease: [easeInOut, easeOut, easeIn, easeInOut, easeInOut, out, easeInOut],
  });
  const fileSkew = useTransform(t, [0, 0.1, 0.125, 0.15, 0.2, 0.26, 0.9, 0.93, 0.975, 0.99, 1], [0, 0, -4, 7, 2, 0, 0, 6, -6, 2, 0]);
  const fileSquash = useTransform(t, [0.975, 0.985, 0.994, 1], [1, 0.88, 1.03, 1]);
  const weightHop = useTransform(t, [0.985, 0.991, 0.997], [0, -1.8, 0], { ease: [easeOut, easeIn] });
  const beltDash = useTransform(fileX, (x) => -x);
  const rollerSpin = useTransform(fileX, (x) => x * 7.5);

  const working = (v: number) => Math.min(1, Math.max(0, Math.min((v - 0.28) / 0.04, (0.78 - v) / 0.04)));
  const shake = useTransform(time, (ms) => (still.current ? 0 : Math.sin(ms / 11) * 0.45 * working(t.get())));
  const needle = useTransform(time, (ms) => {
    const w = working(t.get());
    return -60 + 105 * w + (still.current ? 0 : Math.sin(ms / 23) * 5 * w);
  });
  const gulp = useTransform(t, [0.265, 0.285, 0.31, 0.33, 0.76, 0.775, 0.795], [1, 0.965, 1.015, 1, 1, 1.02, 1]);
  const lamp = useTransform(t, [0, 0.28, 0.32, 0.87, 0.89, 0.96, 1], [pink, pink, butter, butter, mint, mint, pink]);
  const glow = useTransform(time, (ms) => {
    const v = t.get();
    return 0.25 + 0.2 * working(v) * (0.5 + 0.5 * Math.sin(ms / 90)) + (v > 0.88 && v < 0.96 ? 0.25 : 0);
  });
  const mb = useTransform(t, [0, 0.3, 0.72, 0.97, 0.971], [8.6, 8.6, 1.2, 1.2, 8.6], { ease: [easeInOut, out, easeInOut, easeInOut] });
  const mbText = useTransform(mb, (v) => `${v.toFixed(1)} MB`);
  const glint = useTransform(t, [0.02, 0.1, 0.1001, 0.88, 0.96], [70, 145, 70, 70, 145], { ease: easeInOut });

  const crateIn = useTransform(t, [0.64, 0.69], [0, 1], { ease: backOut });
  const flap = useTransform(t, [0.685, 0.72], [-35, 90], { ease: out });
  const flapRight = useTransform(flap, (v) => -v);
  const crateSlide = useTransform(t, [0.73, 0.79], [0, 50], { ease: easeIn });
  const contents = useTransform(t, [0.69, 0.7], [1, 0]);
  const scanY = useTransform(t, [0.49, 0.555], [47, 83], { ease: easeInOut });
  const scanOn = useTransform(t, [0.485, 0.495, 0.545, 0.56], [0, 1, 1, 0]);

  const d = useTransform(t, [0.76, 0.82, 0.86], [0.7, -0.45, -1.1], { ease: [easeInOut, out] });
  // a light box: it lands in small hops where the file landed with a thud
  const z = useTransform(t, [0.82, 0.845, 0.853, 0.861, 0.865, 0.869], [6, 0, 2.6, 0, 0.8, 0], { ease: [easeIn, easeOut, easeIn, easeOut, easeIn] });
  const slide = useTransform(t, [0.94, 1], [0, 26], { ease: easeIn });
  const crateX = useTransform([d, slide], ([dv, s]: number[]) => -12 * dv + s);
  const crateY = useTransform([d, z], ([dv, zv]: number[]) => -9 * dv - zv);
  const crateFade = useTransform(t, [0.755, 0.76, 0.95, 1], [0, 1, 1, 0]);
  const crateSquash = useTransform(t, [0.845, 0.849, 0.853, 0.861, 0.864, 0.869, 0.875, 0.88, 0.888, 0.896], [1, 0.86, 1.05, 1, 0.94, 1, 1, 0.9, 1.03, 1]);
  const shadow = useTransform(z, [0, 6], [1, 0.75]);
  const shadowY = useTransform(d, (v) => -9 * v);
  const shadowOn = useTransform(t, [0.79, 0.84, 0.95, 1], [0, 0.1, 0.1, 0]);
  const stampY = useTransform(t, [0.86, 0.88, 0.886, 0.905], [-16, 0, 0, -12], { ease: [easeIn, easeInOut, out] });
  const stampOn = useTransform(t, [0.855, 0.865, 0.892, 0.902], [0, 1, 1, 0]);
  const tick = useTransform(t, [0.882, 0.9], [0, 1], { ease: out });

  const receipt = useTransform(t, (v) => {
    if (v > 0.95) return 1 - out(Math.min(1, (v - 0.95) / 0.04));
    const n = 6 * Math.min(1, Math.max(0, (v - 0.8) / 0.13));
    return (Math.floor(n) + out(n - Math.floor(n))) / 6;
  });
  const receiptY = useTransform(receipt, (r) => 20 * (1 - r));

  return (
    <div data-slot="packer" role="img" aria-label="A machine packing a heavy file into a light box" className={cn("relative aspect-[3/2] w-72", className)} {...props}>
      <svg viewBox="-8 14 188 125.3" fill="none" aria-hidden className="absolute inset-0 size-full">
        <defs>
          <clipPath id={`${id}w`}>
            <rect x="78" y="49" width="52" height="34" rx="4" />
          </clipPath>
          <clipPath id={`${id}r`}>
            <rect x="80" y="0" width="40" height="39.3" />
          </clipPath>
          <clipPath id={`${id}c`}>
            <path d="M112 84H132L180 120V140H112Z" />
          </clipPath>
        </defs>

        <path d={stage.top} fill="#f4f4ef" {...line} />
        <path d={stage.front} fill="#deded8" {...line} />
        <path d={stage.left} fill="#e9e9e3" {...line} />
        <path d={poly(p(70, -0.25, 0), p(138, -0.25, 0), p(146, 1.05, 0), p(78, 1.05, 0))} fill={ink} opacity="0.07" />

        <path d={belt.top} className="fill-zinc-200" {...line} />
        <path d={belt.front} className="fill-zinc-500" {...line} />
        <motion.path d={`M${p(2, 0.5, 8)}L${p(70, 0.5, 8)}`} stroke={ink} strokeOpacity={0.25} strokeWidth={1.2} strokeDasharray="3 3" style={{ strokeDashoffset: beltDash }} />
        {[10, 22, 34, 46, 58].map((x) => (
          <g key={x} transform={`translate(${p(x, 0.15, 4)})`}>
            <circle r="2.4" fill="white" {...thin} />
            <motion.path d="M-1.4 0H1.4M0 -1.4V1.4" {...thin} strokeWidth={0.9} style={{ rotate: rollerSpin }} />
          </g>
        ))}

        <motion.g style={{ x: fileX }}>
          <g transform="translate(-6 99.5)">
            <motion.g style={{ skewX: fileSkew, scaleY: fileSquash, originX: 0.5, originY: 1 }} className="[transform-box:fill-box]">
              <path d="M0 0V-30H18L24 -24V0Z" fill="white" {...line} />
              <path d="M18 -30V-24H24" {...thin} />
              <rect x="3.5" y="-22" width="17" height="13" rx="1.5" fill={glass} {...thin} />
              <circle cx="15.5" cy="-18" r="2.2" fill={pink} {...thin} />
              <path d="M3.5 -11.5L8.5 -16L12.5 -12.5L15 -14.5L20.5 -10V-10.5A1.5 1.5 0 0 1 19 -9H5A1.5 1.5 0 0 1 3.5 -10.5Z" fill={mint} {...thin} />
              <path d="M4 -4.5H14" {...thin} strokeOpacity={0.35} />
              <motion.g style={{ y: weightHop }}>
                <path d="M9.6 -36.5A2.4 2.4 0 0 1 14.4 -36.5" {...thin} />
                <path d="M6 -30L8 -36.5H16L18 -30Z" className="fill-zinc-500" {...thin} />
                <path d="M9 -32.5H15" stroke="white" strokeOpacity={0.5} strokeWidth={0.9} strokeLinecap="round" />
              </motion.g>
            </motion.g>
          </g>
        </motion.g>

        {[-1, 1].map((dir) => (
          <Dust key={dir} dir={dir} t={t} />
        ))}

        <motion.g style={{ x: shake, scaleY: gulp, originX: 0.5, originY: 1 }} className="[transform-box:fill-box]">
          <path d={machine.left} className="fill-zinc-300" {...line} />
          <path d={mouth} fill={ink} />
          {[0, 1, 2].map((i) => (
            <Flap key={i} i={i} t={t} />
          ))}
          <g transform={`matrix(-1 -0.75 0 1 ${p(70, 0, 0)})`}>
            <circle cx="6" cy="-55" r="4.6" fill="white" {...thin} />
            <path d="M3.2 -53.4A3.2 3.2 0 0 1 8.8 -53.4" stroke="#e11d48" strokeWidth={0.9} strokeOpacity={0.6} transform="rotate(180 6 -55)" />
            <g transform="translate(6 -55)">
              <motion.g style={{ rotate: needle }}>
                <circle r="4" fill="transparent" />
                <path d="M0 0V-3.3" stroke={ink} strokeWidth={0.9} strokeLinecap="round" />
              </motion.g>
            </g>
            <circle cx="6" cy="-55" r="0.8" fill={ink} />
          </g>
          <path d={machine.top} className="fill-zinc-100" {...line} />
          <path d={machine.front} fill="white" {...line} />

          {[0, 1, 2].map((i) => (
            <Puff key={i} i={i} t={t} />
          ))}
          <path d="M78 38V28H86V38" className="fill-zinc-300" {...line} />
          <ellipse cx="82" cy="28" rx="4" ry="1.6" fill={ink} />

          <g clipPath={`url(#${id}r)`}>
            <motion.g style={{ y: receiptY }}>
              <path d="M97.5 39.3V20.5L99 19.3L100.5 20.5L102 19.3L103.5 20.5L105 19.3L106.5 20.5V39.3Z" fill="white" {...thin} />
              <path d="M99.5 24H104.5M99.5 27H103M99.5 30H104.5" {...thin} strokeWidth={0.9} strokeOpacity={0.4} />
              <path d="M100 33.5L101.5 35L104.5 32" stroke="#16a34a" strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" />
            </motion.g>
          </g>
          <path d="M96 39.3H108" stroke={ink} strokeWidth={2.4} strokeLinecap="round" />

          <motion.circle cx="116" cy="33" r="7" style={{ fill: lamp, opacity: glow }} />
          <ellipse cx="116" cy="37.5" rx="4.5" ry="1.8" fill={ink} />
          <motion.path d="M112 37A4 4 0 0 1 120 37Z" style={{ fill: lamp }} {...thin} />

          <rect x="78" y="49" width="52" height="34" rx="4" fill={glass} />
          <g clipPath={`url(#${id}w)`}>
            <rect x="78" y="49" width="52" height="5" fill={ink} opacity="0.06" />
            <rect x="78" y="80" width="52" height="4" fill={ink} opacity="0.08" />
            <motion.g style={{ opacity: contents }}>
              {pixels.map((px, i) => (
                <Pixel key={i} px={px} t={t} />
              ))}
              {[0, 1, 2, 3].map((c) => (
                <Block key={c} c={c} t={t} />
              ))}
            </motion.g>
            <motion.g style={{ y: scanY, opacity: scanOn }}>
              <rect x="78" y="-7" width="52" height="7" fill={mint} opacity="0.3" />
              <rect x="78" y="-1.2" width="52" height="1.6" fill="white" />
            </motion.g>
            <motion.g style={{ x: crateSlide }}>
              <motion.g style={{ scaleY: crateIn, opacity: crateIn, originX: 0.5, originY: 1 }} className="[transform-box:fill-box]">
                <rect x="92" y="61" width="24" height="22" rx="1.5" fill={butter} {...line} />
                <path d="M100 61V67M108 61V67" {...thin} strokeOpacity={0.4} />
                <rect x="97" y="71" width="14" height="6" rx="1" fill="white" {...thin} />
              </motion.g>
              <motion.rect x="92" y="51" width="12" height="10" rx="1" fill={butter} {...thin} style={{ rotate: flap, opacity: crateIn, originX: 0, originY: 1 }} className="[transform-box:fill-box]" />
              <motion.rect x="104" y="51" width="12" height="10" rx="1" fill={butter} {...thin} style={{ rotate: flapRight, opacity: crateIn, originX: 1, originY: 1 }} className="[transform-box:fill-box]" />
            </motion.g>
            <motion.path d="M0 49L7 49L-3 83L-10 83Z" fill="white" opacity={0.5} style={{ x: glint }} />
          </g>
          <path d="M99 49H109L107 53.5H101Z" fill={ink} />
          <rect x="78" y="49" width="52" height="34" rx="4" {...line} />
          <rect x="80.5" y="51.5" width="47" height="29" rx="2.5" stroke="white" strokeOpacity={0.55} strokeWidth={0.8} />
          {["74 46", "134 46", "74 108", "134 108"].map((c) => (
            <circle key={c} cx={c.split(" ")[0]} cy={c.split(" ")[1]} r="0.9" fill={ink} opacity="0.45" />
          ))}

          <rect x="78" y="89" width="28" height="9" rx="2" fill={ink} />
          <text x="92" y="95.3" textAnchor="middle" fill="white" fontSize="5" fontWeight="700" letterSpacing="0.9" fontFamily="ui-monospace, monospace">
            PACKER
          </text>
          <rect x="78" y="100.5" width="28" height="7" rx="1.5" className="fill-zinc-100" {...thin} />
          <motion.text x="92" y="105.4" textAnchor="middle" fill={ink} fontSize="4.4" fontWeight="600" fontFamily="ui-monospace, monospace">
            {mbText}
          </motion.text>

          <rect x="112" y="84" width="20" height="22" rx="1.5" fill={ink} />
          <path d={poly(p(112, 0, 6), p(132, 0, 6), p(132, -0.5, 6), p(112, -0.5, 6))} className="fill-zinc-300" {...line} />
        </motion.g>

        <motion.ellipse cx="118.4" cy="110" rx="13" ry="3" fill={ink} style={{ x: crateX, y: shadowY, scale: shadow, opacity: shadowOn }} />
        <g clipPath={`url(#${id}c)`}>
          <motion.g style={{ x: crateX, y: crateY, opacity: crateFade }}>
            <motion.g style={{ scaleY: crateSquash, originX: 0.5, originY: 1 }} className="[transform-box:fill-box]">
              <path d={crate.left} fill="#d6bd45" {...line} />
              <path d={crate.top} fill="#f3e08a" {...line} />
              <path d={crate.front} fill={butter} {...line} />
              <path d={`M${p(122, 0, 15)}L${p(122, 0.6, 15)}`} stroke="#c9ab2e" strokeWidth={2.4} />
              <path d={`M${p(122, 0, 15)}V${p(122, 0, 10).split(" ")[1]}`} stroke="#c9ab2e" strokeWidth={2.4} />
              <rect x="115.5" y="104" width="9" height="5" rx="0.8" fill="white" {...thin} strokeWidth={1} />
              <g transform={`matrix(1 0 -1.2 -0.9 ${p(113, 0, 15)})`}>
                <motion.path d="M6 3L9 1L15 5.5" stroke="#16a34a" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" style={{ pathLength: tick, opacity: tick }} />
              </g>
            </motion.g>
          </motion.g>
        </g>

        <motion.g style={{ y: stampY, opacity: stampOn }}>
          <g transform="translate(131.6 104.2)">
            <rect x="-7" y="-4" width="14" height="4" rx="1" fill={ink} />
            <rect x="-5" y="-9" width="10" height="5" rx="1.5" fill={pink} {...thin} />
            <rect x="-1.5" y="-15" width="3" height="6" fill="white" {...thin} />
            <circle cy="-18" r="3.5" fill={pink} {...thin} />
          </g>
        </motion.g>
        {[-172, -145, -35, -8].map((a) => (
          <Spark key={a} angle={a} t={t} />
        ))}
      </svg>
    </div>
  );
}

function Spark({ angle, t }: { angle: number; t: MotionValue<number> }) {
  const x = useTransform(t, [0.88, 0.9], [0, 5], { ease: out });
  const opacity = useTransform(t, [0.879, 0.882, 0.9], [0, 1, 0]);
  return (
    <g transform={`translate(131.6 104.2) rotate(${angle})`}>
      <motion.path d="M8 0H13" stroke="#f59e0b" strokeWidth={1.5} strokeLinecap="round" style={{ x, opacity }} />
    </g>
  );
}

function Flap({ i, t }: { i: number; t: MotionValue<number> }) {
  const s = 0.17 + i * 0.008;
  const push = useTransform(t, [s, s + 0.03, s + 0.1, s + 0.12, s + 0.14, s + 0.16], [0, 1, 1, -0.35, 0.15, 0]);
  const d0 = 0.16 + (i * 0.7) / 3;
  const d1 = d0 + 0.7 / 3 - 0.02;
  const path = useTransform(push, (v) => poly(p(70, d0, 40), p(70 + 6 * v, d0, 6 + 8 * v), p(70 + 6 * v, d1, 6 + 8 * v), p(70, d1, 40)));
  return <motion.path d={path} className="fill-zinc-500" {...thin} />;
}

function Dust({ dir, t }: { dir: number; t: MotionValue<number> }) {
  const f = useTransform(t, [0.985, 1], [0, 1], { ease: out });
  const cx = useTransform(f, (v) => 28 + dir * (13 + 6 * v));
  const r = useTransform(f, (v) => 1 + 1.8 * v);
  const opacity = useTransform(t, [0.984, 0.986, 1], [0, 0.9, 0]);
  return <motion.circle cx={cx} cy="99" r={r} className="fill-zinc-100" stroke={ink} strokeWidth={0.9} style={{ opacity }} />;
}

function Puff({ i, t }: { i: number; t: MotionValue<number> }) {
  const phase = useTransform(t, (v) => (v < 0.28 || v > 0.8 ? -1 : (((v - 0.28) / 0.52) * 5 + i / 3) % 1));
  const cx = useTransform(phase, (f) => 82 + Math.sin(f * 4 + i * 2) * 1.6 + f * 4);
  const cy = useTransform(phase, (f) => 25 - f * 15);
  const r = useTransform(phase, (f) => 1.6 + Math.max(0, f) * 3.6);
  const opacity = useTransform(phase, (f) => (f < 0 ? 0 : Math.sin(f * Math.PI) * 0.95));
  return <motion.circle cx={cx} cy={cy} r={r} className="fill-zinc-100" stroke={ink} strokeWidth={1.1} style={{ opacity }} />;
}

function Pixel({ px, t }: { px: (typeof pixels)[number]; t: MotionValue<number> }) {
  const { start: s, land, merge, packed } = px;
  const x = useTransform(t, [s, s + 0.045, 0.5, 0.56, 0.62, 0.68], [101.75, land.x, land.x, merge.x, merge.x, packed.x], { ease: [out, easeInOut, out, easeInOut, backOut] });
  const y = useTransform(t, [s, s + 0.045, s + 0.053, s + 0.06, 0.5, 0.56, 0.62, 0.68], [44, land.y, land.y - 1.6, land.y, land.y, merge.y, merge.y, packed.y], {
    ease: [easeIn, out, easeIn, easeInOut, out, easeInOut, backOut],
  });
  const rotate = useTransform(t, [s, s + 0.045], [px.spin, 0], { ease: out });
  const edge = useTransform(t, [0.53, 0.57], [1, 0]);
  return <motion.rect width="4.5" height="4.5" rx="0.6" fill={colors[px.c]} stroke={ink} strokeWidth={0.8} style={{ x, y, rotate, strokeOpacity: edge }} className="[transform-box:fill-box] [transform-origin:center]" />;
}

function Block({ c, t }: { c: number; t: MotionValue<number> }) {
  const x = useTransform(t, [0.62, 0.68], [84 + c * 11, 95 + (c % 2) * 9], { ease: backOut });
  const y = useTransform(t, [0.62, 0.68], [73, c < 2 ? 73 : 64], { ease: backOut });
  const opacity = useTransform(t, [0.53, 0.57], [0, 1]);
  return <motion.rect width="9" height="9" rx="1" stroke={ink} strokeWidth={1.1} style={{ x, y, opacity }} />;
}
