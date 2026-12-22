"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

export type WorkflowTone = "blue" | "violet" | "orange" | "green" | "red" | "gray";

export type WorkflowNode = {
  id: string;
  parent?: string;
  branch?: string;
  type: string;
  group?: string;
  title: string;
  detail?: string;
  icon?: ReactNode;
  tone?: WorkflowTone;
};

export type WorkflowCanvasProps = Omit<ComponentProps<"div">, "onSelect"> & {
  nodes: WorkflowNode[];
  path?: string[];
  onSelect?: (id: string | null) => void;
};

type Point = { x: number; y: number };
type Camera = Point & { k: number };
type Status = "running" | "done" | "skipped";
type Run = {
  phase: "idle" | "running" | "done";
  nodes: Record<string, Status>;
  edges: Record<string, "flowing" | "done">;
  elapsed?: number;
};

const NODE_W = 264;
const NODE_H = 92;
const GAP_X = 56;
const GAP_Y = 72;
const GRID = 8;
const MIN_ZOOM = 0.4;
const MAX_ZOOM = 2;
const FIT_PADDING = 48;
const DRAG_THRESHOLD = 3;
const STEP_MS = 620;
const EDGE_MS = 460;
const IDLE_RUN: Run = { phase: "idle", nodes: {}, edges: {} };

const TONES: Record<WorkflowTone, string> = {
  blue: "bg-sky-50 text-sky-600 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30",
  violet: "bg-violet-50 text-violet-600 ring-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/30",
  orange: "bg-orange-50 text-orange-600 ring-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:ring-orange-500/30",
  green: "bg-emerald-50 text-emerald-600 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30",
  red: "bg-rose-50 text-rose-600 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30",
  gray: "bg-muted text-muted-foreground ring-border",
};

const BRANCH_TONES = {
  yes: "bg-emerald-50 text-emerald-600 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30",
  no: "bg-rose-50 text-rose-600 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30",
  other: "bg-background text-muted-foreground ring-border",
};

function branchTone(label: string) {
  if (/^(yes|true|pass)/i.test(label)) return BRANCH_TONES.yes;
  if (/^(no|false|fail)/i.test(label)) return BRANCH_TONES.no;
  return BRANCH_TONES.other;
}

const REDUCED = "(prefers-reduced-motion: reduce)";

function subscribeReduced(onChange: () => void) {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function useReducedMotion() {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const snap = (v: number) => Math.round(v / GRID) * GRID;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function tween(ms: number, onFrame: (t: number) => void) {
  let raf = 0;
  const start = performance.now();
  const tick = (now: number) => {
    const t = Math.min(1, (now - start) / ms);
    onFrame(1 - Math.pow(1 - t, 4));
    if (t < 1) raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}

// tidy tree: leaves take the next column, parents center over their children
function layout(nodes: WorkflowNode[]) {
  const children = new Map<string | undefined, WorkflowNode[]>();
  for (const node of nodes) {
    const list = children.get(node.parent) ?? [];
    list.push(node);
    children.set(node.parent, list);
  }
  const positions = new Map<string, Point>();
  const depths = new Map<string, number>();
  let column = 0;
  const place = (node: WorkflowNode, depth: number): number => {
    const kids = children.get(node.id) ?? [];
    const x = kids.length
      ? kids.map((kid) => place(kid, depth + 1)).reduce((a, b) => a + b) / kids.length
      : column++ * (NODE_W + GAP_X);
    positions.set(node.id, { x, y: depth * (NODE_H + GAP_Y) });
    depths.set(node.id, depth);
    return x;
  };
  for (const root of children.get(undefined) ?? []) place(root, 0);
  return { positions, depths, children };
}

function edgeGeometry(a: Point, b: Point) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (Math.abs(dx) < 1 && dy > 0) {
    return { d: `M${a.x} ${a.y}V${b.y - 1}`, label: { x: a.x, y: a.y + dy / 2 } };
  }
  if (dy < 28) {
    const bend = Math.max(48, Math.abs(dy) / 2);
    return {
      d: `M${a.x} ${a.y}C${a.x} ${a.y + bend} ${b.x} ${b.y - bend} ${b.x} ${b.y - 1}`,
      label: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    };
  }
  const mid = a.y + dy / 2;
  const r = Math.min(14, Math.abs(dx) / 2, dy / 2);
  const sx = Math.sign(dx);
  return {
    d: `M${a.x} ${a.y}V${mid - r}Q${a.x} ${mid} ${a.x + sx * r} ${mid}H${b.x - sx * r}Q${b.x} ${mid} ${b.x} ${mid + r}V${b.y - 1}`,
    label: { x: (a.x + b.x) / 2, y: mid },
  };
}

export function WorkflowCanvas({
  nodes,
  path,
  onSelect,
  className,
  ...props
}: WorkflowCanvasProps) {
  const reduced = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef(new Map<string, HTMLDivElement>());
  const cancelCamera = useRef<() => void>(() => {});
  const userMovedCamera = useRef(false);
  const runToken = useRef(0);

  const { positions: laidOut, depths, children } = useMemo(() => layout(nodes), [nodes]);
  const [moved, setMoved] = useState<Record<string, Point>>({});
  const [camera, setCamera] = useState<Camera>({ x: 0, y: 0, k: 1 });
  const cameraRef = useRef(camera);
  useLayoutEffect(() => {
    cameraRef.current = camera;
  });
  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ id: string; tilt: number } | null>(null);
  const [panning, setPanning] = useState(false);
  const [run, setRun] = useState<Run>(IDLE_RUN);
  const [announcement, setAnnouncement] = useState("");

  const visible = useMemo(() => nodes.filter((node) => laidOut.has(node.id)), [nodes, laidOut]);
  const byId = useMemo(() => new Map(visible.map((node) => [node.id, node])), [visible]);
  const positionOf = useCallback(
    (id: string) => moved[id] ?? laidOut.get(id) ?? { x: 0, y: 0 },
    [moved, laidOut],
  );

  const runPath = useMemo(() => {
    if (path?.length) return path.filter((id) => byId.has(id));
    const route: string[] = [];
    let current = children.get(undefined)?.[0];
    while (current) {
      route.push(current.id);
      current = children.get(current.id)?.[0];
    }
    return route;
  }, [path, byId, children]);

  const select = useCallback(
    (id: string | null) => {
      setSelected(id);
      onSelect?.(id);
    },
    [onSelect],
  );

  const moveCamera = useCallback(
    (to: Camera, animate = true) => {
      cancelCamera.current();
      if (!animate || reduced) {
        setCamera(to);
        return;
      }
      const from = cameraRef.current;
      cancelCamera.current = tween(420, (t) =>
        setCamera({
          x: from.x + (to.x - from.x) * t,
          y: from.y + (to.y - from.y) * t,
          k: from.k + (to.k - from.k) * t,
        }),
      );
    },
    [reduced],
  );

  const fitCamera = useCallback((): Camera | null => {
    const root = rootRef.current;
    if (!root || !visible.length) return null;
    const xs = visible.map((node) => positionOf(node.id).x);
    const ys = visible.map((node) => positionOf(node.id).y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const width = Math.max(...xs) + NODE_W - minX;
    const height = Math.max(...ys) + NODE_H - minY;
    const k = clamp(
      Math.min(
        (root.clientWidth - FIT_PADDING * 2) / width,
        (root.clientHeight - FIT_PADDING * 2) / height,
        1,
      ),
      MIN_ZOOM,
      MAX_ZOOM,
    );
    return {
      k,
      x: (root.clientWidth - width * k) / 2 - minX * k,
      y: (root.clientHeight - height * k) / 2 - minY * k,
    };
  }, [visible, positionOf]);

  const fit = useCallback(() => {
    const to = fitCamera();
    if (to) moveCamera(to);
  }, [fitCamera, moveCamera]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const refit = () => {
      if (userMovedCamera.current) return;
      const to = fitCamera();
      if (to) setCamera(to);
      setReady(true);
    };
    refit();
    const observer = new ResizeObserver(refit);
    observer.observe(root);
    return () => observer.disconnect();
  }, [fitCamera]);

  useEffect(() => {
    if (!ready || reduced || !worldRef.current) return;
    const world = worldRef.current;
    world.querySelectorAll<HTMLElement>("[data-slot='workflow-node']").forEach((el) => {
      const depth = Number(el.dataset.depth);
      el.animate(
        [
          { opacity: 0, transform: "translateY(8px) scale(0.97)", filter: "blur(2px)" },
          { opacity: 1, transform: "none", filter: "blur(0)" },
        ],
        { duration: 420, delay: depth * 90, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" },
      );
    });
    world.querySelectorAll<SVGPathElement>("[data-slot='workflow-edge']").forEach((el) => {
      const depth = Number(el.dataset.depth);
      el.animate([{ strokeDasharray: "0 1" }, { strokeDasharray: "1 0" }], {
        duration: 360,
        delay: depth * 90 + 160,
        easing: "cubic-bezier(0.65, 0, 0.35, 1)",
        fill: "backwards",
      });
    });
    world.querySelectorAll<HTMLElement>("[data-slot='workflow-branch']").forEach((el) => {
      const depth = Number(el.dataset.depth);
      el.animate(
        [
          { opacity: 0, transform: "translate(-50%, -50%) scale(0.6)" },
          { opacity: 1, transform: "translate(-50%, -50%) scale(1)" },
        ],
        { duration: 320, delay: depth * 90 + 360, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "backwards" },
      );
    });
    // only the first paint plays the entrance
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      cancelCamera.current();
      userMovedCamera.current = true;
      const rect = root.getBoundingClientRect();
      const px = event.clientX - rect.left;
      const py = event.clientY - rect.top;
      setCamera((cam) => {
        if (!event.ctrlKey && !event.metaKey) {
          return { ...cam, x: cam.x - event.deltaX, y: cam.y - event.deltaY };
        }
        const k = clamp(cam.k * Math.exp(-event.deltaY * 0.01), MIN_ZOOM, MAX_ZOOM);
        return { k, x: px - (px - cam.x) * (k / cam.k), y: py - (py - cam.y) * (k / cam.k) };
      });
    };
    root.addEventListener("wheel", onWheel, { passive: false });
    return () => root.removeEventListener("wheel", onWheel);
  }, []);

  useEffect(() => () => {
    runToken.current++;
    cancelCamera.current();
  }, []);

  const zoomBy = (factor: number) => {
    const root = rootRef.current;
    if (!root) return;
    userMovedCamera.current = true;
    const px = root.clientWidth / 2;
    const py = root.clientHeight / 2;
    const k = clamp(camera.k * factor, MIN_ZOOM, MAX_ZOOM);
    moveCamera({ k, x: px - (px - camera.x) * (k / camera.k), y: py - (py - camera.y) * (k / camera.k) });
  };

  // carries a flicked pan on with exponential decay, in px per ms
  const glide = (vx: number, vy: number) => {
    let raf = 0;
    let previous = performance.now();
    const step = (now: number) => {
      const dt = now - previous;
      previous = now;
      const decay = Math.exp(-dt / 160);
      vx *= decay;
      vy *= decay;
      setCamera((cam) => ({ ...cam, x: cam.x + vx * dt, y: cam.y + vy * dt }));
      if (Math.hypot(vx, vy) > 0.02) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    cancelCamera.current = () => cancelAnimationFrame(raf);
  };

  const zoomToNode = (id: string) => {
    const root = rootRef.current;
    if (!root) return;
    userMovedCamera.current = true;
    const p = positionOf(id);
    const k = clamp(Math.max(camera.k, 1.25), MIN_ZOOM, MAX_ZOOM);
    moveCamera({
      k,
      x: root.clientWidth / 2 - (p.x + NODE_W / 2) * k,
      y: root.clientHeight / 2 - (p.y + NODE_H / 2) * k,
    });
  };

  const onCanvasPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || event.target !== event.currentTarget) return;
    cancelCamera.current();
    userMovedCamera.current = true;
    const start = { x: event.clientX, y: event.clientY, cx: camera.x, cy: camera.y };
    let movedFar = false;
    const sample = { x: event.clientX, y: event.clientY, t: performance.now(), vx: 0, vy: 0 };
    const el = event.currentTarget;
    el.setPointerCapture(event.pointerId);
    setPanning(true);
    const onMove = (e: PointerEvent) => {
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (Math.hypot(dx, dy) > DRAG_THRESHOLD) movedFar = true;
      const now = performance.now();
      const dt = Math.max(1, now - sample.t);
      sample.vx = sample.vx * 0.2 + ((e.clientX - sample.x) / dt) * 0.8;
      sample.vy = sample.vy * 0.2 + ((e.clientY - sample.y) / dt) * 0.8;
      Object.assign(sample, { x: e.clientX, y: e.clientY, t: now });
      setCamera((cam) => ({ ...cam, x: start.cx + dx, y: start.cy + dy }));
    };
    const onUp = () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      setPanning(false);
      if (!movedFar) select(null);
      else if (!reduced && performance.now() - sample.t < 60) glide(sample.vx, sample.vy);
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
  };

  const onNodePointerDown = (id: string, event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    const el = event.currentTarget;
    el.setPointerCapture(event.pointerId);
    const origin = positionOf(id);
    const start = { x: event.clientX, y: event.clientY };
    const k = camera.k;
    let dragging = false;
    let last = event.clientX;
    let tilt = 0;
    let current = origin;
    const onMove = (e: PointerEvent) => {
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (!dragging && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      dragging = true;
      tilt = reduced ? 0 : clamp(tilt * 0.7 + (e.clientX - last) * 0.35, -5, 5);
      last = e.clientX;
      current = { x: origin.x + dx / k, y: origin.y + dy / k };
      setMoved((all) => ({ ...all, [id]: current }));
      setDrag({ id, tilt });
    };
    const onUp = () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      setDrag(null);
      if (!dragging) {
        select(id);
        return;
      }
      const target = { x: snap(current.x), y: snap(current.y) };
      if (reduced) {
        setMoved((all) => ({ ...all, [id]: target }));
        return;
      }
      const from = current;
      tween(180, (t) =>
        setMoved((all) => ({
          ...all,
          [id]: { x: from.x + (target.x - from.x) * t, y: from.y + (target.y - from.y) * t },
        })),
      );
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
  };

  const ensureVisible = (id: string) => {
    const root = rootRef.current;
    if (!root) return;
    const p = positionOf(id);
    const left = p.x * camera.k + camera.x;
    const top = p.y * camera.k + camera.y;
    const right = left + NODE_W * camera.k;
    const bottom = top + NODE_H * camera.k;
    const pad = 24;
    let dx = 0;
    let dy = 0;
    if (left < pad) dx = pad - left;
    else if (right > root.clientWidth - pad) dx = root.clientWidth - pad - right;
    if (top < pad) dy = pad - top;
    else if (bottom > root.clientHeight - pad) dy = root.clientHeight - pad - bottom;
    if (dx || dy) moveCamera({ ...camera, x: camera.x + dx, y: camera.y + dy });
  };

  const focusNode = (id: string | undefined) => {
    if (!id) return;
    nodeRefs.current.get(id)?.focus({ preventScroll: true });
    ensureVisible(id);
  };

  const onNodeKeyDown = (node: WorkflowNode, event: ReactKeyboardEvent<HTMLDivElement>) => {
    const arrows: Record<string, Point> = {
      ArrowUp: { x: 0, y: -1 },
      ArrowDown: { x: 0, y: 1 },
      ArrowLeft: { x: -1, y: 0 },
      ArrowRight: { x: 1, y: 0 },
    };
    const arrow = arrows[event.key];
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      select(selected === node.id ? null : node.id);
    } else if (event.key === "Escape") {
      select(null);
    } else if (arrow && event.shiftKey) {
      event.preventDefault();
      const p = positionOf(node.id);
      setMoved((all) => ({ ...all, [node.id]: { x: snap(p.x) + arrow.x * GRID, y: snap(p.y) + arrow.y * GRID } }));
    } else if (arrow) {
      event.preventDefault();
      if (arrow.y < 0) return focusNode(node.parent);
      if (arrow.y > 0) {
        const kids = children.get(node.id) ?? [];
        return focusNode((kids.find((kid) => runPath.includes(kid.id)) ?? kids[0])?.id);
      }
      const depth = depths.get(node.id);
      const x = positionOf(node.id).x;
      const row = visible
        .filter((other) => depths.get(other.id) === depth && other.id !== node.id)
        .map((other) => ({ id: other.id, dx: positionOf(other.id).x - x }))
        .filter((other) => Math.sign(other.dx) === arrow.x)
        .sort((a, b) => Math.abs(a.dx) - Math.abs(b.dx));
      focusNode(row[0]?.id);
    }
  };

  const startRun = async () => {
    const token = ++runToken.current;
    const live = () => runToken.current === token;
    const onPath = new Set(runPath);
    const skipSubtree = (id: string, into: Record<string, Status>) => {
      into[id] = "skipped";
      for (const kid of children.get(id) ?? []) skipSubtree(kid.id, into);
    };
    const startedAt = performance.now();
    setRun({ phase: "running", nodes: {}, edges: {} });
    await wait(reduced ? 0 : 120);
    for (let i = 0; i < runPath.length; i++) {
      const id = runPath[i];
      if (!live()) return;
      setAnnouncement(`Running ${byId.get(id)?.title ?? id}`);
      setRun((r) => ({ ...r, nodes: { ...r.nodes, [id]: "running" } }));
      await wait(STEP_MS);
      if (!live()) return;
      setRun((r) => {
        const next = { ...r.nodes, [id]: "done" as Status };
        for (const kid of children.get(id) ?? []) if (!onPath.has(kid.id)) skipSubtree(kid.id, next);
        return { ...r, nodes: next };
      });
      const following = runPath[i + 1];
      if (!following) break;
      setRun((r) => ({ ...r, edges: { ...r.edges, [following]: "flowing" } }));
      await wait(reduced ? 0 : EDGE_MS);
      if (!live()) return;
      setRun((r) => ({ ...r, edges: { ...r.edges, [following]: "done" } }));
    }
    if (!live()) return;
    setRun((r) => ({ ...r, phase: "done", elapsed: performance.now() - startedAt }));
    setAnnouncement(`Run finished after ${runPath.length} steps`);
  };

  const litEdges = new Set<string>();
  for (const id of [hovered, selected]) {
    if (!id) continue;
    for (const kid of children.get(id) ?? []) litEdges.add(kid.id);
    for (let node = byId.get(id); node?.parent; node = byId.get(node.parent)) litEdges.add(node.id);
  }

  const edges = visible
    .filter((node) => node.parent && byId.has(node.parent))
    .map((node) => {
      const from = positionOf(node.parent!);
      const to = positionOf(node.id);
      const geometry = edgeGeometry(
        { x: from.x + NODE_W / 2, y: from.y + NODE_H },
        { x: to.x + NODE_W / 2, y: to.y },
      );
      return { node, ...geometry };
    });

  const patternSize = 12 * camera.k;

  return (
    <div
      ref={rootRef}
      data-slot="workflow-canvas"
      role="group"
      aria-roledescription="workflow canvas"
      aria-label="Workflow"
      onPointerDown={onCanvasPointerDown}
      onDoubleClick={(e) => {
        if (e.target !== e.currentTarget) return;
        userMovedCamera.current = false;
        fit();
      }}
      className={cn(
        "relative isolate h-[560px] w-full touch-none overflow-hidden rounded-2xl border bg-background select-none",
        panning ? "cursor-grabbing" : "cursor-grab",
        className,
      )}
      {...props}
    >
      <svg aria-hidden className="pointer-events-none absolute inset-0 -z-10 size-full">
        <defs>
          <pattern
            id="workflow-hatch"
            width={patternSize}
            height={patternSize}
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${camera.x} ${camera.y})`}
          >
            <path
              d={`M0 ${patternSize}L${patternSize} 0`}
              className="stroke-foreground/[0.06]"
              strokeWidth={1}
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#workflow-hatch)" />
      </svg>

      <div
        ref={worldRef}
        className={cn("pointer-events-none absolute top-0 left-0 origin-top-left", !ready && "opacity-0")}
        style={{ transform: `translate(${camera.x}px, ${camera.y}px) scale(${camera.k})` }}
      >
        <svg aria-hidden className="absolute top-0 left-0 size-px overflow-visible">
          {edges.map(({ node, d }) => {
            const lit = litEdges.has(node.id);
            const flow = run.edges[node.id];
            const skipped = run.nodes[node.id] === "skipped";
            return (
              <g
                key={node.id}
                className={cn(
                  "transition-opacity duration-300 motion-reduce:transition-none",
                  skipped && "opacity-35",
                )}
              >
                <path
                  data-slot="workflow-edge"
                  data-depth={depths.get(node.id)}
                  d={d}
                  pathLength={1}
                  fill="none"
                  strokeWidth={1.25}
                  strokeLinecap="round"
                  className={cn(
                    "transition-[stroke] duration-200",
                    lit ? "stroke-foreground/45" : "stroke-foreground/20",
                  )}
                />
                <path
                  d={d}
                  pathLength={1}
                  fill="none"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeDasharray="1 1"
                  strokeDashoffset={flow ? 0 : 1}
                  className="stroke-primary drop-shadow-[0_0_4px_var(--primary)]"
                  style={{
                    transition: flow && !reduced ? `stroke-dashoffset ${EDGE_MS}ms cubic-bezier(0.65, 0, 0.35, 1)` : "none",
                  }}
                />
              </g>
            );
          })}
          {edges.map(({ node }) => {
            const to = positionOf(node.id);
            const x = to.x + NODE_W / 2;
            const y = to.y;
            return (
              <path
                key={node.id}
                d={`M${x - 3.5} ${y - 6}L${x} ${y - 1.5}L${x + 3.5} ${y - 6}`}
                fill="none"
                strokeWidth={1.25}
                strokeLinecap="round"
                strokeLinejoin="round"
                className={cn(
                  "transition-[stroke,opacity] duration-300",
                  run.edges[node.id] === "done"
                    ? "stroke-primary"
                    : litEdges.has(node.id)
                      ? "stroke-foreground/55"
                      : "stroke-foreground/30",
                  run.nodes[node.id] === "skipped" && "opacity-35",
                )}
              />
            );
          })}
        </svg>

        {!reduced &&
          edges.map(({ node, d }) =>
            run.edges[node.id] === "flowing" ? (
              <span
                key={node.id}
                aria-hidden
                className="absolute top-0 left-0 size-2 rounded-full bg-primary shadow-[0_0_0_3px_color-mix(in_oklab,var(--primary)_22%,transparent),0_0_14px_2px_var(--primary)]"
                style={{
                  offsetPath: `path('${d}')`,
                  offsetRotate: "0deg",
                  animation: `workflow-travel ${EDGE_MS}ms cubic-bezier(0.65, 0, 0.35, 1) forwards`,
                }}
              />
            ) : null,
          )}

        {edges.map(({ node, label }) =>
          node.branch ? (
            <span
              key={node.id}
              data-slot="workflow-branch"
              data-depth={depths.get(node.id)}
              className={cn(
                "absolute rounded-md px-1.5 py-px font-mono text-[9.5px] leading-4 font-medium tracking-wider uppercase ring-1 transition-[opacity,scale] duration-300",
                branchTone(node.branch),
                run.nodes[node.id] === "skipped" && "opacity-40",
                run.edges[node.id] && "scale-110",
              )}
              style={{ left: label.x, top: label.y, transform: "translate(-50%, -50%)" }}
            >
              {node.branch}
            </span>
          ) : null,
        )}

        {visible.map((node) => {
          const p = positionOf(node.id);
          const status = run.nodes[node.id];
          const isSelected = selected === node.id;
          const isDragging = drag?.id === node.id;
          return (
            <div
              key={node.id}
              ref={(el) => {
                if (el) nodeRefs.current.set(node.id, el);
                else nodeRefs.current.delete(node.id);
              }}
              data-slot="workflow-node"
              data-depth={depths.get(node.id)}
              data-status={status}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              aria-label={`${node.type}: ${node.title}${node.detail ? `, ${node.detail}` : ""}${status ? `, ${status}` : ""}`}
              onPointerDown={(e) => onNodePointerDown(node.id, e)}
              onPointerEnter={() => setHovered(node.id)}
              onPointerLeave={() => setHovered((h) => (h === node.id ? null : h))}
              onKeyDown={(e) => onNodeKeyDown(node, e)}
              onDoubleClick={(e) => {
                e.stopPropagation();
                zoomToNode(node.id);
              }}
              className={cn(
                "group/node pointer-events-auto absolute top-0 left-0 flex flex-col rounded-[14px] bg-muted/80 p-[3px] outline-none backdrop-blur-sm",
                "shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.04)] transition-[transform,box-shadow,opacity,filter] duration-200 ease-out motion-reduce:transition-none",
                "focus-visible:shadow-[0_0_0_1px_var(--border),0_0_0_4px_color-mix(in_oklab,var(--ring)_35%,transparent)]",
                isDragging ? "z-20 cursor-grabbing" : "cursor-pointer hover:shadow-[0_0_0_1px_color-mix(in_oklab,var(--foreground)_16%,transparent),0_4px_12px_-4px_rgb(0_0_0/0.12)]",
                isSelected && "shadow-[0_0_0_1.5px_var(--primary),0_0_0_5px_color-mix(in_oklab,var(--primary)_16%,transparent)] hover:shadow-[0_0_0_1.5px_var(--primary),0_0_0_5px_color-mix(in_oklab,var(--primary)_16%,transparent)]",
                status === "running" && "shadow-[0_0_0_1px_color-mix(in_oklab,var(--primary)_22%,transparent),0_0_28px_-6px_color-mix(in_oklab,var(--primary)_50%,transparent)]",
                status === "skipped" && "opacity-45 grayscale",
              )}
              style={{
                width: NODE_W,
                height: NODE_H,
                translate: `${p.x}px ${p.y}px`,
                transform: isDragging
                  ? `rotate(${drag.tilt}deg) scale(1.025)`
                  : status === "running"
                    ? "scale(1.015)"
                    : undefined,
                boxShadow: isDragging ? "0 0 0 1px var(--border), 0 18px 40px -12px rgb(0 0 0 / 0.25)" : undefined,
              }}
            >
              <span
                aria-hidden
                className={cn(
                  "pointer-events-none absolute -inset-px rounded-[15px] p-[1.5px] transition-opacity duration-300",
                  status === "running" ? "opacity-100" : "opacity-0",
                )}
                style={{
                  background:
                    "conic-gradient(from var(--workflow-angle), transparent 0deg, color-mix(in oklab, var(--primary) 18%, transparent) 150deg, var(--primary) 330deg, transparent 360deg)",
                  mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
                  animation: reduced ? undefined : "workflow-sweep 1.1s linear infinite",
                  animationPlayState: status === "running" ? "running" : "paused",
                }}
              />
              <div className="flex h-6 shrink-0 items-center justify-between gap-2 px-2.5 font-mono text-[10px] tracking-[0.08em] text-muted-foreground uppercase">
                <span className="truncate">{node.type}</span>
                <span className="flex min-w-0 items-center gap-1.5">
                  {node.group && <span className="truncate">{node.group}</span>}
                  {status === "done" && (
                    <span
                      aria-hidden
                      className="grid size-3.5 shrink-0 place-items-center rounded-full bg-emerald-500 text-white motion-safe:animate-[workflow-pop_360ms_cubic-bezier(0.34,1.56,0.64,1)]"
                    >
                      <svg viewBox="0 0 12 12" className="size-2.5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 6.2 5 8l4-4.2" />
                      </svg>
                    </span>
                  )}
                </span>
              </div>
              <div className="flex min-h-0 flex-1 flex-col justify-center gap-1.5 rounded-[11px] bg-background px-3 shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.05)]">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "relative grid size-[22px] shrink-0 place-items-center rounded-md ring-1 [&_svg]:size-3.5",
                      TONES[node.tone ?? "gray"],
                    )}
                  >
                    {node.icon}
                  </span>
                  <span className="truncate text-[13px] font-medium text-foreground">{node.title}</span>
                </div>
                {node.detail && (
                  <span className="truncate text-[11.5px] text-muted-foreground">{node.detail}</span>
                )}
              </div>
              <span
                aria-hidden
                className={cn(
                  "absolute -bottom-1 left-1/2 size-2 -translate-x-1/2 rounded-full bg-background ring-1 transition-[scale,box-shadow,background-color] duration-200",
                  "group-hover/node:scale-125",
                  status === "done" || isSelected ? "bg-primary ring-primary" : "ring-foreground/35",
                )}
              />
            </div>
          );
        })}
      </div>

      {run.phase === "done" && (
        <div
          key={run.elapsed}
          data-slot="workflow-summary"
          className="pointer-events-none absolute bottom-14 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-background/85 py-1 pr-2.5 pl-1.5 text-[11px] text-muted-foreground shadow-[0_0_0_1px_var(--border),0_4px_14px_-6px_rgb(0_0_0/0.15)] backdrop-blur-md motion-safe:animate-[workflow-rise_320ms_cubic-bezier(0.22,1,0.36,1)]"
        >
          <span className="grid size-3.5 place-items-center rounded-full bg-emerald-500 text-white">
            <svg viewBox="0 0 12 12" className="size-2.5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 6.2 5 8l4-4.2" />
            </svg>
          </span>
          <span className="font-medium text-foreground">{runPath.length} steps passed</span>
          {Object.values(run.nodes).some((s) => s === "skipped") && (
            <span>· {Object.values(run.nodes).filter((s) => s === "skipped").length} skipped</span>
          )}
          <span className="font-mono tabular-nums">· {((run.elapsed ?? 0) / 1000).toFixed(1)}s</span>
        </div>
      )}

      <div
        data-slot="workflow-toolbar"
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute bottom-3 left-1/2 flex -translate-x-1/2 cursor-default items-center gap-0.5 rounded-xl bg-background/85 p-1 shadow-[0_0_0_1px_var(--border),0_6px_20px_-8px_rgb(0_0_0/0.18)] backdrop-blur-md"
      >
        <ToolbarButton label="Zoom out" onClick={() => zoomBy(1 / 1.2)} disabled={camera.k <= MIN_ZOOM + 0.001}>
          <path d="M4 8h8" />
        </ToolbarButton>
        <button
          type="button"
          aria-label="Reset zoom to 100%"
          onClick={() => zoomBy(1 / camera.k)}
          className="h-7 w-12 rounded-lg font-mono text-[11px] text-muted-foreground tabular-nums transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {Math.round(camera.k * 100)}%
        </button>
        <ToolbarButton label="Zoom in" onClick={() => zoomBy(1.2)} disabled={camera.k >= MAX_ZOOM - 0.001}>
          <path d="M4 8h8M8 4v8" />
        </ToolbarButton>
        <span aria-hidden className="mx-1 h-4 w-px bg-border" />
        <ToolbarButton
          label="Fit to view"
          onClick={() => {
            userMovedCamera.current = false;
            fit();
          }}
        >
          <path d="M3 6V4a1 1 0 0 1 1-1h2M10 3h2a1 1 0 0 1 1 1v2M13 10v2a1 1 0 0 1-1 1h-2M6 13H4a1 1 0 0 1-1-1v-2" />
        </ToolbarButton>
        <span aria-hidden className="mx-1 h-4 w-px bg-border" />
        <button
          type="button"
          onClick={startRun}
          disabled={run.phase === "running" || !runPath.length}
          className="flex h-7 min-w-[92px] items-center justify-center gap-1.5 rounded-lg bg-foreground px-2.5 text-xs font-medium text-background transition-[transform,opacity,background-color] duration-150 hover:bg-foreground/90 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none active:scale-[0.96] disabled:opacity-70"
        >
          {run.phase === "running" ? (
            <span aria-hidden className="size-3 rounded-full border-[1.5px] border-background/30 border-t-background motion-safe:animate-spin" />
          ) : (
            <svg aria-hidden viewBox="0 0 12 12" className="size-3" fill="currentColor">
              {run.phase === "done" ? (
                <path d="M6 1.5a4.5 4.5 0 1 0 4.3 3.2l-1.2.4A3.2 3.2 0 1 1 6 2.8V4.5l2.6-2.2L6 0z" />
              ) : (
                <path d="M3.5 2.1v7.8a.5.5 0 0 0 .76.43l6.3-3.9a.5.5 0 0 0 0-.86l-6.3-3.9a.5.5 0 0 0-.76.43z" />
              )}
            </svg>
          )}
          {run.phase === "running" ? "Running" : run.phase === "done" ? "Run again" : "Test run"}
        </button>
      </div>

      <span aria-live="polite" className="sr-only">
        {announcement}
      </span>
      <style>
        {"@property --workflow-angle{syntax:'<angle>';inherits:false;initial-value:0deg}" +
          "@keyframes workflow-sweep{to{--workflow-angle:360deg}}" +
          "@keyframes workflow-pop{from{transform:scale(0);opacity:0}}" +
          "@keyframes workflow-travel{from{offset-distance:0%}80%{opacity:1}to{offset-distance:100%;opacity:0}}" +
          "@keyframes workflow-rise{from{opacity:0;transform:translateY(6px) scale(0.96)}}"}
      </style>
    </div>
  );
}

function ToolbarButton({
  label,
  children,
  ...props
}: ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      className="grid size-7 place-items-center rounded-lg text-muted-foreground transition-[color,background-color,transform] duration-150 hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none active:scale-90 disabled:pointer-events-none disabled:opacity-40"
      {...props}
    >
      <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        {children}
      </svg>
    </button>
  );
}
