"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

// for buyers whose google email is not the one they paid with
export default function LinkLicense({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const [key, setKey] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const link = async () => {
    setBusy(true);
    setError(undefined);
    try {
      const res = await fetch("/api/pro/link", { method: "POST", body: JSON.stringify({ key }) });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) return setError(body.error ?? "Could not link that key.");
      onOpenChange(false);
      router.refresh();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Link your license key"
      description="Paid with another email? Paste the key from your Polar receipt to use Pro with the account you are signed in with. A key links to one account."
    >
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          link();
        }}
      >
        <Input label="License key" value={key} onChange={(e) => setKey(e.target.value)} error={error} autoComplete="off" spellCheck={false} required />
        <Button type="submit" disabled={busy || !key.trim()}>
          {busy ? "Checking" : "Link key"}
        </Button>
      </form>
    </Dialog>
  );
}
