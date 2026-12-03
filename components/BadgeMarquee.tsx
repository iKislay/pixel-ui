/* eslint-disable @next/next/no-img-element */
import { cn } from "@/lib/utils";

const IMG = "h-8 w-auto";

const BADGES: { href: string; rel?: string; node: React.ReactNode }[] = [
  {
    href: "https://neeed.directory",
    rel: "",
    node: <img src="https://neeed.directory/badges/neeed-badge-light.svg" alt="Featured on neeed.directory" className={`${IMG} dark:invert`} />,
  },
  {
    href: "https://smollaunch.com",
    node: <img src="https://smollaunch.com/badges/featured.svg" alt="Pixel UI - Featured on Smol Launch" className={`${IMG} dark:invert`} loading="lazy" />,
  },
  {
    href: "https://twelve.tools",
    node: <img src="https://twelve.tools/badge0-white.svg" alt="Featured on Twelve Tools" className={`${IMG} dark:invert`} />,
  },
  {
    href: "https://startupfa.me/s/pixel-ui",
    rel: "",
    node: <img src="https://startupfa.me/badge?t=classic&theme=default" alt="Pixel UI - Featured on Startup Fame" className={IMG} />,
  },
  {
    href: "https://uno.directory",
    node: <img src="https://uno.directory/uno-directory.svg" alt="Listed on Uno Directory" className={IMG} />,
  },
  {
    href: "https://thesaasdir.com/product/pixel-ui?ref=badge",
    rel: "dofollow",
    node: <img src="https://thesaasdir.com/badge/pixel-ui.svg" alt="Featured on TheSaaSDir" className={IMG} />,
  },
  {
    href: "https://www.betterlaunch.co/product/pixel-ui",
    rel: "",
    node: <img src="https://www.betterlaunch.co/badge-find-dark.svg" alt="Launching on Better Launch" className={IMG} />,
  },
  {
    href: "https://www.agenthunter.io/?utm_source=badge&utm_medium=embed&utm_campaign=Pixel UI",
    node: (
      <span className="flex h-8 items-center gap-2 rounded-md border border-border bg-background px-2">
        <img src="https://www.agenthunter.io/logo-light.svg" alt="AgentHunter Badge" className="size-5" />
        <span className="text-xs font-semibold text-foreground">Featured AI Agent</span>
      </span>
    ),
  },
  {
    href: "https://newtool.site/item/pixel-ui?utm_source=pixelui.dev",
    node: <img src="https://newtool.site/badges/newtool-light.svg" alt="Featured on NewTool.site" className={`${IMG} dark:invert`} />,
  },
  {
    href: "https://launchtory.com/projects/pixelui-dev",
    rel: "",
    node: <span className="text-sm font-medium text-foreground">Pixel UI on Launchtory</span>,
  },
  {
    href: "https://saasgrow.app?ref=recordful.app",
    rel: "",
    node: <img src="https://saasgrow.app/api/badge?type=featured&style=light" alt="Featured on SaaSGrow" className={`${IMG} dark:invert`} />,
  },
  {
    href: "https://dododirectory.com",
    node: <img src="https://dododirectory.com/badge-light.png" alt="Featured on DodoDirectory" className={`${IMG} dark:invert`} />,
  },
  {
    href: "https://startupfa.st",
    rel: "",
    node: <img src="https://startupfa.st/images/badges/powered-by-light.svg" alt="Powered by Startup Fast" className={`${IMG} dark:invert`} />,
  },
  {
    href: "https://www.showmysites.com",
    node: <img src="https://www.showmysites.com/static/backlink/logo.webp" alt="ShowMySites Badge" className="size-8" />,
  },
];

export default function BadgeMarquee({ className }: { className?: string }) {
  return (
    <div
      data-slot="badge-marquee"
      className={cn(
        "flex w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent)]",
        className,
      )}
    >
      {[0, 1].map((copy) => (
        <ul
          key={copy}
          aria-hidden={copy ? true : undefined}
          className="flex shrink-0 animate-marquee-x items-center motion-reduce:animate-none"
        >
          {BADGES.map(({ href, rel = "noopener", node }) => (
            <li key={href} className="px-4 opacity-60 grayscale transition hover:opacity-100">
              <a href={href} target="_blank" rel={rel || undefined} tabIndex={copy ? -1 : undefined} className="flex items-center">
                {node}
              </a>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}
