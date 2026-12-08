"use client";

import { useRef, type ComponentProps } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

export type SearchFieldFeedback = "submit";

export type SearchFieldProps = Omit<ComponentProps<"input">, "type"> & {
  shortcut?: string;
  onSearch?: (query: string) => void;
  onFeedback?: (event: SearchFieldFeedback) => void;
};

export function SearchField({ shortcut, placeholder = "Search", className, onSearch, onFeedback, ...props }: SearchFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <form
      data-slot="search-field"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onFeedback?.("submit");
        onSearch?.(input.current?.value ?? "");
      }}
      onClick={() => input.current?.focus()}
      className={cn(
        "flex h-9 w-full cursor-text items-center gap-2 rounded-[12px] bg-foreground/[0.05] px-3 ring-1 ring-inset ring-foreground/[0.05] [corner-shape:squircle] has-focus-visible:bg-background has-focus-visible:ring-2 has-focus-visible:ring-brand/60",
        className,
      )}
    >
      <Search aria-hidden className="size-4 shrink-0 text-foreground/40" />
      <input
        ref={input}
        type="search"
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full min-w-0 bg-transparent text-[13px] outline-hidden placeholder:text-foreground/40"
        {...props}
      />
      {shortcut && (
        <kbd className="shrink-0 rounded-md bg-background px-1.5 font-sans text-[11px] font-semibold text-foreground/50 ring-1 ring-inset ring-foreground/10">
          {shortcut}
        </kbd>
      )}
    </form>
  );
}
