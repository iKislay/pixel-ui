"use client";

import { useEffect, useState } from "react";
import type { InstallContents as Contents } from "@/lib/install-contents";

const cache = new Map<string, Promise<Contents | null>>();
const load = (name: string) => {
  if (!cache.has(name))
    cache.set(
      name,
      fetch(`/api/install?name=${encodeURIComponent(name)}`)
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
    );
  return cache.get(name)!;
};

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

export default function InstallContents({ name }: { name: string }) {
  const [loaded, setLoaded] = useState<{ name: string; contents: Contents | null }>();
  useEffect(() => {
    let live = true;
    void load(name).then((contents) => live && setLoaded({ name, contents }));
    return () => {
      live = false;
    };
  }, [name]);
  const contents = loaded?.name === name ? loaded.contents : null;

  return (
    <div className="flex flex-col gap-1.5 text-xs leading-relaxed text-foreground/60">
      <p>
        Needs React 19, Tailwind CSS v4 and a project set up with <code className="font-mono">shadcn init</code>.
      </p>
      {contents && (
        <details>
          <summary className="w-fit cursor-pointer rounded-sm transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
            Adds {count(contents.files.length, "file")}
            {contents.packages.length > 0 && ` and ${count(contents.packages.length, "package")}`}
          </summary>
          <ul className="mt-1.5 flex flex-col gap-0.5 rounded-lg bg-muted p-3 font-mono text-[11px] text-foreground/70">
            {contents.files.map((file) => (
              <li key={file}>{file}</li>
            ))}
            {contents.packages.map((name) => (
              <li key={name}>{name} (npm)</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
