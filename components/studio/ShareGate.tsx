"use client";

import GoogleSignIn from "@/components/auth/GoogleSignIn";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { proPrice } from "@/lib/pro";

export type Gate = "sign-in" | "pro" | null;

export default function ShareGate({ gate, onClose }: { gate: Gate; onClose: () => void }) {
  const close = (open: boolean) => !open && onClose();
  return (
    <>
      <Dialog
        open={gate === "sign-in"}
        onOpenChange={close}
        title="Sign in first"
        description="Sign in to download your site as code or copy a prompt for your AI agent. Your site stays right here."
      >
        <GoogleSignIn next="/studio" />
      </Dialog>
      <Dialog
        open={gate === "pro"}
        onOpenChange={close}
        title="Pro required"
        description="Downloading the code and copying the AI prompt come with Pro. Your site stays right here while you check out. Bought with another email? Link your key from the account menu."
      >
        <form action="/api/checkout" method="post" className="flex flex-col">
          <Button type="submit">Get Pro for ${proPrice()}</Button>
        </form>
      </Dialog>
    </>
  );
}
