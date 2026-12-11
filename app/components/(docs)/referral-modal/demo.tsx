"use client";

import { useState } from "react";
import { CalendarDays, Clock, Eye, MapPin } from "lucide-react";
import { ReferralModal } from "@/components/ui/referral-modal";
import { Button } from "@/components/ui/button";
import { usePreviewControl } from "@/components/preview/PreviewControls";
import { PRICING_BACKGROUNDS } from "@/components/Description/SidebarControls";
import { BACKGROUNDS } from "../pricing-section/demo";
import { useFeedbackSound } from "@/lib/sound-preview";

const PREVIEW = (
  <div className="flex items-center gap-3 px-3.5 pb-3 pt-3.5">
    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-base">🍝</span>
    <span className="flex min-w-0 flex-col gap-1 text-left">
      <span className="text-[13px] font-semibold leading-tight">Supper Club</span>
      <span className="flex flex-col gap-0.5 text-[10px] text-muted-foreground">
        <span className="inline-flex items-center gap-1"><CalendarDays className="size-2.5" /> Fri, 18 Dec · <Clock className="size-2.5" /> 7:30pm</span>
        <span className="inline-flex items-center gap-1"><MapPin className="size-2.5" /> The Green Room</span>
      </span>
    </span>
  </div>
);

const STUB = (
  <div className="flex items-center justify-between gap-3 px-3.5 pb-3 pt-3">
    <span className="flex gap-3 text-left">
      {[["Admit", "2"], ["Table", "4"]].map(([k, v]) => (
        <span key={k} className="flex flex-col">
          <span className="text-[8px] uppercase tracking-wider text-muted-foreground">{k}</span>
          <span className="font-mono text-[13px] font-semibold leading-tight">{v}</span>
        </span>
      ))}
    </span>
    <span aria-hidden="true" className="h-6 w-16 bg-[repeating-linear-gradient(90deg,currentColor_0_1px,transparent_1px_3px,currentColor_3px_5px,transparent_5px_6px)] opacity-70" />
  </div>
);

export default function Demo() {
  const [background] = usePreviewControl("background", PRICING_BACKGROUNDS[0]);
  const [open, setOpen] = useState(true);
  const fire = useFeedbackSound("/components/referral-modal");

  return (
    <div className="flex h-full min-h-[620px] items-center justify-center px-6 py-14">
      {open ? (
        <ReferralModal
          title="Your invite is ready"
          description="Your supper invitation is set. Share it with guests to collect their replies."
          link="https://pxl.to/i/K9X2QD"
          preview={PREVIEW}
          stub={STUB}
          background={BACKGROUNDS[background as keyof typeof BACKGROUNDS]}
          action={
            <Button block variant="secondary" className="bg-foreground text-background hover:bg-foreground/85">
              <Eye /> View invite
            </Button>
          }
          onClose={() => setOpen(false)}
          onFeedback={fire}
        />
      ) : (
        <Button variant="secondary" onClick={() => setOpen(true)}>
          Open again
        </Button>
      )}
    </div>
  );
}
