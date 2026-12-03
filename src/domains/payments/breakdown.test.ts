import { describe, expect, it } from "vitest";
import {
  acceptConfirmMessage,
  formatCommissionRate,
  formatMoney,
  type BrandPaymentBreakdown,
} from "./breakdown";

const quote = (over: Partial<BrandPaymentBreakdown> = {}): BrandPaymentBreakdown => ({
  basis: "quote",
  currency: "NGN",
  creatorCompensation: 100000,
  commission: 10000,
  commissionRateBps: 1000,
  total: 110000,
  ...over,
});

describe("brand payment breakdown formatting", () => {
  it("formats naira and other currencies without recalculating", () => {
    expect(formatMoney(110000, "NGN")).toBe("₦110,000");
    expect(formatMoney(358.33, "NGN")).toBe("₦358.33");
    expect(formatMoney(5, "USD")).toBe("USD 5");
  });

  it("shows rates from basis points, including 0% and fractions", () => {
    expect(formatCommissionRate(0)).toBe("0%");
    expect(formatCommissionRate(1000)).toBe("10%");
    expect(formatCommissionRate(1250)).toBe("12.5%");
  });

  it("states the exact backend total in the accept confirmation", () => {
    expect(acceptConfirmMessage(quote())).toBe(
      "Accept this creator and reserve ₦110,000 from the brand wallet? That is ₦100,000 creator compensation plus ₦10,000 Woosh platform fee (10%).",
    );
    expect(
      acceptConfirmMessage(
        quote({ commission: 0, commissionRateBps: 0, total: 100000 }),
      ),
    ).toContain("reserve ₦100,000 from the brand wallet? That is ₦100,000 creator compensation plus ₦0 Woosh platform fee (0%).");
  });
});
