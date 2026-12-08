import type { CSSProperties, ComponentProps, ElementType } from "react";
import { cn } from "@/lib/utils";

// typography only, so one style fits any slot: a paragraph, a hero headline, a card title
export const TEXT_STYLES = {
  display: {
    fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
    fontWeight: 700,
    letterSpacing: "-0.04em",
    lineHeight: 0.95,
  },
  serif: { fontFamily: "var(--font-serif)", fontWeight: 400, letterSpacing: "-0.02em", lineHeight: 1.05 },
  editorial: {
    fontFamily: "var(--font-serif)",
    fontWeight: 400,
    fontStyle: "italic",
    letterSpacing: "-0.01em",
    lineHeight: 1.05,
  },
  sans: { fontFamily: "var(--font-sans)", fontWeight: 700, letterSpacing: "-0.025em", lineHeight: 1.1 },
  rounded: { fontFamily: "var(--font-open-runde), var(--font-sans)", fontWeight: 600, letterSpacing: "-0.01em", lineHeight: 1.15 },
  mono: { fontFamily: "var(--font-mono)", fontWeight: 500, letterSpacing: "-0.02em", lineHeight: 1.2 },
  label: {
    fontFamily: "var(--font-sans)",
    fontWeight: 600,
    letterSpacing: "0.14em",
    textTransform: "uppercase",
    lineHeight: 1.2,
  },
} satisfies Record<string, CSSProperties>;

export type TextStyle = keyof typeof TEXT_STYLES;

export type TextProps = ComponentProps<"p"> & {
  variant?: TextStyle;
  as?: "p" | "span" | "h1" | "h2" | "h3" | "h4";
};

export function Text({ variant = "sans", as = "p", style, className, ...props }: TextProps) {
  const Tag: ElementType = as;
  return (
    <Tag
      data-slot="text"
      data-variant={variant}
      style={{ ...TEXT_STYLES[variant], ...style }}
      className={cn("text-balance", className)}
      {...props}
    />
  );
}
