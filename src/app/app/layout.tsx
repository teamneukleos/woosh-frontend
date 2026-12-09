
import type { Metadata } from "next";

import { cookies } from "next/headers";

import { redirect } from "next/navigation";

import { auth, signOut } from "@/lib/auth";

import { getWorkspaceContext } from "@/lib/workspace";

import { AppShell } from "@/components/layout/app-shell";

import { Surface } from "@/components/surface";

import { noIndex } from "@/lib/seo";

import { countUnreadNotifications } from "@/domains/identity/notifications";

import { countUnreadMessages } from "@/domains/messaging/threads";

import { SIDEBAR_COOKIE, sidebarCollapsedFromCookie } from "@/lib/sidebar";

export const metadata: Metadata = {
  robots: noIndex,
  title: { absolute: "Workspace · Woosh" },
};

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user?.id || session.error === "RefreshFailed") redirect("/login");

  const ctx = await getWorkspaceContext(session.user.id);

  if (!ctx) redirect("/login");

  const [unreadNotifications, unreadMessages, cookieStore] = await Promise.all([
    countUnreadNotifications(),
    countUnreadMessages(),
    cookies(),
  ]);
  const sidebarCollapsed = sidebarCollapsedFromCookie(
    cookieStore.get(SIDEBAR_COOKIE)?.value,
  );

  async function signOutAction() {
    "use server";
    // Clear the session without Auth.js's redirect: that one is built from AUTH_URL,
    // which can point at another origin (e.g. localhost). A relative redirect always
    // stays on the origin the user signed out from.
    await signOut({ redirect: false });
    redirect("/");
  }

  return (
    <Surface name="app">
      <AppShell
        kind={ctx.kind}
        userName={session.user.name}
        userEmail={session.user.email}
        brands={ctx.brands.map((b) => ({ id: b.id, name: b.name }))}
        activeBrandId={ctx.activeBrandId}
        activeBrandName={ctx.activeBrand?.name}
        unreadNotifications={unreadNotifications}
        unreadMessages={unreadMessages}
        membershipRole={ctx.membership?.role}
        isPlatformAdmin={ctx.user.isPlatformAdmin}
        initialSidebarCollapsed={sidebarCollapsed}
        signOutAction={signOutAction}
      >
        {children}
      </AppShell>
    </Surface>
  );
}
