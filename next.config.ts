import { existsSync } from "node:fs";
import type { NextConfig } from "next";

const PUBLIC_CACHE = [
  {
    key: "Cache-Control",
    value: "public, max-age=345600, stale-while-revalidate=604800",
  },
];

const nextConfig: NextConfig = {
  // one shared clock for server and browser, so the new label never mismatches on hydration
  env: { BUILD_TIME: String(Date.now()) },
  turbopack: {
    // a stray lockfile in the home folder otherwise makes turbopack watch and cache the whole home directory
    root: __dirname,
    resolveAlias: {
      "@pro/demos": existsSync("pro/demos/index.ts")
        ? "./pro/demos/index.ts"
        : "./lib/pro-fallback/demos.ts",
      "@pro/recordings": existsSync("pro/recordings/index.ts")
        ? "./pro/recordings/index.ts"
        : "./lib/pro-fallback/recordings.ts",
      "@pro/effects": existsSync("pro/effects/index.ts")
        ? "./pro/effects/index.ts"
        : "./lib/pro-fallback/effects.ts",
      "@pro/sound": existsSync("pro/lib/sound.ts")
        ? "./pro/lib/sound.ts"
        : "./lib/pro-fallback/sound.ts",
    },
  },
  // backgrounds and illustrations moved into sections of their own
  async redirects() {
    return [
      ...["ascii-jellyfish", "ascii-butterflies"].map((slug) => ({
        source: `/components/${slug}`,
        destination: `/backgrounds/${slug}`,
        permanent: true,
      })),
      { source: "/primitives/mail-sent", destination: "/illustrations/mail-sent", permanent: true },
      // /blocks briefly replaced /components, which already ranked
      { source: "/blocks", destination: "/components", permanent: true },
      { source: "/blocks/:slug", destination: "/components/:slug", permanent: true },
      ...["metal-button", "passkey-button", "theme-toggle", "otp-input", "comic-glitch-text"].map((slug) => ({
        source: `/components/${slug}`,
        destination: `/primitives/${slug}`,
        permanent: true,
      })),
      // voice bar went back to /components to sit with the rest of the ai kit
      { source: "/primitives/voice-bar", destination: "/components/voice-bar", permanent: true },
      { source: "/components/agent-lanes", destination: "/components/agent-timeline", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:dir(logos|assets|fonts|brand)/:path*",
        headers: PUBLIC_CACHE,
      },
    ];
  },
};

export default nextConfig;
