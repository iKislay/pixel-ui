"use client";

import { AsciiButterflies } from "@/components/ui/ascii-butterflies";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { MonthCalendar } from "@/components/ui/month-calendar";
import { usePreviewControl } from "@/components/preview/PreviewControls";

const TASKS = [
  { label: "Sow wildflower seeds", done: true },
  { label: "Plant the milkweed bed", done: false },
  { label: "Fill the bird bath", done: false },
];

export default function Page() {
  const [variantStr] = usePreviewControl("variant", "color");
  const [countStr] = usePreviewControl("count", "3");

  const variant = (variantStr === "mono" ? "mono" : "color") as "color" | "mono";
  const count = Number(countStr) || 3;

  return (
    <div className="relative h-full min-h-[500px] w-full overflow-hidden">
      <AsciiButterflies variant={variant} count={count} className="absolute inset-0" />
      <div className="relative flex h-full min-h-[500px] flex-wrap items-center justify-center gap-4 px-6 pb-16">
        <MonthCalendar
          year={2026}
          month={4}
          events={[
            { day: 6, title: "Sow seeds" },
            { day: 18, title: "Plant out" },
          ]}
        />
        <Card className="w-full max-w-xs bg-card/85 backdrop-blur-md">
          <div className="flex flex-col gap-1">
            <CardTitle>Pollinator garden</CardTitle>
            <CardDescription>This week in the beds</CardDescription>
          </div>
          {TASKS.map((task) => (
            <label key={task.label} className="flex items-center gap-3 text-sm">
              <Checkbox defaultChecked={task.done} />
              {task.label}
            </label>
          ))}
        </Card>
      </div>
    </div>
  );
}
