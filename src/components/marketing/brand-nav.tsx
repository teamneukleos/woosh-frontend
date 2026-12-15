"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, X } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/marketing/theme-toggle";
import { NavDropdown } from "@/components/marketing/nav-dropdown";
import { cn } from "@/lib/cn";
import {
  isMarketingGroupCurrent,
  isMarketingNavCurrent,
  marketingNav,
  type MarketingNavGroup,
} from "@/lib/marketing-nav";

export function BrandNav({ overMedia = false }: { overMedia?: boolean }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [menuPath, setMenuPath] = useState(pathname);
  const [desktopMenu, setDesktopMenu] = useState<string | null>(null);
  const [mobileGroup, setMobileGroup] = useState<string | null>(null);
  const closeTimer = useRef<number | null>(null);
  const menuId = useId();

  if (pathname !== menuPath) {
    setMenuPath(pathname);
    setOpen(false);
    setDesktopMenu(null);
    setMobileGroup(null);
  }

  function cancelClose() {
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }

  function openDesktopMenu(id: string) {
    cancelClose();
    setDesktopMenu(id);
  }

  function closeDesktopMenu() {
    cancelClose();
    setDesktopMenu(null);
  }

  function intentCloseDesktopMenu() {
    cancelClose();
    closeTimer.current = window.setTimeout(() => {
      setDesktopMenu(null);
      closeTimer.current = null;
    }, 140);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open && !desktopMenu) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      setDesktopMenu(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, desktopMenu]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  useEffect(() => () => cancelClose(), []);

  const onMedia = overMedia && !scrolled && !open;
  const leafClass = onMedia
    ? "whitespace-nowrap text-[0.8125rem] transition-colors text-white/70 hover:text-white"
    : "whitespace-nowrap text-[0.8125rem] transition-colors text-mkt-muted hover:text-mkt-fg";
  const leafCurrentClass = onMedia
    ? "font-medium text-white"
    : "font-medium text-mkt-fg";

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 pt-[calc(0.75rem+env(safe-area-inset-top))] transition-[background,border,box-shadow] duration-300 ${
          open
            ? "border-b border-mkt-border bg-[var(--mkt-bg)]"
            : scrolled
              ? "bg-mkt-nav shadow-[0_4px_16px_rgb(18_20_26_/_0.08)] backdrop-blur-xl"
              : "border-b border-transparent"
        }`}
      >
        <nav className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5 md:px-8">
          <Logo href="/" adaptive={!onMedia} light={onMedia} size="md" />

          <div className="hidden items-center gap-6 lg:gap-7 md:flex">
            {marketingNav.map((item) => {
              if (item.kind === "group") {
                const current = isMarketingGroupCurrent(pathname, item);
                return (
                  <NavDropdown
                    key={item.id}
                    id={item.id}
                    label={item.label}
                    items={item.items}
                    current={current}
                    open={desktopMenu === item.id}
                    menuId={`${menuId}-${item.id}`}
                    onMedia={onMedia}
                    onOpen={openDesktopMenu}
                    onClose={closeDesktopMenu}
                    onIntentClose={intentCloseDesktopMenu}
                  />
                );
              }

              const current = isMarketingNavCurrent(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={current ? "page" : undefined}
                  className={cn(leafClass, current && leafCurrentClass)}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <ThemeToggle onMedia={onMedia} />
            <Link
              href="/login"
              className={cn(
                "text-[0.8125rem] transition-colors",
                onMedia
                  ? "text-white/70 hover:text-white"
                  : "text-mkt-muted hover:text-mkt-fg",
              )}
            >
              Log in
            </Link>
            <Link href="/register" className="mkt-cta mkt-cta-primary h-9 px-4 text-[0.8125rem]">
              Sign up
            </Link>
          </div>

          <div className="flex items-center gap-1 md:hidden">
            <ThemeToggle onMedia={onMedia} />
            <button
              type="button"
              className={cn(
                "inline-flex size-10 items-center justify-center rounded-full transition-colors",
                onMedia
                  ? "text-white hover:bg-white/15"
                  : "text-mkt-fg hover:bg-mkt-ghost",
              )}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls={menuId}
              onClick={() => {
                setOpen((value) => {
                  const next = !value;
                  if (next) {
                    const current = marketingNav.find(
                      (item): item is MarketingNavGroup =>
                        item.kind === "group" &&
                        isMarketingGroupCurrent(pathname, item),
                    );
                    setMobileGroup(current?.id ?? "use-cases");
                  }
                  return next;
                });
              }}
            >
              {open ? <X className="size-5" strokeWidth={1.75} /> : <Menu className="size-5" strokeWidth={1.75} />}
            </button>
          </div>
        </nav>
      </header>

      {open ? (
        <div
          id={menuId}
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="fixed inset-x-0 bottom-0 top-[calc(3.5rem+0.75rem+env(safe-area-inset-top))] z-40 bg-[var(--mkt-bg)] md:hidden"
        >
          <div className="mx-auto flex h-full max-w-6xl flex-col overflow-y-auto px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-2">
            <ul className="flex flex-col">
              {marketingNav.map((item) => {
                if (item.kind === "group") {
                  const expanded = mobileGroup === item.id;
                  const current = isMarketingGroupCurrent(pathname, item);
                  const groupId = `${menuId}-mobile-${item.id}`;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        aria-expanded={expanded}
                        aria-controls={groupId}
                        onClick={() =>
                          setMobileGroup((value) =>
                            value === item.id ? null : item.id,
                          )
                        }
                        className={cn(
                          "flex min-h-12 w-full items-center justify-between gap-3 border-b border-mkt-border text-left text-[1.0625rem]",
                          current ? "font-medium text-mkt-fg" : "text-mkt-muted",
                        )}
                      >
                        {item.label}
                        <ChevronDown
                          className={cn(
                            "size-4 opacity-70 transition-transform duration-200",
                            expanded && "rotate-180",
                          )}
                          strokeWidth={1.75}
                          aria-hidden
                        />
                      </button>
                      {expanded ? (
                        <ul id={groupId} className="border-b border-mkt-border pb-2 pt-1">
                          {item.items.map((leaf) => (
                            <li key={leaf.href}>
                              <Link
                                href={leaf.href}
                                onClick={() => {
                                  window.setTimeout(() => setOpen(false), 0);
                                }}
                                className="flex min-h-11 flex-col justify-center py-2 pl-3"
                              >
                                <span className="text-[0.9375rem] font-medium text-mkt-fg">
                                  {leaf.label}
                                </span>
                                {leaf.description ? (
                                  <span className="text-[0.75rem] leading-5 text-mkt-subtle">
                                    {leaf.description}
                                  </span>
                                ) : null}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </li>
                  );
                }

                const current = isMarketingNavCurrent(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={current ? "page" : undefined}
                      onClick={() => {
                        window.setTimeout(() => setOpen(false), 0);
                      }}
                      className={cn(
                        "flex min-h-12 items-center border-b border-mkt-border text-[1.0625rem]",
                        current ? "font-medium text-mkt-fg" : "text-mkt-muted",
                      )}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-auto grid gap-3 pt-8">
              <Link
                href="/login"
                onClick={() => {
                  window.setTimeout(() => setOpen(false), 0);
                }}
                className="mkt-cta mkt-cta-ghost w-full"
              >
                Log in
              </Link>
              <Link
                href="/register"
                onClick={() => {
                  window.setTimeout(() => setOpen(false), 0);
                }}
                className="mkt-cta mkt-cta-primary w-full"
              >
                Sign up
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
