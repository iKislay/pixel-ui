"use client";

import type { ReactNode, Ref } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Recording from "@/components/recordings";
import { cn } from "@/lib/utils";

export type ShelfItem = {
  name: string;
  href: string;
  description?: string;
  registry?: string;
};

const softSpring = { type: "spring", stiffness: 420, damping: 30 } as const;

export function CommandShelf<T extends ShelfItem>({
  items,
  active,
  onActive,
  onPick,
  label,
  listRef,
  listbox = false,
  previewOnMobile = true,
  renderName = (item) => item.name,
  renderBadges,
  className,
}: {
  items: T[];
  active: number;
  onActive: (index: number) => void;
  onPick: (item: T) => void;
  label: string;
  listRef?: Ref<HTMLDivElement>;
  // listbox rows are driven by a combobox input, so they stay out of the tab order
  listbox?: boolean;
  previewOnMobile?: boolean;
  renderName?: (item: T) => ReactNode;
  renderBadges?: (item: T) => ReactNode;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const activeItem = items[active];

  return (
    <div className={cn("grid gap-4 sm:grid-cols-[200px_1fr]", className)}>
      <div
        ref={listRef}
        id={listbox ? "command-menu-shelf" : undefined}
        role={listbox ? "listbox" : undefined}
        aria-label={label}
        className="no-scrollbar flex max-h-[184px] flex-col gap-0.5 overflow-y-auto sm:max-h-[372px]"
      >
        {items.map((item, index) => {
          const selected = index === active;
          const badges = renderBadges?.(item);
          return (
            <Link
              key={item.href}
              href={item.href}
              id={listbox ? `command-item-${item.href}` : undefined}
              role={listbox ? "option" : undefined}
              aria-selected={listbox ? selected : undefined}
              tabIndex={listbox ? -1 : undefined}
              data-index={index}
              onMouseEnter={() => onActive(index)}
              onFocus={() => onActive(index)}
              onClick={(e) => {
                e.preventDefault();
                onPick(item);
              }}
              className={cn(
                "relative flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3 text-[14px] font-semibold outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-brand/60",
                selected ? "text-black dark:text-white" : "text-[#868593]",
              )}
            >
              {selected && (
                <motion.span
                  layoutId={`${label}-row`}
                  transition={reduceMotion ? { duration: 0 } : softSpring}
                  className="absolute inset-0 rounded-xl bg-[#F4F4F9] dark:bg-[#2C2C2E]"
                />
              )}
              <span className="relative truncate">{renderName(item)}</span>
              {badges && (
                <span className="relative ml-auto flex shrink-0 gap-1">{badges}</span>
              )}
            </Link>
          );
        })}
      </div>

      <div
        className={cn(
          "order-first min-w-0 sm:order-none",
          !previewOnMobile && "hidden sm:block",
        )}
      >
        <div
          onClick={() => activeItem && onPick(activeItem)}
          className="relative aspect-4/3 cursor-pointer overflow-hidden rounded-[20px] bg-[#F4F4F9] dark:bg-[#121212]"
        >
          <AnimatePresence initial={false}>
            {activeItem && (
              <motion.div
                key={activeItem.href}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className="absolute inset-0"
              >
                <Recording slug={activeItem.registry} playing />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="mt-3 h-10 overflow-hidden px-1">
          <AnimatePresence mode="wait" initial={false}>
            {activeItem?.description && (
              <motion.p
                key={activeItem.href}
                initial={
                  reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6, filter: "blur(4px)" }
                }
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={
                  reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, filter: "blur(4px)" }
                }
                transition={{ duration: 0.16, ease: "easeOut" }}
                className="line-clamp-2 text-[13px] font-medium text-[#868593]"
              >
                {activeItem.description}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
