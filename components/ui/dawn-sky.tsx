import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const SKIES = {
  dawn: { sky: "linear-gradient(180deg,#6f8fb3 0%,#a9b9c9 26%,#f3d3a4 55%,#f8e5b8 70%)", cloud: "#ffd6a3", far: "#a9b47c", near: "#6f8a4e" },
  day: { sky: "linear-gradient(180deg,#4f8fe0 0%,#8fbef0 40%,#dcefff 70%)", cloud: "#ffffff", far: "#9cc48a", near: "#5f9455" },
  dusk: { sky: "linear-gradient(180deg,#1f2150 0%,#5b4a86 35%,#e08a76 62%,#f4b183 72%)", cloud: "#f2a58f", far: "#4d4566", near: "#2c2a44" },
};

export type DawnSkyProps = ComponentProps<"div"> & {
  variant?: keyof typeof SKIES;
};

const blob = (color: string, x: number, y: number, w: number, h: number) =>
  `radial-gradient(${w}% ${h}% at ${x}% ${y}%, ${color} 0%, transparent 70%)`;

export function DawnSky({ variant = "dawn", className, style, ...props }: DawnSkyProps) {
  const { sky, cloud, far, near } = SKIES[variant];
  return (
    <div data-slot="dawn-sky" aria-hidden className={cn("relative size-full overflow-hidden", className)} style={{ background: sky, ...style }} {...props}>
      <style>{`@keyframes dawn-sky-drift { from { translate: -4% 0 } to { translate: 4% 0 } }`}</style>
      <div
        className="absolute -inset-x-[8%] inset-y-0 blur-2xl [animation:dawn-sky-drift_40s_ease-in-out_infinite_alternate] motion-reduce:[animation:none]"
        style={{
          background: [blob(cloud, 52, 14, 18, 14), blob(cloud, 62, 20, 22, 12), blob(cloud, 18, 42, 26, 9), blob(cloud, 86, 50, 30, 10)].join(","),
        }}
      />
      <div className="absolute inset-x-0 bottom-0 h-[34%]" style={{ background: `radial-gradient(120% 90% at 20% 100%, ${far} 55%, transparent 56%)` }} />
      <div className="absolute inset-x-0 bottom-0 h-[24%]" style={{ background: `radial-gradient(110% 100% at 75% 108%, ${near} 58%, transparent 59%)` }} />
    </div>
  );
}
