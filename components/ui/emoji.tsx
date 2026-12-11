"use client";

import { useState, type ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const EMOJI_CDN = "https://cdn.jsdelivr.net/npm/emoji-datasource-apple@16.0.0";

export const emojiSrc = (emoji: string) =>
  `${EMOJI_CDN}/img/apple/64/${[...emoji].map((c) => c.codePointAt(0)!.toString(16).padStart(4, "0")).join("-")}.png`;

export type EmojiProps = Omit<ComponentProps<"img">, "src" | "alt"> & { emoji: string };

export function Emoji({ emoji, className, ...props }: EmojiProps) {
  const [failed, setFailed] = useState<string | null>(null);

  if (failed === emoji)
    return (
      <span data-slot="emoji" role="img" aria-label={emoji} className={cn("inline-grid size-[1.2em] place-items-center leading-none", className)}>
        {emoji}
      </span>
    );

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      data-slot="emoji"
      src={emojiSrc(emoji)}
      alt={emoji}
      draggable={false}
      decoding="async"
      onError={() => setFailed(emoji)}
      className={cn("inline-block size-[1.2em] shrink-0 select-none align-[-0.25em]", className)}
      {...props}
    />
  );
}
