"use client";

import type { ComponentProps, ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type ProviderButtonFeedback = "press";

const GOOGLE = (
  <svg viewBox="0 0 24 24" aria-hidden>
    <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.66-.22-2.45H12v4.63h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.8Z" />
    <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.9l-3.88-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.11A12 12 0 0 0 12 24Z" />
    <path fill="#FBBC05" d="M5.29 14.29a7.2 7.2 0 0 1 0-4.58V6.6H1.28a12 12 0 0 0 0 10.8l4.01-3.11Z" />
    <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44A11.53 11.53 0 0 0 12 0 12 12 0 0 0 1.28 6.6l4.01 3.11C6.23 6.88 8.88 4.77 12 4.77Z" />
  </svg>
);

const GITHUB = (
  <svg viewBox="0 0 32 32" aria-hidden>
    <path
      fill="currentColor"
      d="M16,2.345c7.735,0,14,6.265,14,14-.002,6.015-3.839,11.359-9.537,13.282-.7,.14-.963-.298-.963-.665,0-.473,.018-1.978,.018-3.85,0-1.312-.437-2.152-.945-2.59,3.115-.35,6.388-1.54,6.388-6.912,0-1.54-.543-2.783-1.435-3.762,.14-.35,.63-1.785-.14-3.71,0,0-1.173-.385-3.85,1.435-1.12-.315-2.31-.472-3.5-.472s-2.38,.157-3.5,.472c-2.677-1.802-3.85-1.435-3.85-1.435-.77,1.925-.28,3.36-.14,3.71-.892,.98-1.435,2.24-1.435,3.762,0,5.355,3.255,6.563,6.37,6.913-.403,.35-.77,.963-.893,1.872-.805,.368-2.818,.963-4.077-1.155-.263-.42-1.05-1.452-2.152-1.435-1.173,.018-.472,.665,.017,.927,.595,.332,1.277,1.575,1.435,1.978,.28,.787,1.19,2.293,4.707,1.645,0,1.173,.018,2.275,.018,2.607,0,.368-.263,.787-.963,.665-5.719-1.904-9.576-7.255-9.573-13.283,0-7.735,6.265-14,14-14Z"
    />
  </svg>
);

const GMAIL = (
  <svg viewBox="0 0 24 24" aria-hidden>
    <path fill="#4285F4" d="M1.64 21h3.82v-9.27L0 7.64v11.72C0 20.27.73 21 1.64 21Z" />
    <path fill="#34A853" d="M18.55 21h3.81c.91 0 1.64-.73 1.64-1.64V7.64l-5.45 4.09V21Z" />
    <path fill="#FBBC05" d="M18.55 4.64v7.09L24 7.64V5.45c0-2.02-2.31-3.17-3.93-1.96l-1.52 1.15Z" />
    <path fill="#EA4335" d="M5.45 11.73V4.64L12 9.55l6.55-4.91v7.09L12 16.64l-6.55-4.91Z" />
    <path fill="#C5221F" d="M0 5.45v2.19l5.45 4.09V4.64L3.93 3.49C2.31 2.28 0 3.43 0 5.45Z" />
  </svg>
);

const OUTLOOK = (
  <svg viewBox="0 0 24 24" aria-hidden>
    <path fill="#0A64C8" d="M9 4.5h13.25c.97 0 1.75.78 1.75 1.75v11.5c0 .97-.78 1.75-1.75 1.75H9V4.5Z" />
    <path fill="#28A8EA" d="M9 9.5 24 7v1.6l-7.6 5.5L9 9.5Z" />
    <rect width="13" height="13" x="0" y="5.5" fill="#0F78D4" rx="1.6" />
    <path
      fill="#fff"
      d="M6.5 8.6c-1.95 0-3.2 1.45-3.2 3.42 0 1.94 1.23 3.38 3.16 3.38 1.95 0 3.24-1.44 3.24-3.44 0-1.93-1.24-3.36-3.2-3.36Zm-.03 5.38c-1 0-1.6-.88-1.6-2s.6-1.98 1.62-1.98c1 0 1.58.9 1.58 1.98 0 1.15-.58 2-1.6 2Z"
    />
  </svg>
);

const PROVIDERS = {
  google: { name: "Google", icon: GOOGLE },
  github: { name: "GitHub", icon: GITHUB },
  gmail: { name: "Gmail", icon: GMAIL },
  outlook: { name: "Outlook", icon: OUTLOOK },
};

export type Provider = keyof typeof PROVIDERS;

export type ProviderButtonProps = Omit<ComponentProps<typeof motion.button>, "children"> & {
  provider: Provider;
  children?: ReactNode;
  onFeedback?: (event: ProviderButtonFeedback) => void;
};

export function ProviderButton({ provider, type = "button", className, children, onClick, onFeedback, ...props }: ProviderButtonProps) {
  const reduce = useReducedMotion();
  const { name, icon } = PROVIDERS[provider];

  return (
    <motion.button
      data-slot="provider-button"
      data-provider={provider}
      type={type}
      whileTap={reduce || props.disabled ? undefined : { scale: 0.96 }}
      transition={{ type: "spring", stiffness: 700, damping: 28 }}
      onClick={(event) => {
        onFeedback?.("press");
        onClick?.(event);
      }}
      className={cn(
        "group/provider inline-flex h-11 shrink-0 cursor-pointer select-none items-center justify-center gap-2.5 rounded-full bg-background px-5 text-sm font-medium whitespace-nowrap text-foreground ring-1 ring-inset ring-foreground/[0.12] outline-hidden transition-[background-color,box-shadow] duration-200 hover:bg-foreground/[0.03] hover:ring-foreground/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none [&_svg]:size-[18px] [&_svg]:shrink-0",
        className,
      )}
      {...props}
    >
      <span className="transition-transform duration-300 ease-[cubic-bezier(0.2,0.9,0.3,1.4)] group-hover/provider:-rotate-6 group-hover/provider:scale-110 motion-reduce:transition-none motion-reduce:group-hover/provider:transform-none">
        {icon}
      </span>
      {children ?? name}
    </motion.button>
  );
}
