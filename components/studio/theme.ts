import type { CSSProperties } from "react";
import { resolved, type Node } from "@/lib/design/node";

const HEX = /^#[0-9a-f]{6}$/i;

// the template's theme as attributes for whatever holds a page: its scheme, accent and corners
export function theme(template: Node) {
  const v = resolved(template);
  const accent = HEX.test(String(v.accent)) ? String(v.accent) : "#4785ff";
  const scheme = v.scheme === "light" || v.scheme === "dark" ? v.scheme : undefined;
  const style = {
    "--brand": accent,
    "--primary": accent,
    "--ring": accent,
    "--brand-rgb": [1, 3, 5].map((i) => parseInt(accent.slice(i, i + 2), 16)).join(" "),
    "--brand-hover": `color-mix(in srgb, ${accent} 88%, black)`,
    "--brand-border": `color-mix(in srgb, ${accent} 75%, black)`,
    "--brand-gradient": `linear-gradient(180deg, color-mix(in srgb, ${accent} 85%, white) 0%, ${accent} 100%)`,
    "--brand-gradient-hover": `linear-gradient(180deg, color-mix(in srgb, ${accent} 70%, white) 0%, ${accent} 100%)`,
    "--brand-shadow": `inset 0 0 0 1px color-mix(in srgb, ${accent} 75%, black), inset 0 1px 0 0 rgba(255, 255, 255, 0.25)`,
    "--brand-shadow-hover": `inset 0 0 0 1px color-mix(in srgb, ${accent} 65%, black), inset 0 1.5px 0 0 rgba(255, 255, 255, 0.4)`,
    "--radius": `${Math.min(24, Math.max(0, Number(v.radius) || 0))}px`,
  } as CSSProperties;
  return { "data-scheme": scheme, style };
}
