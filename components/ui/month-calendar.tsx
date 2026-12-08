"use client";

import { useState, type ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type MonthCalendarFeedback = "select";

export type MonthCalendarEvent = { day: number; title: string };

export type MonthCalendarProps = ComponentProps<"div"> & {
  year: number;
  month: number;
  events?: MonthCalendarEvent[];
  today?: number;
  onFeedback?: (event: MonthCalendarFeedback) => void;
  onSelectDay?: (day: number) => void;
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// whole weeks, monday first, with null for the cells outside the month
export function monthCells(year: number, month: number): (number | null)[] {
  const lead = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return Array.from({ length: Math.ceil((lead + length) / 7) * 7 }, (_, i) => (i < lead || i >= lead + length ? null : i - lead + 1));
}

export function MonthCalendar({ year, month, events = [], today, className, onFeedback, onSelectDay, ...props }: MonthCalendarProps) {
  const [selected, setSelected] = useState(today);
  const name = new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" }).format(Date.UTC(year, month - 1, 1));

  return (
    <div data-slot="month-calendar" className={cn("flex w-full flex-col gap-2 text-left", className)} {...props}>
      <p className="text-sm font-semibold">{name}</p>
      <div className="grid grid-cols-7 text-xs font-medium text-foreground/45">
        {WEEKDAYS.map((d) => (
          <span key={d} className="px-2">
            {d}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-[14px] bg-foreground/10 ring-1 ring-foreground/10">
        {monthCells(year, month).map((day, i) => {
          if (!day) return <span key={i} className="min-h-20 bg-background/60" />;
          const own = events.filter((e) => e.day === day);
          return (
            <button
              key={i}
              type="button"
              aria-pressed={day === selected}
              aria-label={[`${day} ${name}`, ...own.map((e) => e.title)].join(", ")}
              onClick={() => {
                setSelected(day);
                onSelectDay?.(day);
                onFeedback?.("select");
              }}
              className="flex min-h-20 min-w-0 cursor-pointer flex-col items-stretch gap-1 bg-background p-1.5 text-left outline-hidden transition-colors hover:bg-foreground/[0.03] focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-inset aria-pressed:bg-brand/[0.07]"
            >
              <span className={cn("grid size-5 place-items-center rounded-full text-xs tabular-nums", day === today && "bg-brand font-semibold text-white")}>
                {day}
              </span>
              {own.map((e) => (
                <span key={e.title} className="truncate rounded-md bg-brand/10 px-1.5 py-0.5 text-[11px] font-medium text-brand">
                  {e.title}
                </span>
              ))}
            </button>
          );
        })}
      </div>
    </div>
  );
}
