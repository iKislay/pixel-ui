import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import GoogleSignIn from "@/components/auth/GoogleSignIn";
import Footer from "@/components/Footer";
import PageHero from "@/components/PageHero";
import { Caption, CaptionLink } from "@/components/ui/caption";
import { auth } from "@/lib/auth";
import { fetchStarCount } from "@/lib/github";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Sign in",
  description: `Sign in to ${SITE_NAME} with Google.`,
  robots: { index: false },
};

// only a path on this site, so a crafted link cannot send someone elsewhere after they sign in
const safePath = (v: unknown) => (typeof v === "string" && /^\/(?![/\\])/.test(v) ? v : "/");

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const [{ next, error }, session, stars] = await Promise.all([
    searchParams,
    auth.api.getSession({ headers: await headers() }),
    fetchStarCount(),
  ]);
  const to = safePath(next);
  if (session) redirect(to);

  return (
    <>
      <PageHero
        stars={stars}
        headline={
          <>
            Sign <span className="italic">in</span>
          </>
        }
        sub="Pro lives on your Google account. Sign in to buy it, or to use it on this device."
      >
        <div className="flex flex-col items-center gap-4">
          {error && (
            <p role="status" className="rounded-2xl bg-brand/10 px-4 py-3 text-[15px] text-foreground">
              Google did not sign you in. Try again, or pick another account.
            </p>
          )}
          <GoogleSignIn next={to} />
          <Caption size="xs" className="max-w-72 text-center">
            By continuing, you agree to the <CaptionLink href="/terms">Terms</CaptionLink> and{" "}
            <CaptionLink href="/privacy">Privacy Policy</CaptionLink>.
          </Caption>
        </div>
      </PageHero>
      <Footer />
    </>
  );
}
