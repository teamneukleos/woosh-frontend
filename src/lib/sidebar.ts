/**
 * Desktop sidebar preference (expanded or collapsed to icons).
 *
 * Stored in a cookie rather than localStorage so the server layout can render the saved
 * width on first paint: no expanded-then-collapsed flash after hydration. Only affects
 * the desktop sidebar; the mobile drawer is unchanged.
 */
export const SIDEBAR_COOKIE = "woosh-sidebar";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export function sidebarCollapsedFromCookie(value: string | undefined | null) {
  return value === "collapsed";
}

/** The Set-Cookie string written by the browser when the user toggles the sidebar. */
export function sidebarCookie(collapsed: boolean) {
  return `${SIDEBAR_COOKIE}=${collapsed ? "collapsed" : "expanded"}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax`;
}
