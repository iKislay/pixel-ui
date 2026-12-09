import type { Metadata } from "next";
import { headers } from "next/headers";
import StudioLoader from "@/components/studio/StudioLoader";
import { auth } from "@/lib/auth";
import { hasPro } from "@/lib/pro";
import { SITE_KEYWORDS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Studio",
  description:
    "Drag components, primitives and sounds onto one page, link them so one flows into the next, and preview it full screen.",
  keywords: SITE_KEYWORDS,
  alternates: { canonical: "/studio" },
};

async function signedInPro() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user.emailVerified) return false;
  try {
    return await hasPro(session.user.email);
  } catch (error) {
    console.error("pro check failed", error);
    return false;
  }
}

export default async function StudioPage() {
  return <StudioLoader pro={await signedInPro()} />;
}
