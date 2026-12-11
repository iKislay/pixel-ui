"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BadgeCheck, KeyRound, Sparkles } from "lucide-react";
import LinkLicense from "@/components/auth/LinkLicense";
import { Avatar } from "@/components/ui/avatar";
import { DropdownMenu, type DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth-client";
import type { ProStatus } from "@/lib/pro-status";
import { cn } from "@/lib/utils";

export default function AccountMenu({ size, className }: { size: "xs" | "md"; className?: string }) {
  const { data, isPending } = authClient.useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [pro, setPro] = useState<ProStatus>();
  const [linking, setLinking] = useState(false);
  const userId = data?.user.id;

  // asked again when the link dialog closes, so a linked key shows as pro at once
  useEffect(() => {
    if (!userId || linking) return;
    let live = true;
    fetch("/api/pro")
      .then((res) => res.json() as Promise<{ status: ProStatus }>)
      .then(({ status }) => live && setPro(status))
      .catch(() => live && setPro("unknown"));
    return () => {
      live = false;
    };
  }, [userId, linking]);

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
      ? [{ label: "Pro plan", icon: <BadgeCheck className="size-3.5" />, disabled: true }]
      : pro === "no"
        ? [
            { label: "Free plan", disabled: true },
            { label: "Get Pro", icon: <Sparkles className="size-3.5" />, onSelect: () => router.push("/pricing") },
            { label: "Link license key", icon: <KeyRound className="size-3.5" />, onSelect: () => setLinking(true) },
          ]
        : [{ label: pro ? "Could not check your plan" : "Checking your plan", disabled: true }];

  return (
    <>
      <DropdownMenu
        align="end"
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
      <LinkLicense open={linking} onOpenChange={setLinking} />
    </>
  );
}
