import { describe, expect, it } from "vitest";
import { PRICING_FAQS, PRICING_FEATURES, PRICING_STEPS } from "@/lib/pricing";

const allCopy = [
  ...PRICING_STEPS.flatMap((item) => [item.title, item.body]),
  ...PRICING_FEATURES.flatMap((item) => [item.title, item.body]),
  ...PRICING_FAQS.flatMap((item) => [item.q, item.a]),
].join(" ");

describe("pricing copy", () => {
  it("describes a percentage platform fee on agreed compensation, not the budget", () => {
    expect(allCopy).toContain("percentage of the compensation");
    expect(allCopy).toContain("not the fee basis");
    expect(allCopy).toContain("100% of their agreed compensation");
  });

  it("never offers a subscription, brief-volume charge or plan tier", () => {
    expect(allCopy).not.toMatch(/subscription (is|for)|per month|brief slot|\/mo\b|Studio|Starter|annual/i);
    expect(allCopy).toContain("There is no subscription");
  });

  it("never states a fixed platform fee rate", () => {
    // "100%" (creators are paid in full) and "0%" (creators pay nothing) are allowed.
    const rates = allCopy.match(/\b\d+(\.\d+)?%/g) ?? [];
    expect(rates.filter((rate) => rate !== "100%" && rate !== "0%")).toEqual([]);
  });
});
