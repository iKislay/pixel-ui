"use client";

import { FilmGrain, type FilmGrainProps } from "@/components/ui/film-grain";
import { Avatar, AvatarGroup } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Caption } from "@/components/ui/caption";
import { ComicGlitchText } from "@/components/ui/comic-glitch-text";

const FRIENDS = ["Mara Okafor", "Theo Lindqvist", "June Park", "Ravi Shah", "Lena Ito"];
import { useBackgroundControls } from "@/lib/background-controls";

export default function Demo() {
  const { str, num } = useBackgroundControls("/backgrounds/film-grain");

  return (
    <div className="relative isolate flex h-full min-h-[500px] items-center justify-center overflow-hidden bg-linear-to-br from-amber-100 via-rose-100 to-sky-200 px-6 pb-16 dark:from-slate-900 dark:via-indigo-950 dark:to-rose-950">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <Badge tone="warning">Friday, 9:30 pm</Badge>
        <ComicGlitchText className="text-3xl">Midnight at the Odeon</ComicGlitchText>
        <Caption>A restored 35 mm print, one night only.</Caption>
        <div className="flex items-center gap-3">
          <AvatarGroup max={3} size="sm">
            {FRIENDS.map((name) => (
              <Avatar key={name} name={name} />
            ))}
          </AvatarGroup>
          <Caption>5 friends going</Caption>
        </div>
        <Button>Get tickets</Button>
      </div>
      <FilmGrain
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
