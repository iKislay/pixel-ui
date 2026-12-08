export type Box = { x: number; y: number; w: number; h: number };
export type Line = { x1: number; y1: number; x2: number; y2: number };

type Span = { lo: number; size: number };
type Hit = { shift: number; gaps?: [number, number][] };

const hi = (s: Span) => s.lo + s.size;
const marks = (s: Span) => [s.lo, s.lo + s.size / 2, hi(s)];

// one axis: the smallest shift that lines an edge or center up, or repeats or splits a gap between neighbours
function along(m: Span, frame: Span, others: Span[], near: Span[], t: number) {
  const hits: Hit[] = [];
  for (const target of [frame, ...others].flatMap(marks)) for (const e of marks(m)) hits.push({ shift: target - e });
  for (const a of near)
    for (const b of near) {
      const gap = b.lo - hi(a);
      if (a === b || gap <= 0) continue;
      hits.push({ shift: hi(b) + gap - m.lo, gaps: [[hi(a), b.lo], [hi(b), hi(b) + gap]] });
      hits.push({ shift: a.lo - gap - m.size - m.lo, gaps: [[a.lo - gap, a.lo], [hi(a), b.lo]] });
      const room = gap - m.size;
      if (room > 0) {
        const lo = hi(a) + room / 2;
        hits.push({ shift: lo - m.lo, gaps: [[hi(a), lo], [lo + m.size, b.lo]] });
      }
    }
  const best = hits.filter((h) => Math.abs(h.shift) <= t).sort((a, b) => Math.abs(a.shift) - Math.abs(b.shift))[0];
  const moved = { lo: m.lo + (best?.shift ?? 0), size: m.size };
  const lines = best ? [frame, ...others].flatMap(marks).filter((v) => marks(moved).some((e) => Math.abs(e - v) < 0.5)) : [];
  return { lo: moved.lo, lines: [...new Set(lines)], gaps: best?.gaps ?? [] };
}

const overlaps = (a: Span, b: Span) => a.lo < hi(b) && b.lo < hi(a);

// snaps a moving box inside a frame to the frame and its siblings, with the guide lines to draw
export function snap(box: Box, frame: Box, others: Box[], threshold: number) {
  const xs = (b: Box): Span => ({ lo: b.x, size: b.w });
  const ys = (b: Box): Span => ({ lo: b.y, size: b.h });
  // gaps only count between neighbours in the same row or column
  const x = along(xs(box), xs(frame), others.map(xs), others.filter((o) => overlaps(ys(o), ys(box))).map(xs), threshold);
  const y = along(ys(box), ys(frame), others.map(ys), others.filter((o) => overlaps(xs(o), xs(box))).map(ys), threshold);
  const cx = x.lo + box.w / 2;
  const cy = y.lo + box.h / 2;
  const guides: Line[] = [
    ...x.lines.map((v) => ({ x1: v, y1: frame.y, x2: v, y2: frame.y + frame.h })),
    ...y.lines.map((v) => ({ x1: frame.x, y1: v, x2: frame.x + frame.w, y2: v })),
    ...x.gaps.map(([a, b]) => ({ x1: a, y1: cy, x2: b, y2: cy })),
    ...y.gaps.map(([a, b]) => ({ x1: cx, y1: a, x2: cx, y2: b })),
  ];
  return { x: x.lo, y: y.lo, guides };
}
