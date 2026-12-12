"use client";

import type { ComponentProps, ReactNode } from "react";
import { Check } from "lucide-react";
import { Card, type CardProps } from "@/components/ui/pixel/card";
import { Caption } from "@/components/ui/pixel/caption";
import { HaloText, HALO_PALETTES } from "@/components/ui/pixel/halo-text";
import { RisingGlow } from "@/components/ui/pixel/rising-glow";
import { cn } from "@/lib/utils";

export type PricingFeature = { label: ReactNode; icon?: ReactNode };

export type PricingCardProps = Omit<CardProps, "title"> & {
  title: ReactNode;
  price: ReactNode;
  period?: ReactNode;
  action?: ReactNode;
  features?: PricingFeature[];
  footer?: ReactNode;
  background?: ReactNode;
  halo?: keyof typeof HALO_PALETTES;
};

const DEFAULT_BACKGROUND = <RisingGlow lines={[]} emphasis="" interactive={false} />;

export function PricingCard({
  title,
  price,
  period,
  action,
  features = [],
  footer,
  background = DEFAULT_BACKGROUND,
  halo,
  className,
  children,
  ...props
}: PricingCardProps) {
  return (
    <Card
      data-slot="pricing-card"
      className={cn("w-full max-w-sm gap-0 rounded-[32px] border border-foreground/[0.06] p-0 shadow-xl shadow-foreground/[0.06]", className)}
      {...props}
    >
      {background && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 [mask-image:linear-gradient(to_bottom,black_65%,transparent)] *:absolute *:inset-0 *:size-full"
        >
          {background}
        </div>
      )}
      <div className="flex flex-col gap-6 p-7">
        <div className="flex flex-col gap-3">
          {halo ? (
            <HaloText as="h3" palette={halo} className="w-fit text-2xl font-semibold tracking-tight">
              {title}
            </HaloText>
          ) : (
            <h3 className="text-2xl font-semibold tracking-tight">{title}</h3>
          )}
          <div className="flex items-center gap-4">
            <span className="text-5xl font-semibold tracking-tight tabular-nums">{price}</span>
            {period && <span className="text-[15px] leading-snug text-foreground/75">{period}</span>}
          </div>
        </div>
        {action}
      </div>
      <div className={cn("flex flex-col gap-5 px-7 pt-2 pb-7", !background && "border-t border-foreground/[0.07] pt-7")}>
        {features.length > 0 && (
          <ul className="flex flex-col gap-3.5 text-[15px]">
            {features.map((feature, i) => (
              <li key={i} className="flex items-center gap-3">
                <span className="grid size-5 shrink-0 place-items-center [&_svg]:size-5">{feature.icon ?? <Check aria-hidden strokeWidth={2.25} />}</span>
                {feature.label}
              </li>
            ))}
          </ul>
        )}
        {children}
        {footer && <Caption className="pt-1">{footer}</Caption>}
      </div>
    </Card>
  );
}

export type PricingSectionProps = Omit<ComponentProps<"section">, "title"> & {
  title?: ReactNode;
  description?: ReactNode;
};

export function PricingSection({ title, description, className, children, ...props }: PricingSectionProps) {
  return (
    <section data-slot="pricing-section" className={cn("flex w-full flex-col gap-12", className)} {...props}>
      {(title || description) && (
        <div className="flex max-w-xl flex-col gap-5">
          {title && <h2 className="font-serif text-5xl leading-[1.05] tracking-[-0.02em] text-balance sm:text-6xl">{title}</h2>}
          {description && <Caption className="max-w-md">{description}</Caption>}
        </div>
      )}
      <div className="flex flex-wrap gap-8">{children}</div>
    </section>
  );
}
