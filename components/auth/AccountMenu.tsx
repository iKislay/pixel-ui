"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BadgeCheck, KeyRound, Sparkles } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import CodeBlock from "@/components/ui/code-block";
import { Dialog } from "@/components/ui/dialog";
import { DropdownMenu, type DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth-client";
import { PRO_KEY_ENV } from "@/lib/pro";
import type { ProStatus } from "@/lib/pro-status";
import { cn } from "@/lib/utils";

export default function AccountMenu({ size, className }: { size: "xs" | "md"; className?: string }) {
  const { data, isPending } = authClient.useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [pro, setPro] = useState<ProStatus>();
  const [key, setKey] = useState<{ open: boolean; value?: string; error?: string }>({ open: false });

  // asked on every open, not on page load: no store call per page view, and a purchase shows up right after paying
  const checkPlan = () =>
    fetch("/api/pro")
      .then((res) => res.json() as Promise<{ status: ProStatus }>)
      .then(({ status }) => setPro(status))
      .catch(() => setPro("unknown"));

  const showKey = async () => {
    setKey({ open: true });
    try {
      const res = await fetch("/api/pro/key");
      const body = (await res.json().catch(() => ({}))) as { key?: string; error?: string };
      setKey({ open: true, value: body.key, error: body.key ? undefined : (body.error ?? "Could not load your key.") });
    } catch {
      setKey({ open: true, error: "Could not reach the server. Try again." });
    }
  };

  if (!data) {
    if (isPending || pathname.startsWith("/sign-in")) return null;
    return (
      <Link
        href={`/sign-in?next=${encodeURIComponent(pathname)}`}
        className={cn(
          className,
          "flex w-auto items-center justify-center font-medium text-foreground",
          size === "xs" ? "h-7 rounded-[10px] bg-popover px-2.5 text-xs" : "h-12 px-5 text-sm",
        )}
      >
        Sign in
      </Link>
    );
  }
  const { name, email, image } = data.user;

  const plan: DropdownMenuItem[] =
    pro === "yes"
      ? [
          { label: "Pro plan", icon: <BadgeCheck className="size-3.5" />, disabled: true },
          { label: "License key", icon: <KeyRound className="size-3.5" />, onSelect: showKey },
        ]
      : pro === "no"
        ? [
            { label: "Free plan", disabled: true },
            { label: "Get Pro", icon: <Sparkles className="size-3.5" />, onSelect: () => router.push("/pricing") },
          ]
        : [{ label: pro ? "Could not check your plan" : "Checking your plan", disabled: true }];

  return (
    <>
      <DropdownMenu
        align="end"
        onFeedback={(event) => event === "open" && checkPlan()}
        trigger={
          <button type="button" aria-label={`Account: ${email}`} className={cn("flex cursor-pointer items-center justify-center rounded-full", className)}>
            <Avatar name={name || email} src={image ?? undefined} size={size} shape="circle" />
          </button>
        }
        items={[
          { label: email, disabled: true },
          ...plan,
          "separator",
          {
            label: "Sign out",
            onSelect: async () => {
              await authClient.signOut();
              router.refresh();
            },
          },
        ]}
      />
      <Dialog
        open={key.open}
        onOpenChange={(open) => setKey({ open })}
        title="Your license key"
        description="The shadcn CLI sends this key to install Pro components. Put this line in .env.local and keep it out of git."
      >
        {key.value ? (
          <CodeBlock code={`${PRO_KEY_ENV}=${key.value}`} language="bash" showHeader={false} showLineNumbers={false} />
        ) : (
          <p role={key.error ? "alert" : "status"} className="text-sm text-muted-foreground">
            {key.error ?? "Loading your key"}
          </p>
        )}
        <Link href="/pricing#setup" onClick={() => setKey({ open: false })} className="text-sm text-foreground underline decoration-foreground/25 underline-offset-4 hover:decoration-foreground">
          Setup steps
        </Link>
      </Dialog>
    </>
  );
}
