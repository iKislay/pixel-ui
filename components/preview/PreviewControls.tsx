"use client";

import { createContext, useContext, useState } from "react";
import { usePathname } from "next/navigation";
import { activeComponent, propValue, sidebarProps, type ComponentItem } from "@/lib/components";

type PreviewValues = Record<string, string>;

type PreviewControlsContextValue = {
  values: PreviewValues;
  setValue: (name: string, value: string) => void;
  clear: (names: string[]) => void;
};

const PreviewControlsContext =
  createContext<PreviewControlsContextValue | null>(null);

export function PreviewControlsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [values, setValues] = useState<PreviewValues>({});

  const setValue = (name: string, value: string) =>
    setValues((prev) => ({ ...prev, [name]: value }));

  const clear = (names: string[]) =>
    setValues((prev) => Object.fromEntries(Object.entries(prev).filter(([key]) => !names.includes(key))));

  return (
    <PreviewControlsContext.Provider value={{ values, setValue, clear }}>
      {children}
    </PreviewControlsContext.Provider>
  );
}

export function usePreviewValues() {
  const pathname = usePathname();
  const values = useContext(PreviewControlsContext)?.values;
  return (name: string): string | undefined => values?.[`${pathname}:${name}`];
}

export function useClearPreview() {
  const pathname = usePathname();
  const ctx = useContext(PreviewControlsContext);
  return (names: string[]) => ctx?.clear(names.map((name) => `${pathname}:${name}`));
}

// only controls someone has touched, so an untouched demo keeps its authored props
export function usePropValues(item?: ComponentItem): Record<string, unknown> {
  const pathname = usePathname();
  const read = usePreviewValues();
  const values: Record<string, unknown> = {};
  for (const p of sidebarProps(item ?? activeComponent(pathname))) {
    const raw = read(p.name);
    if (raw !== undefined) values[p.name] = propValue(p, raw);
  }
  return values;
}

export function usePreviewControl(name: string, fallback: string) {
  const pathname = usePathname();
  const ctx = useContext(PreviewControlsContext);
  // Values are scoped per page so one component's control values (e.g. a hex
  // color) never leak into another component expecting a different format.
  const key = `${pathname}:${name}`;
  const value = ctx?.values[key] ?? fallback;
  const setValue = (next: string) => ctx?.setValue(key, next);
  return [value, setValue] as const;
}
