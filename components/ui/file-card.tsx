"use client";

import { useState, type ComponentProps } from "react";
import { Check, Download, File, FileImage, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

export type FileCardFeedback = "download";

export type FileCardProps = ComponentProps<"div"> & {
  name: string;
  size?: string;
  href?: string;
  onFeedback?: (event: FileCardFeedback) => void;
};

function Icon({ name }: { name: string }) {
  if (/\.pdf$/i.test(name)) return <FileText className="size-4 shrink-0 text-red-500" />;
  if (/\.(jpe?g|png|gif|webp)$/i.test(name)) return <FileImage className="size-4 shrink-0 text-emerald-500" />;
  return <File className="size-4 shrink-0 text-brand" />;
}

export function FileCard({ name, size, href, className, onFeedback, ...props }: FileCardProps) {
  const [done, setDone] = useState(false);
  const download = () => {
    setDone(true);
    onFeedback?.("download");
  };
  const control = cn(
    "grid size-7 shrink-0 cursor-pointer place-items-center rounded-lg text-foreground/50 outline-hidden transition-colors hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-2 focus-visible:outline-brand",
    done && "text-emerald-500",
  );
  const mark = done ? <Check className="size-4" strokeWidth={3} /> : <Download className="size-4" />;

  return (
    <div
      data-slot="file-card"
      className={cn("flex w-44 items-start gap-2 rounded-[14px] bg-background p-3 text-left ring-1 ring-inset ring-foreground/10 [corner-shape:squircle]", className)}
      {...props}
    >
      <Icon name={name} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[13px] leading-4 font-medium">{name}</span>
        {size && <span className="mt-1 text-xs text-foreground/45 tabular-nums">{size}</span>}
      </span>
      {href ? (
        <a href={href} download={name} aria-label={`Download ${name}`} onClick={download} className={control}>
          {mark}
        </a>
      ) : (
        <button type="button" aria-label={`Download ${name}`} onClick={download} className={control}>
          {mark}
        </button>
      )}
    </div>
  );
}
