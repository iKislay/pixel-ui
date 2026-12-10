"use client";

import { FilmGrain, type FilmGrainProps } from "@/components/ui/film-grain";
import { ComicGlitchText } from "@/components/ui/comic-glitch-text";
import { useBackgroundControls } from "@/lib/background-controls";

export default function Demo() {
  const { theme, str, num } = useBackgroundControls("/backgrounds/film-grain");

  return (
    <div className="relative isolate flex h-full min-h-[500px] items-center justify-center overflow-hidden bg-linear-to-br from-amber-100 via-rose-100 to-sky-200 px-6 pb-16 dark:from-slate-900 dark:via-indigo-950 dark:to-rose-950">
      <ComicGlitchText className="max-w-md text-center text-2xl">
        Every frame carries a little noise.
      </ComicGlitchText>
      <FilmGrain
        theme={theme}
        blendMode={str("blendMode") as FilmGrainProps["blendMode"]}
        tint={str("tint") as FilmGrainProps["tint"]}
        paused={str("paused") === "on"}
        opacity={num("opacity")}
        grainSize={num("grainSize")}
        fps={num("fps")}
        vignette={num("vignette")}
      />
    </div>
  );
}
