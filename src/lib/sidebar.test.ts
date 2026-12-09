import { describe, expect, it } from "vitest";
import { SIDEBAR_COOKIE, sidebarCollapsedFromCookie, sidebarCookie } from "./sidebar";

describe("sidebar preference cookie", () => {
  it("only an explicit collapsed value collapses the sidebar", () => {
    expect(sidebarCollapsedFromCookie("collapsed")).toBe(true);
    expect(sidebarCollapsedFromCookie("expanded")).toBe(false);
    expect(sidebarCollapsedFromCookie(undefined)).toBe(false);
    expect(sidebarCollapsedFromCookie("")).toBe(false);
  });

  it("writes a site-wide, long-lived, same-site cookie that round-trips", () => {
    for (const collapsed of [true, false]) {
      const cookie = sidebarCookie(collapsed);
      expect(cookie).toMatch(new RegExp(`^${SIDEBAR_COOKIE}=`));
      expect(cookie).toContain("Path=/");
      expect(cookie).toContain("Max-Age=31536000");
      expect(cookie).toContain("SameSite=Lax");
      const value = cookie.split(";")[0].split("=")[1];
      expect(sidebarCollapsedFromCookie(value)).toBe(collapsed);
    }
  });
});
