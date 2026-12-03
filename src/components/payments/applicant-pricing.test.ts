import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ApplicantPricing } from "./applicant-pricing";

const quote = {
  basis: "quote" as const,
  currency: "NGN",
  creatorCompensation: 300000,
  commission: 45000,
  commissionRateBps: 1500,
  total: 345000,
  compensationBasis: "agreed_offer",
  awaitingAgreement: false,
};

const render = (props: Parameters<typeof ApplicantPricing>[0]) =>
  renderToStaticMarkup(createElement(ApplicantPricing, props));

describe("ApplicantPricing", () => {
  it("shows the backend breakdown for an agreed compensation", () => {
    const html = render({ payment: quote });
    expect(html).toContain("₦300,000");
    expect(html).toContain("Woosh platform fee (15%)");
    expect(html).toContain("₦345,000");
    expect(html).toContain("Agreed offer. Reserved from the brand wallet when you accept.");
  });

  it("never presents a total for an offer that is not agreed", () => {
    const html = render({
      payment: { ...quote, compensationBasis: "pending_offer", awaitingAgreement: true },
    });
    expect(html).toContain("is not agreed yet");
    expect(html).toContain("(15% today)");
    expect(html).not.toContain("₦345,000");
    expect(html).not.toContain("Total payable");
  });

  it("warns when the wallet cannot cover the total", () => {
    const html = render({ payment: quote, walletBalance: 200000 });
    expect(html).toContain("The wallet holds");
    expect(html).toContain("₦200,000");
  });

  it("labels what an accepted hire reserved", () => {
    const html = render({
      payment: {
        basis: "reserved",
        currency: "NGN",
        creatorCompensation: 300000,
        commission: 0,
        commissionRateBps: 0,
        total: 300000,
      },
      walletBalance: 0,
    });
    expect(html).toContain("Reserved from wallet");
    expect(html).not.toContain("The wallet holds");
  });
});
