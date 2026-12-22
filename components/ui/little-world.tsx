"use client";

import { useEffect, useEffectEvent, useRef, type ComponentProps } from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type LittleWorldScene = "launch" | "lighthouse" | "railway" | "funfair" | "drawbridge";
export type LittleWorldTheme = "colour" | "dark" | "paper" | "light" | "blueprint" | "sepia";

export type LittleWorldProps = Omit<ComponentProps<"div">, "children" | "title"> & {
  scene: LittleWorldScene;
  theme?: LittleWorldTheme;
  title?: string;
  body?: string;
  button?: string;
  href?: string;
  text?: boolean;
  font?: "mono" | "sans" | "serif";
  labels?: boolean;
  drag?: boolean;
  speed?: number;
  turn?: number;
  tilt?: number;
  zoom?: number;
};

type World = { set(options: object): void; dispose(): void };
type Engine = {
  SCENES: { id: string; text: { title: string; body: string; button: string } }[];
  createWorld(host: HTMLElement, options: object, hooks: object): World;
};

let loading: Promise<Engine> | undefined;

// the engine bundles its own three.js, so it loads once as a static script from public/
function loadEngine() {
  loading ??= new Promise<Engine>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "/little-world.js";
    script.onload = () => resolve((window as unknown as { MFWorlds: Engine }).MFWorlds);
    script.onerror = () => {
      loading = undefined;
      reject(new Error("little-world.js failed to load"));
    };
    document.head.append(script);
  });
  return loading;
}

export function LittleWorld({
  scene,
  theme = "colour",
  title,
  body,
  button,
  href = "/",
  text = true,
  font = "mono",
  labels = true,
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
  const engine = useRef<Engine | null>(null);
  const reduce = useReducedMotion();

  // unset copy falls back to the scene's own lines, so clearing an override restores them
  const options = useEffectEvent(() => {
    const copy = engine.current?.SCENES.find((s) => s.id === scene)?.text;
    return {
      ...(theme === "colour" ? { colour: true } : { theme, colour: false }),
      textTitle: title ?? copy?.title,
      textBody: body ?? copy?.body,
      textButton: button ?? copy?.button,
      textLink: href,
      text,
      textFont: font,
      labels,
      drag,
      speed,
      turn,
      tilt,
      zoom,
      wheelZoom: false,
    };
  });

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const host = document.createElement("div");
    host.style.cssText = "position:absolute;inset:0;overflow:hidden;border-radius:inherit";
    root.append(host);
    let live = true;
    loadEngine()
      .then((loaded) => {
        if (!live) return;
        engine.current = loaded;
        world.current = loaded.createWorld(host, { scene, ...options() }, { paused: Boolean(reduce) });
      })
      .catch(console.error);
    return () => {
      live = false;
      world.current?.dispose();
      world.current = null;
      host.remove();
    };
  }, [scene, reduce]);

  useEffect(() => {
    world.current?.set(options());
  }, [theme, title, body, button, href, text, font, labels, drag, speed, turn, tilt, zoom]);

  return (
    <div
      ref={ref}
      data-slot="little-world"
      className={cn("relative aspect-[4/3] w-full overflow-hidden rounded-xl", className)}
      {...props}
    />
  );
}
