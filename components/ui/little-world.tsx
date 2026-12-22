"use client";

import { useEffect, useEffectEvent, useRef, type ComponentProps } from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type LittleWorldScene = "launch" | "lighthouse" | "railway" | "funfair" | "drawbridge";
export type LittleWorldTheme = "colour" | "dark" | "paper" | "light" | "blueprint" | "sepia";

export type LittleWorldProps = Omit<ComponentProps<"div">, "children"> & {
  scene: LittleWorldScene;
  theme?: LittleWorldTheme;
  orbit?: boolean;
  drag?: boolean;
  speed?: number;
  turn?: number;
  tilt?: number;
  zoom?: number;
};

type World = { set(options: object): void; dispose(): void };
type Engine = { createWorld(host: HTMLElement, options: object, hooks: object): World };

// degrees per second of the idle orbit, and how long it waits after a drag
const ORBIT = 4;
const REST = 2500;

let loading: Promise<Engine> | undefined;

// the engine bundles its own three.js, so it loads once as a static script from public/
function loadEngine() {
  loading ??= new Promise<Engine>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "/pixel/little-world.js";
    script.onload = () => resolve((window as unknown as { MFWorlds: Engine }).MFWorlds);
    script.onerror = () => {
      loading = undefined;
      reject(new Error("little-world.js failed to load"));
    };
    document.head.append(script);
  });
  return loading;
}

// the engine only takes #rrggbb, and the page may hand back oklch, so let a canvas convert it
function surfaceColours(el: HTMLElement) {
  let node: HTMLElement | null = el;
  let colour = "rgb(255, 255, 255)";
  while (node) {
    const bg = getComputedStyle(node).backgroundColor;
    if (bg && bg !== "transparent" && !/,\s*0\)$|\/\s*0\)$/.test(bg)) {
      colour = bg;
      break;
    }
    node = node.parentElement;
  }
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, 1, 1);
  const rgb = [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  const hex = (c: number[]) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  // the world casts onto the surface, so its shadow is the surface a shade darker
  return { bg: hex(rgb), shadow: hex(rgb.map((v) => v * 0.78)) };
}

export function LittleWorld({
  scene,
  theme = "colour",
  orbit = true,
  drag = true,
  speed = 1,
  turn = 0,
  tilt = 0,
  zoom = 1,
  className,
  ...props
}: LittleWorldProps) {
  const ref = useRef<HTMLDivElement>(null);
  const world = useRef<World | null>(null);
  const angle = useRef(turn);
  const reduce = useReducedMotion();

  const options = useEffectEvent(() => {
    const surface = ref.current ? surfaceColours(ref.current) : { bg: "#ffffff", shadow: "#c7c7c7" };
    return {
      ...(theme === "colour" ? { colour: true } : { theme, colour: false }),
      bg: surface.bg,
      cBg: surface.bg,
      shadow: surface.shadow,
      cShadow: surface.shadow,
      text: false,
      labels: false,
      wheelZoom: false,
      drag,
      speed,
      tilt,
      zoom,
    };
  });
  const moving = useEffectEvent(() => orbit && !reduce);

  useEffect(() => {
    angle.current = turn;
    world.current?.set({ turn });
  }, [turn]);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const host = document.createElement("div");
    host.style.cssText = "position:absolute;inset:0;overflow:hidden;border-radius:inherit";
    root.append(host);
    let live = true;
    let frame = 0;
    let held = 0;
    let last = performance.now();

    const hold = () => (held = Infinity);
    const release = () => (held = performance.now() + REST);
    root.addEventListener("pointerdown", hold);
    window.addEventListener("pointerup", release);

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (world.current && moving() && now > held) {
        angle.current = (angle.current + dt * ORBIT) % 360;
        world.current.set({ turn: angle.current });
      }
      frame = requestAnimationFrame(tick);
    };

    // follow the page when the site flips between light and dark
    const recolour = new MutationObserver(() => world.current?.set(options()));
    recolour.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });

    loadEngine()
      .then((engine) => {
        if (!live) return;
        world.current = engine.createWorld(
          host,
          { scene, turn: angle.current, ...options() },
          // a drag ends somewhere new, so the orbit carries on from there instead of snapping back
          { paused: Boolean(reduce), onView: (view: { turn: number }) => (angle.current = view.turn) },
        );
        host.querySelector(":scope > button")?.remove();
        frame = requestAnimationFrame(tick);
      })
      .catch(console.error);

    return () => {
      live = false;
      cancelAnimationFrame(frame);
      recolour.disconnect();
      root.removeEventListener("pointerdown", hold);
      window.removeEventListener("pointerup", release);
      world.current?.dispose();
      world.current = null;
      host.remove();
    };
  }, [scene, reduce]);

  useEffect(() => {
    world.current?.set(options());
  }, [theme, drag, speed, tilt, zoom]);

  return (
    <div
      ref={ref}
      data-slot="little-world"
      role="img"
      aria-label={`A little ${scene} world`}
      className={cn("relative aspect-[4/3] w-full touch-none", className)}
      {...props}
    />
  );
}
