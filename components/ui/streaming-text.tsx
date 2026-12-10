import type { ComponentProps, CSSProperties } from "react";
import { cn } from "@/lib/utils";

const TAIL = 2;

type StreamingTextProps = Omit<ComponentProps<"p">, "children" | "color"> & {
  text: string;
  streaming?: boolean;
  color?: string;
};

export function StreamingText({ text, streaming = false, color = "#3b82f6", className, style, ...props }: StreamingTextProps) {
  const parts = text.split(/(\s+)/).filter(Boolean);
  const words = parts.filter((p) => p.trim()).length;
  const tinted = color !== "none";
  let index = 0;

  return (
    <p
      data-slot="streaming-text"
      aria-busy={streaming}
      className={cn("text-sm leading-relaxed text-pretty text-foreground", className)}
      style={tinted ? { "--streaming-tint": color, ...style } as CSSProperties : style}
      {...props}
    >
      {parts.map((part, i) => {
        if (!part.trim()) return part;
        const fresh = streaming && index++ >= words - TAIL;
        return (
          <span
            key={i}
            className={cn(
              "transition-[color,opacity] duration-700 ease-out starting:opacity-0 motion-reduce:transition-none",
              fresh && (tinted ? "text-(--streaming-tint)" : "opacity-45"),
            )}
          >
            {part}
          </span>
        );
      })}
      {streaming && words > 0 && (
        <span
          aria-hidden
          className={cn(
            "ml-0.5 inline-block h-[1.1em] w-0.5 translate-y-[0.2em] animate-pulse rounded-full motion-reduce:animate-none",
            tinted ? "bg-(--streaming-tint)" : "bg-current opacity-60",
          )}
        />
      )}
    </p>
  );
}
