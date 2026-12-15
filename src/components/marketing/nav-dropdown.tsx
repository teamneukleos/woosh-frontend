"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import type { MarketingNavLeaf } from "@/lib/marketing-nav";

export function NavDropdown({
  id,
  label,
  items,
  current,
  open,
  menuId,
  onMedia = false,
  onOpen,
  onClose,
  onIntentClose,
}: {
  id: string;
  label: string;
  items: readonly MarketingNavLeaf[];
  current: boolean;
  open: boolean;
  menuId: string;
  onMedia?: boolean;
  onOpen: (id: string) => void;
  onClose: () => void;
  onIntentClose: () => void;
}) {
  const triggerClass = cn(
    "inline-flex items-center gap-1 whitespace-nowrap text-[0.8125rem] transition-colors",
    onMedia
      ? current || open
        ? "font-medium text-white"
        : "text-white/70 hover:text-white"
      : current || open
        ? "font-medium text-mkt-fg"
        : "text-mkt-muted hover:text-mkt-fg",
  );

  return (
    <div
      className="relative"
      onMouseEnter={() => onOpen(id)}
      onMouseLeave={onIntentClose}
    >
      <button
        type="button"
        className={triggerClass}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={menuId}
        onClick={() => (open ? onClose() : onOpen(id))}
      >
        {label}
        <ChevronDown
          className={cn(
            "size-3.5 opacity-70 transition-transform duration-200",
            open && "rotate-180",
          )}
          strokeWidth={1.75}
          aria-hidden
        />
      </button>

      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label={label}
          className="absolute left-1/2 top-full z-50 w-[min(20.5rem,calc(100vw-2.5rem))] -translate-x-1/2 pt-3"
        >
          <div className="rounded-2xl border border-mkt-border bg-mkt-panel p-1.5 shadow-[0_12px_40px_rgb(18_20_26_/_0.14)]">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                role="menuitem"
                onClick={() => {
                  window.setTimeout(onClose, 0);
                }}
                className="block rounded-xl px-3 py-2.5 transition-colors hover:bg-mkt-ghost"
              >
                <span className="block text-[0.8125rem] font-medium text-mkt-fg">
                  {item.label}
                </span>
                {item.description ? (
                  <span className="mt-0.5 block text-[0.75rem] leading-5 text-mkt-subtle">
                    {item.description}
                  </span>
                ) : null}
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
