import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import Faq, { type FaqItem } from "@/components/Faq";
import Footer from "@/components/Footer";
import McpCode from "@/components/mcp/McpCode";
import McpText from "@/components/mcp/McpText";
import PageHero, { PageSection, ScrollCue } from "@/components/PageHero";
import CodeBlock from "@/components/ui/code-block";
import { FilmGrain } from "@/components/ui/film-grain";
import { HaloText } from "@/components/ui/halo-text";
import { PricingCard, PricingSection } from "@/components/ui/pricing-section";
import { fetchStarCount } from "@/lib/github";
import { SUPPORT_EMAIL } from "@/lib/legal";
import {
  PRO_COMPONENTS_JSON,
  PRO_ENV,
  PRO_KEY_ENV,
  PRO_PRICE,
  onSale,
  proPrice,
  saleDaysLeft,
  PRO_REGISTRY,
} from "@/lib/pro";
import { SITE_NAME } from "@/lib/site";
import { components } from "@/lib/components";

// the sale flips off within the hour after it ends, without a deploy
export const revalidate = 3600;

const DESCRIPTION = `Every ${SITE_NAME} component is free. Pro adds premium components for a one-time $${PRO_PRICE}, including every one released later.`;

export const metadata: Metadata = {
  title: "Pricing",
  description: DESCRIPTION,
  alternates: {
    canonical: "/pricing",
  },
  openGraph: {
    title: `Pricing | ${SITE_NAME}`,
    description: DESCRIPTION,
    url: "/pricing",
    siteName: SITE_NAME,
    locale: "en_US",
    type: "website",
  },
};

const INSTALL = `npx shadcn@latest add ${PRO_REGISTRY}/<name>`;

const PRO_COUNT = components.filter((item) => item.pro).length;
const FREE_COUNT = components.length - PRO_COUNT;

const PLANS = [
  {
    name: "Free",
    price: "$0",
    note: "forever",
    features: [
      `All ${FREE_COUNT} free components`,
      "Install with the shadcn CLI or MCP",
      "Personal and commercial projects",
    ],
  },
  {
    name: "Pro",
    price: `$${proPrice()}`,
    was: onSale() ? `$${PRO_PRICE}` : undefined,
    note: "one time",
    features: [
      `${PRO_COUNT} Pro components today, plus every one we add`,
      "AI product UI: Agent Timeline, AI Prompt Box, Streaming Text, Voice Glow",
      "UI sounds, phone haptics and the chart dither effect",
      "Code export and AI prompts from the Studio",
      "Pay once, lifetime updates, no subscription",
      "Priority support",
      "Everything in Free",
    ],
    // a high per-component price scares buyers off, so this stays hidden until the catalog makes it cheap
    footer: proPrice() / PRO_COUNT <= 3 ? `Under $${Math.ceil(proPrice() / PRO_COUNT)} a component, less with every release.` : undefined,
  },
];

const LINK =
  "text-foreground underline decoration-foreground/25 underline-offset-4 transition-colors duration-150 ease-out hover:decoration-foreground";

const AGENT_PROMPT = `Set up ${SITE_NAME} Pro in this project.

1. Add this line to .env.local (create it if missing, keep it out of git):
${PRO_ENV}

2. Merge this into components.json, keeping {name} exactly as written:
${PRO_COMPONENTS_JSON}

3. Install Pro components with:
${INSTALL}`;

const STEPS: { heading: string; content: ReactNode }[] = [
  {
    heading: "Copy your license key",
    content: (
      <p className="text-[15px] leading-relaxed text-muted-foreground">
        Pro lives on the Google account you bought with. Open the account menu at the top right and pick License key.
      </p>
    ),
  },
  {
    heading: "Paste this into your agent",
    content: (
      <>
        <p className="text-[15px] leading-relaxed text-muted-foreground">
          Claude Code, Cursor or any coding agent can do the rest. Swap in your key before you send it.
        </p>
        <CodeBlock
          code={AGENT_PROMPT}
          language="markdown"
          showHeader={false}
          showLineNumbers={false}
        />
        <details className="text-[15px] text-muted-foreground">
          <summary className="cursor-pointer select-none text-foreground">
            Or do it by hand
          </summary>
          <div className="mt-3 flex flex-col gap-3">
            <McpText>
              {
                "Put the key in `.env.local`, which stays out of git. Then add the registry to `components.json` and keep `{name}` as written."
              }
            </McpText>
            <CodeBlock
              code={PRO_ENV}
              language="bash"
              showHeader={false}
              showLineNumbers={false}
            />
            <CodeBlock
              code={PRO_COMPONENTS_JSON}
              language="json"
              showHeader={false}
              showLineNumbers={false}
            />
            <McpText>
              {
                "Then install any Pro component. It lands in `components/ui/pixel`, like every free one."
              }
            </McpText>
            <McpCode value={INSTALL} />
          </div>
        </details>
      </>
    ),
  },
];

const FAQ: FaqItem[] = [
  {
    question: "Do I get components released after I buy?",
    answer:
      "Yes. One purchase unlocks every Pro component, now and later, with no renewal.",
  },
  {
    question: "Do the free components stay free?",
    answer:
      "Yes. Pro adds new components; nothing in the free registry moves behind it.",
  },
  {
    question: "The CLI says my key is invalid. What now?",
    answer: `Check that ${PRO_KEY_ENV} is in .env.local at your project root and matches the key in your account menu.`,
  },
  {
    question: "Can I use my key in CI?",
    answer: `Yes. Set ${PRO_KEY_ENV} as a secret in your CI environment. Keep it out of your repository.`,
  },
  {
    question: "Can I share my key or the Pro source?",
    answer:
      "No. A key is for you. Redistributing Pro components or sharing a key gets the key revoked.",
  },
];

const CHECKOUT_NOTICE: Record<string, string> = {
  success:
    "You're in. Pro is on your account: copy your license key from the account menu, then follow the setup below.",
  failed: `Checkout didn't open. Try again, or email ${SUPPORT_EMAIL}.`,
};

export default async function PricingPage({
  searchParams,
}: PageProps<"/pricing">) {
  const [stars, { checkout }] = await Promise.all([
    fetchStarCount(),
    searchParams,
  ]);
  const notice = typeof checkout === "string" ? CHECKOUT_NOTICE[checkout] : null;

  return (
    <>
      <PageHero
        stars={stars}
        headline={
          <>
            Free, with a <span className="italic">Pro</span> tier
          </>
        }
        sub={DESCRIPTION}
      >
        <ScrollCue href="#plans" label="Scroll to plans" />
      </PageHero>

      <main className="flex-1 pb-20 md:pb-28">
        <PageSection
          id="plans"
          label="Plans"
          title={
            <>
              Pay <span className="font-serif font-normal italic">once</span>
            </>
          }
        >
          <div className="flex flex-col gap-4">
            {notice && (
              <p
                role="status"
                className="rounded-2xl bg-brand/10 px-4 py-3 text-[15px] text-foreground"
              >
                {notice}
              </p>
            )}

            <PricingSection>
              {PLANS.map((plan) => (
                <div key={plan.name} className="relative max-w-sm flex-1 basis-72">
                  {"was" in plan && plan.was && (
                    <span className="absolute top-0 right-7 z-10 -translate-y-1/2 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold shadow-sm ring-1 ring-foreground/[0.08] dark:bg-neutral-900">
                      <HaloText palette="ocean">
                        Christmas sale: {Math.round((1 - proPrice() / PRO_PRICE) * 100)}% off,{" "}
                        {saleDaysLeft() === 1 ? "ends today" : `ends in ${saleDaysLeft()} days`}
                      </HaloText>
                    </span>
                  )}
                  <PricingCard
                    title={plan.name}
                    price={plan.price}
                    halo={plan.name === "Pro" ? "dusk" : undefined}
                    period={
                      <>
                        {"was" in plan && plan.was && <s className="mr-1.5">{plan.was}</s>}
                        {plan.note}
                        {"was" in plan && plan.was && (
                          <span className="block font-medium text-foreground">
                            Christmas price, back to {plan.was} on Jan 1
                          </span>
                        )}
                      </>
                    }
                    features={plan.features.map((label) => ({ label }))}
                    footer={"footer" in plan ? plan.footer : undefined}
                    background={plan.name === "Pro" ? undefined : <FilmGrain />}
                    className="h-full"
                    action={
                      plan.name === "Pro" ? (
                        <form action="/api/checkout" method="post">
                          <button
                            type="submit"
                            className="h-12 w-full rounded-2xl bg-brand text-sm font-semibold text-white transition-colors duration-150 ease-out hover:bg-brand-hover"
                          >
                            Get lifetime Pro for{" "}
                            {onSale() && <s className="mr-1 opacity-60">${PRO_PRICE}</s>}${proPrice()}
                          </button>
                        </form>
                      ) : (
                        <Link
                          href="/components"
                          className="flex h-12 items-center justify-center rounded-2xl bg-neutral-900 text-sm font-semibold text-white transition-colors duration-150 ease-out hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-white/90"
                        >
                          Browse components
                        </Link>
                      )
                    }
                  />
                </div>
              ))}
            </PricingSection>

            <p className="text-[15px] text-muted-foreground">
              Pro is tied to your Google account. You sign in before paying, and{" "}
              <Link href="/sign-in?next=/pricing" className={LINK}>
                signing in
              </Link>{" "}
              on any device brings it back.
            </p>
          </div>
        </PageSection>

        <PageSection
          id="setup"
          label="Setup"
          title={
            <>
              After you <span className="font-serif font-normal italic">buy</span>
            </>
          }
        >
          <ol className="flex flex-col">
            {STEPS.map((step, index) => (
              <li
                key={step.heading}
                className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-4 pb-12 last:pb-0"
              >
                <span className="flex size-6 items-center justify-center rounded-full bg-brand/10 font-mono text-xs font-medium text-brand">
                  {index + 1}
                </span>
                <section className="flex flex-col gap-3">
                  <h3 className="text-base font-medium leading-6">
                    {step.heading}
                  </h3>
                  {step.content}
                </section>
              </li>
            ))}
          </ol>
        </PageSection>

        <PageSection
          label="FAQ"
          title={
            <>
              Common <span className="font-serif font-normal italic">questions</span>
            </>
          }
        >
          <Faq items={FAQ} />
        </PageSection>
      </main>

      <Footer />
    </>
  );
}
