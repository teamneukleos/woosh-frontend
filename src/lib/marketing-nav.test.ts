import { describe, expect, it } from "vitest";
import {
  isMarketingGroupCurrent,
  isMarketingNavCurrent,
  marketingNav,
} from "./marketing-nav";

describe("marketing nav", () => {
  it("marks hashed use-case links as current on the hub", () => {
    expect(isMarketingNavCurrent("/use-cases", "/use-cases#ugc-for-ads")).toBe(
      true,
    );
    expect(isMarketingNavCurrent("/pricing", "/use-cases#ugc-for-ads")).toBe(
      false,
    );
  });

  it("marks For you when any audience page is open", () => {
    const group = marketingNav.find((item) => item.kind === "group" && item.id === "for-you");
    expect(group?.kind).toBe("group");
    if (group?.kind !== "group") return;
    expect(isMarketingGroupCurrent("/for-brands", group)).toBe(true);
    expect(isMarketingGroupCurrent("/creators", group)).toBe(false);
  });
});
