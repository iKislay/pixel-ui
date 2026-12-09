import type { Metadata } from "next";
import { headers } from "next/headers";
import StudioLoader from "@/components/studio/StudioLoader";
import type { ProCheck } from "@/components/studio/Studio";
import { auth } from "@/lib/auth";
import { hasProAccount } from "@/lib/pro";
import { SITE_KEYWORDS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Studio",
  description:
    "Drag components, primitives and sounds onto one page, link them so one flows into the next, and preview it full screen.",
  keywords: SITE_KEYWORDS,
  alternates: { canonical: "/studio" },
};

async function signedInPro(request: Headers): Promise<ProCheck> {
  // a rejected promise would take the whole studio down, so every failure becomes an answer
  try {
    const session = await auth.api.getSession({ headers: request });
    if (!session) return "out";
    if (!session.user.emailVerified) return "no";
    return (await hasProAccount(session.user.email)) ? "yes" : "no";
  } catch (error) {
    console.error("pro check failed", error);
    return "unknown";
  }
}

// headers are read here so the page stays per request; the check itself is not awaited, so the studio opens at once
export default async function StudioPage() {
  return <StudioLoader pro={signedInPro(await headers())} />;
}
