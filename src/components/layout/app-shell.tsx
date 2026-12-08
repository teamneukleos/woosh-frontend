
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { getSession } from "next-auth/react";
import { io } from "socket.io-client";

import {
  Bell,
  ChevronsUpDown,
  LogOut,
  Menu,
  MoreHorizontal,
  Settings,
  X,
} from "lucide-react";

import { Logo } from "@/components/ui/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { BrandSwitcher } from "@/components/brand-switcher";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { groupNav, navForSeat, type NavItem } from "@/lib/nav";
import { cn } from "@/lib/cn";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { nestSocketOrigin } from "@/lib/socket";
import { nestRequest } from "@/lib/nest";

type ShellBrand = { id: string; name: string };

export function AppShell({
  kind,
  userName,
  userEmail,
  brands,
  activeBrandId,
  activeBrandName,
  unreadNotifications = 0,
  unreadMessages = 0,
  membershipRole,
  isPlatformAdmin = false,
  signOutAction,
  children,
}: {
  kind: string;
  userName?: string | null;
  userEmail?: string | null;
  brands: ShellBrand[];
  activeBrandId?: string | null;
  activeBrandName?: string | null;
  unreadNotifications?: number;
  unreadMessages?: number;
  membershipRole?: string | null;
  isPlatformAdmin?: boolean;
  signOutAction: () => Promise<void>;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [liveUnreadMessages, setLiveUnreadMessages] = useState(unreadMessages);

  const refreshUnreadMessages = useCallback(async () => {
  try {
    const session = await getSession();

    if (!session?.accessToken) return;

    const count = await nestRequest<number>(
      "/conversations/unread-count",
      {
        accessToken: session.accessToken,
      },
    );

    setLiveUnreadMessages(count);
  } catch (error) {
    console.error("Failed to refresh unread messages:", error);
  }
}, []);

  useEffect(() => {
    let cancelled = false;
    let socket: ReturnType<typeof io> | null = null;

    async function connect() {
      const session = await getSession();

      if (cancelled || !session?.accessToken) return;

      socket = io(`${nestSocketOrigin()}/realtime`, {
        path: "/socket.io",
        auth: { token: session.accessToken },
        transports: ["websocket", "polling"],
        withCredentials: true,
      });

      socket.on("message.unread", () => {
        void refreshUnreadMessages();
      });

      socket.on("connect_error", async () => {
        const next = await getSession();

        if (next?.accessToken && socket) {
          socket.auth = { token: next.accessToken };
        }
      });
    }

    void connect();

    return () => {
      cancelled = true;
      socket?.disconnect();
    };
  }, [refreshUnreadMessages]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void refreshUnreadMessages();
    }, 500);

    return () => window.clearTimeout(timeout);
  }, [pathname, refreshUnreadMessages]);

  useEffect(() => {
    function handleFocus() {
      void refreshUnreadMessages();
    }

    window.addEventListener("focus", handleFocus);

    return () => window.removeEventListener("focus", handleFocus);
  }, [refreshUnreadMessages]);

  const nav = navForSeat(kind, {
    role: membershipRole,
    isPlatformAdmin,
  });

  const groups = groupNav(nav);
  const mobileNav = nav.filter((item) => item.mobile);

  const showActiveBrand =
    Boolean(activeBrandName) &&
    (kind === "agency" || kind === "brand" || kind === "admin");

  const canSwitchBrand = showActiveBrand && brands.length > 1;

  function isActive(href: string) {
    if (href === "/app") return pathname === "/app";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="flex min-h-full flex-1 bg-[var(--surface-base)]">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col bg-[#07070a] px-3 py-4 text-white md:flex">
        <div className="px-2 pb-4">
          <Logo href="/app" light size="sm" />
          {showActiveBrand ? (
            <ActiveBrandName
              name={activeBrandName!}
              className="mt-3 truncate text-sm font-semibold tracking-[-0.01em] text-white"
            />
          ) : null}
          <p
            className={cn(
              "text-[0.75rem] capitalize text-white/45",
              showActiveBrand ? "mt-0.5" : "mt-3",
            )}
          >
            {kind}
          </p>
        </div>

        {canSwitchBrand ? (
          <div className="mb-3 px-0.5">
            <p className="px-2.5 pb-0.5 text-[0.6875rem] font-medium text-white/35">
              Switch brand
            </p>
            <BrandSwitcher
              brands={brands}
              activeBrandId={activeBrandId}
              className="text-white"
            />
          </div>
        ) : null}

        <nav className="flex flex-1 flex-col gap-4 overflow-y-auto pr-0.5">
          {groups.map((group) => (
            <div
              key={group.label ?? group.items[0]?.href}
              className="flex flex-col gap-0.5"
            >
              {group.label ? (
                <p className="px-2.5 pb-1 text-[0.6875rem] font-medium text-white/35">
                  {group.label}
                </p>
              ) : null}

              {group.items.map((item) => (
                <SidebarLink
                  key={item.href}
                  item={item}
                  active={isActive(item.href)}
                  unreadNotifications={unreadNotifications}
                  unreadMessages={liveUnreadMessages}
                />
              ))}
            </div>
          ))}
        </nav>

        <div className="mt-3 border-t border-white/10 pt-3">
          <UserMenu
            name={userName}
            email={userEmail}
            unreadNotifications={unreadNotifications}
            signOutAction={signOutAction}
          />
        </div>
      </aside>

      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent
          side="left"
          className="flex w-[min(92vw,18rem)] flex-col border-white/10 bg-[#07070a] p-4 pt-[max(1rem,env(safe-area-inset-top))] text-white md:hidden"
        >
          <SheetTitle className="sr-only">Woosh navigation</SheetTitle>

          <div className="mb-4 flex items-center justify-between">
            <Logo href="/app" light />
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="text-white hover:bg-white/10"
              aria-label="Close navigation"
              onClick={() => setDrawerOpen(false)}
            >
              <X aria-hidden="true" className="size-5" />
            </Button>
          </div>

          <Badge tone="blue" className="mb-3 w-fit capitalize">
            {kind}
          </Badge>

          {showActiveBrand ? (
            <ActiveBrandName
              name={activeBrandName!}
              className="mb-3 truncate px-0.5 text-sm font-semibold text-white"
            />
          ) : null}

          {canSwitchBrand ? (
            <div className="mb-4">
              <p className="px-0.5 pb-1 text-[0.6875rem] font-medium text-white/35">
                Switch brand
              </p>
              <BrandSwitcher
                brands={brands}
                activeBrandId={activeBrandId}
                className="text-white"
              />
            </div>
          ) : null}

          <nav className="flex flex-1 flex-col gap-4 overflow-y-auto">
            {groups.map((group) => (
              <div
                key={group.label ?? group.items[0]?.href}
                className="flex flex-col gap-0.5"
              >
                {group.label ? (
                  <p className="px-2.5 pb-1 text-[0.6875rem] font-medium text-white/35">
                    {group.label}
                  </p>
                ) : null}

                {group.items.map((item) => (
                  <SidebarLink
                    key={item.href}
                    item={item}
                    active={isActive(item.href)}
                    unreadNotifications={unreadNotifications}
                    unreadMessages={liveUnreadMessages}
                    onNavigate={() => setDrawerOpen(false)}
                  />
                ))}
              </div>
            ))}
          </nav>

          <div className="mt-4 border-t border-white/10 pt-4">
            <UserMenu
              name={userName}
              email={userEmail}
              unreadNotifications={unreadNotifications}
              signOutAction={signOutAction}
            />
          </div>
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-12 items-center gap-2 border-b border-[var(--woosh-border)] bg-white/90 px-3 pt-[env(safe-area-inset-top)] backdrop-blur-xl md:hidden">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Open navigation"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            <Menu aria-hidden="true" className="size-5" />
          </Button>

          <Logo href="/app" size="sm" />

          {showActiveBrand ? (
            <ActiveBrandName
              name={activeBrandName!}
              className="min-w-0 truncate text-sm font-semibold text-[var(--text-strong)]"
            />
          ) : null}

          <div className="ml-auto">
            <Link
              href="/app/notifications"
              aria-label={
                unreadNotifications
                  ? `Notifications, ${unreadNotifications} unread`
                  : "Notifications"
              }
              className="relative grid size-10 place-items-center rounded-full text-[var(--text-strong)] transition hover:bg-black/[0.045] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--woosh-ring)]"
            >
              <Bell aria-hidden="true" className="size-5" />
              <UnreadCount count={unreadNotifications} tone="on-light" />
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-5 pb-[calc(5.25rem+env(safe-area-inset-bottom))] sm:px-6 md:px-8 md:py-8 md:pb-8">
          {children}
        </main>

        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--woosh-border)] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
          <ul className="mx-auto flex max-w-lg items-stretch justify-between px-1 py-1">
            {mobileNav.slice(0, 4).map((item) => (
              <li key={item.href} className="flex-1">
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1 text-[0.625rem] font-medium transition focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)]",
                    isActive(item.href)
                      ? "text-[var(--woosh-blue)]"
                      : "text-[var(--text-muted)]",
                  )}
                >
                  <item.icon
                    aria-hidden="true"
                    className="size-5"
                    strokeWidth={1.75}
                  />
                  {item.label}
                </Link>
              </li>
            ))}

            <li className="flex-1">
              <button
                type="button"
                className="flex min-h-11 w-full flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1 text-[0.625rem] font-medium text-[var(--text-muted)] transition hover:bg-black/[0.04] focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)]"
                aria-label="Open all navigation"
                onClick={() => setDrawerOpen(true)}
              >
                <MoreHorizontal aria-hidden="true" className="size-5" />
                More
              </button>
            </li>
          </ul>
        </nav>
      </div>
    </div>
  );
}

function ActiveBrandName({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  return (
    <p className={className} aria-live="polite">
      <span className="sr-only">Active brand: </span>
      {name}
    </p>
  );
}

function SidebarLink({
  item,
  active,
  unreadNotifications = 0,
  unreadMessages = 0,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  unreadNotifications?: number;
  unreadMessages?: number;
  onNavigate?: () => void;
}) {
  const showUnreadNotifications =
    item.href === "/app/notifications" && unreadNotifications > 0;

  const showUnreadMessages =
    item.href === "/app/messages" && unreadMessages > 0;

  const unreadCount = showUnreadMessages
    ? unreadMessages
    : unreadNotifications;

  const showUnread = showUnreadNotifications || showUnreadMessages;

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      aria-label={
        showUnread
          ? `${item.label}, ${unreadCount} unread`
          : undefined
      }
      className={cn(
        "flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[0.8125rem] font-medium tracking-[-0.01em] transition focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)]",
        active
          ? "bg-white/10 text-white"
          : "text-white/55 hover:bg-white/[0.06] hover:text-white",
      )}
    >
      <item.icon
        aria-hidden="true"
        className="size-4 shrink-0"
        strokeWidth={1.75}
      />

      {item.label}

      {showUnread ? (
        <UnreadCount count={unreadCount} tone="on-dark" />
      ) : null}
    </Link>
  );
}

function UserMenu({
  name,
  email,
  unreadNotifications = 0,
  signOutAction,
}: {
  name?: string | null;
  email?: string | null;
  unreadNotifications?: number;
  signOutAction: () => Promise<void>;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left transition hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--woosh-blue)]"
        >
          <Avatar name={name || email || "User"} size="sm" />

          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-white">
              {name || "Account"}
            </span>
            <span className="block truncate text-xs text-white/45">
              {email}
            </span>
          </span>

          <ChevronsUpDown
            aria-hidden="true"
            className="size-4 text-white/45"
          />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel>Account</DropdownMenuLabel>

        <DropdownMenuItem asChild>
          <Link href="/app/settings">
            <Settings aria-hidden="true" className="size-4" />
            Settings
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem asChild>
          <Link href="/app/notifications">
            <Bell aria-hidden="true" className="size-4" />
            Notifications
            {unreadNotifications > 0 ? (
              <span className="ml-auto text-xs font-semibold text-[var(--woosh-blue)]">
                {formatUnreadCount(unreadNotifications)}
              </span>
            ) : null}
          </Link>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onSelect={(e) => {
            e.preventDefault();
            const form = document.getElementById(
              "woosh-signout",
            ) as HTMLFormElement | null;
            form?.requestSubmit();
          }}
        >
          <LogOut aria-hidden="true" className="size-4" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>

      <form id="woosh-signout" action={signOutAction} className="hidden" />
    </DropdownMenu>
  );
}

function formatUnreadCount(count: number) {
  return count > 99 ? "99+" : String(count);
}

function UnreadCount({
  count,
  tone,
}: {
  count: number;
  tone: "on-dark" | "on-light";
}) {
  if (count <= 0) return null;

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex min-w-5 items-center justify-center rounded-full px-1.5 text-[0.625rem] font-semibold leading-5",
        tone === "on-dark"
          ? "ml-auto bg-[var(--woosh-blue)] text-white"
          : "absolute right-1 top-1 min-w-4 px-1 leading-4 bg-[var(--woosh-blue)] text-white",
      )}
    >
      {formatUnreadCount(count)}
    </span>
  );
}
