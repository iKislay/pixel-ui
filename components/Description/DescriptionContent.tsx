"use client";

import Link from "next/link";
import { type ComponentItem } from "@/lib/components";
import { cn } from "@/lib/utils";
import PanelCode from "./PanelCode";
import InstallCommand from "./InstallCommand";
import SourceCodePreview from "./SourceCodePreview";
import DependencyPill from "./DependencyPill";
import PropsTable from "./PropsTable";
import { ChartEffectNotice } from "../charts/ChartEffectControls";
import { SOURCE_LOADING } from "./fetchSource";
import { useChartEffect } from "@/lib/chart-effects";
import { useLiveUsage } from "@/lib/live-usage";
import { soundWiring, usePro, useSoundPreview } from "@/lib/sound-preview";
import Tag from "../Tag";

type DescriptionContentProps = {
  item?: ComponentItem;
  onOpenCode?: () => void;
  className?: string;
};

function SectionLabel({
  as: Tag = "p",
  children,
}: {
  as?: "p" | "h1" | "h2";
  children: React.ReactNode;
}) {
  return (
    <Tag className="text-xs font-medium uppercase tracking-normal text-foreground/40">
      {children}
    </Tag>
  );
}

export default function DescriptionContent({
  item,
  onOpenCode,
  className,
}: DescriptionContentProps) {
  const { choice: effect } = useChartEffect();
  const usage = useLiveUsage(item);
  const sound = useSoundPreview(!!item?.sound);
  const paid = !!item?.pro || !!effect;
  const pro = usePro(paid);
  return (
    <div className={cn("flex flex-col gap-12 text-left", className)}>
      <div className="flex flex-col gap-4">
        <SectionLabel as="h1">{item?.name ?? "Component"}</SectionLabel>
        <p className="text-2xl font-semibold leading-relaxed font-sans text-foreground/90">
          {item?.description ?? "This component is not available yet."}
        </p>
      </div>

      {item?.dependencies && item.dependencies.length > 0 && (
        <div className="flex flex-col gap-3">
          <SectionLabel as="h2">Dependencies</SectionLabel>
          <div className="flex flex-wrap gap-2">
            {item.dependencies.map((dep) => (
              <DependencyPill key={dep.name} name={dep.name} icon={dep.icon} />
            ))}
          </div>
        </div>
      )}

      {item?.registry && (
        <div className="flex flex-col gap-3">
          <SectionLabel as="h2">Installation</SectionLabel>
          {effect ? (
            <ChartEffectNotice>The {effect.label.toLowerCase()} effect installs from the Pro registry.</ChartEffectNotice>
          ) : (
            <InstallCommand item={item} />
          )}
        </div>
      )}

      {usage && (
        <div className="flex flex-col gap-3">
          <SectionLabel as="h2">How to use</SectionLabel>
          <PanelCode code={usage} maxLines={15} />
        </div>
      )}

      {item?.registry && (
        <div className="flex flex-col gap-3">
          <SectionLabel as="h2">Source Code</SectionLabel>
          {paid && pro === undefined ? (
            <PanelCode code={SOURCE_LOADING} />
          ) : item.pro && !pro ? (
            <div className="flex flex-col items-start gap-3 rounded-lg bg-muted p-4">
              <p className="text-sm leading-relaxed text-foreground/70">
                The source comes with Pro. Install it with your license key and
                the file is yours to edit.
              </p>
              <Link
                href="/pricing"
                className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white transition-colors duration-150 ease-out hover:bg-brand-hover"
              >
                Get Pro
              </Link>
            </div>
          ) : item.sound && sound.on && sound.pro ? (
            <div className="flex flex-col gap-3">
              <p className="text-sm leading-relaxed text-foreground/70">
                Add the sounds, then pass them to the component.
              </p>
              <InstallCommand item={{ registry: "sound", pro: true }} />
              <PanelCode code={soundWiring(item.name.replace(/ /g, ""), item.sound)} />
              <SourceCodePreview item={item} onOpenCode={onOpenCode} />
            </div>
          ) : item.sound && sound.on ? (
            <div className="flex flex-col items-start gap-3 rounded-lg bg-muted p-4">
              <p className="flex items-center gap-2 text-sm leading-relaxed text-foreground/70">
                <Tag tone="pro" />
                The code with sound comes with Pro.
              </p>
              <p className="-mt-1 text-sm leading-relaxed text-foreground/50">
                Turn sound off to copy it without.
              </p>
              <div className="flex gap-2">
                <Link
                  href="/pricing"
                  className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white transition-colors duration-150 ease-out hover:bg-brand-hover"
                >
                  Get Pro
                </Link>
                <button
                  type="button"
                  onClick={() => sound.setOn(false)}
                  className="rounded-lg bg-background px-3 py-1.5 text-xs font-semibold text-foreground/80 transition-colors duration-150 ease-out hover:text-foreground"
                >
                  Turn sound off
                </button>
              </div>
            </div>
          ) : (
            effect && pro ? (
              <div className="flex flex-col gap-3">
                <p className="text-sm leading-relaxed text-foreground/70">
                  Add the {effect.label.toLowerCase()} effect, then pass it to the chart.
                </p>
                <SourceCodePreview item={effect} />
                <SourceCodePreview item={item} onOpenCode={onOpenCode} />
              </div>
            ) : effect ? (
              <ChartEffectNotice>The {effect.label.toLowerCase()} source comes with Pro.</ChartEffectNotice>
            ) : (
              <SourceCodePreview item={item} onOpenCode={onOpenCode} />
            )
          )}
        </div>
      )}

      {item?.props && item.props.length > 0 && (
        <div className="flex flex-col gap-3">
          <SectionLabel as="h2">Props</SectionLabel>
          <p className="-mt-1 text-sm leading-relaxed text-foreground/70">
            Options you can pass to customize this component.
          </p>
          <PropsTable props={item.props} />
        </div>
      )}

      {item?.credits && item.credits.length > 0 && (
        <div className="flex flex-col gap-3">
          <SectionLabel as="h2">Credits</SectionLabel>

          <ul className="flex flex-col gap-2 text-sm leading-relaxed text-foreground/70">
            {item.credits.map((credit) => (
              <li key={credit} className="flex gap-2">
                <span className="text-foreground/40">•</span>
                <span>{credit}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
