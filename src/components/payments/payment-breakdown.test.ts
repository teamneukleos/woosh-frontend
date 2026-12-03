import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PaymentBreakdown } from "./payment-breakdown";

const render = (props: Parameters<typeof PaymentBreakdown>[0]) =>
  renderToStaticMarkup(createElement(PaymentBreakdown, props));

describe("PaymentBreakdown", () => {
  it("shows compensation, commission with its rate, and the total payable", () => {
    const html = render({
      breakdown: {
        basis: "quote",
        currency: "NGN",
        creatorCompensation: 100000,
        commission: 10000,
        commissionRateBps: 1000,
        total: 110000,
      },
    });
    expect(html).toContain("Creator compensation");
    expect(html).toContain("₦100,000");
    expect(html).toContain("Woosh platform fee (10%)");
    expect(html).toContain("₦10,000");
    expect(html).toContain("Total payable");
    expect(html).toContain("₦110,000");
  });

  it("at 0% shows a 0% commission and a total equal to the compensation", () => {
    const html = render({
      breakdown: {
        basis: "quote",
        currency: "NGN",
        creatorCompensation: 250000,
        commission: 0,
        commissionRateBps: 0,
        total: 250000,
      },
    });
    expect(html).toContain("Woosh platform fee (0%)");
    expect(html).toContain("₦0");
    expect(html.match(/₦250,000/g)).toHaveLength(2);
  });

  it("labels an accepted hire as reserved, with an optional note", () => {
    const html = render({
      breakdown: {
        basis: "reserved",
        currency: "NGN",
        creatorCompensation: 100000,
        commission: 5000,
        commissionRateBps: 500,
        total: 105000,
      },
      note: "Reserved when accepted.",
    });
    expect(html).toContain("Reserved from wallet");
    expect(html).toContain("Reserved when accepted.");
  });
});
