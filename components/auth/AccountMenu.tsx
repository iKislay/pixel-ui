"use client";

import { useRouter } from "next/navigation";
import { Avatar } from "@/components/ui/avatar";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

// signing in is optional, so nothing shows until someone has
export default function AccountMenu({ size, className }: { size: "xs" | "md"; className?: string }) {
  const { data } = authClient.useSession();
  const router = useRouter();
  if (!data) return null;
  const { name, email, image } = data.user;

  return (
    <DropdownMenu
      align="end"
      trigger={
        <button type="button" aria-label={`Account: ${email}`} className={cn("flex cursor-pointer items-center justify-center rounded-full", className)}>
          <Avatar name={name || email} src={image ?? undefined} size={size} shape="circle" />
        </button>
      }
      items={[
        { label: email, disabled: true },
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
  );
}
