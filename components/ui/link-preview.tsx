"use client";

import { useState, type ComponentProps } from "react";
import { ArrowUpRight, Globe } from "lucide-react";
import { cn } from "@/lib/utils";

export type LinkPreviewFeedback = "open";

export type LinkPreviewProps = Omit<ComponentProps<"a">, "href" | "title"> & {
  url: string;
  title?: string;
  description?: string;
  image?: string;
  onFeedback?: (event: LinkPreviewFeedback) => void;
};

function parse(url: string) {
  try {
    const { origin, hostname, pathname, search } = new URL(url);
    return { origin, host: hostname.replace(/^www\./, ""), path: (pathname + search).replace(/\/$/, "") };
  } catch {
    return { origin: "", host: url, path: "" };
  }
}

export function LinkPreview({ url, title, description, image, className, onClick, onFeedback, ...props }: LinkPreviewProps) {
  const { origin, host, path } = parse(url);
  const [icon, setIcon] = useState(Boolean(origin));
  const [shot, setShot] = useState<"loading" | "loaded" | "failed">("loading");

  return (
    <a
      data-slot="link-preview"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(event) => {
        onFeedback?.("open");
        onClick?.(event);
      }}
      className={cn(
        "group/link block w-64 overflow-hidden rounded-[18px] bg-background text-left whitespace-normal ring-1 ring-inset ring-foreground/10 outline-hidden transition-[scale,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] [corner-shape:squircle] focus-visible:ring-2 focus-visible:ring-brand active:scale-[0.98] motion-reduce:transition-none",
        className,
      )}
      {...props}
    >
      {image && shot !== "failed" && (
        <span className="block aspect-[1.91] overflow-hidden bg-current/[0.06]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt=""
            draggable={false}
            // images already cached can finish before react attaches onLoad
            ref={(img) => {
              if (img?.complete && img.naturalWidth) setShot("loaded");
            }}
            onLoad={() => setShot("loaded")}
            onError={() => setShot("failed")}
            className={cn(
              "size-full object-cover transition-[opacity,filter,scale] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/link:scale-[1.04] motion-reduce:transition-none",
              shot === "loaded" ? "opacity-100 blur-0" : "scale-[1.08] opacity-0 blur-lg",
            )}
          />
        </span>
      )}
      <span className="flex flex-col gap-1 p-3">
        {title && <span className="line-clamp-2 text-[13px] leading-[18px] font-semibold tracking-[-0.01em]">{title}</span>}
        {description && <span className="line-clamp-2 text-[12px] leading-4 opacity-60">{description}</span>}
        <span className={cn("flex items-center gap-1.5 text-[11px] leading-4", (title || description) && "mt-1")}>
          {icon ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`${origin}/favicon.ico`}
              alt=""
              onError={() => setIcon(false)}
              className="size-3.5 shrink-0 rounded-[4px]"
            />
          ) : (
            <Globe className="size-3.5 shrink-0 opacity-50" />
          )}
          <span className="flex min-w-0 flex-1 items-baseline">
            <span className="shrink-0 font-medium opacity-70">{host}</span>
            <span className={cn("grid min-w-0 flex-1 grid-cols-[0fr] transition-[grid-template-columns] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/link:grid-cols-[1fr] group-focus-visible/link:grid-cols-[1fr] motion-reduce:transition-none", !title && !description && "grid-cols-[1fr]")}>
              <span className="truncate opacity-40">{path}</span>
            </span>
          </span>
          <span aria-hidden className="relative size-3.5 shrink-0 overflow-hidden opacity-50 transition-opacity group-hover/link:opacity-100">
            <ArrowUpRight className="absolute inset-0 size-3.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/link:translate-x-full group-hover/link:-translate-y-full motion-reduce:transition-none" />
            <ArrowUpRight className="absolute inset-0 size-3.5 -translate-x-full translate-y-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/link:translate-0 group-hover/link:delay-75 motion-reduce:transition-none" />
          </span>
        </span>
      </span>
    </a>
  );
}
