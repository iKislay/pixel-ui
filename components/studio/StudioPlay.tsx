"use client";

import { useEffect, useState } from "react";
import StudioPlayer from "@/components/studio/StudioPlayer";
import { parseDoc, STORE } from "@/lib/design/doc";
import { isShared, sharedSite } from "@/lib/design/share";
import type { Node } from "@/lib/design/node";
import { sizeFor } from "@/lib/design/responsive";

type Loaded = { root: Node; start?: string };

const embedded = () => window.parent !== window;
const shared = () => isShared(window.location);

function saved(): Loaded {
  try {
    return { root: parseDoc(JSON.parse(localStorage.getItem(STORE) ?? "null")).root };
  } catch {
    return { root: parseDoc(null).root };
  }
}

// the player on its own page: a shared link carries its site, the studio's preview hands it one, otherwise it plays the saved one
export default function StudioPlay() {
  const [doc, setDoc] = useState<Loaded | null>(() => (embedded() || shared() ? null : saved()));

  useEffect(() => {
    if (!embedded()) sharedSite(window.location).then((got) => got && setDoc({ root: got.root }));
  }, []);
  const [size, setSize] = useState(() => sizeFor(window.innerWidth));

  useEffect(() => {
    const onResize = () => setSize(sizeFor(window.innerWidth));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (!embedded()) return;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== window.parent || e.data?.type !== "studio:doc") return;
      // checked like anything else read from outside
      const root = parseDoc({ version: 3, root: e.data.root }).root;
      setDoc({ root, start: typeof e.data.start === "string" ? e.data.start : undefined });
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "studio:ready" }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  if (!doc) return null;
  return (
    <StudioPlayer
      root={doc.root}
      start={doc.start}
      size={size}
      onClose={embedded() ? () => window.parent.postMessage({ type: "studio:close" }, window.location.origin) : undefined}
      remix={!embedded() && shared() ? `/studio${window.location.search}${window.location.hash}` : undefined}
    />
  );
}
