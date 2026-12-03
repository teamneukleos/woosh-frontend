import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/ui/action-form", () => ({
  ActionForm: ({
    children,
    confirmMessage,
  }: {
    children: ReactNode;
    confirmMessage?: string;
  }) => createElement("form", { "data-confirm": confirmMessage }, children),
}));

import { WithdrawEarningForm } from "./withdraw-earning-form";

describe("WithdrawEarningForm", () => {
  it("withdraws one payment for its full amount after confirmation", () => {
    const html = renderToStaticMarkup(
      createElement(WithdrawEarningForm, {
        obligationId: "ob_1",
        amount: 40000,
        currency: "NGN",
        action: vi.fn(),
      }),
    );
    expect(html).toContain('name="obligationId" value="ob_1"');
    expect(html).toContain("Withdraw ₦40,000");
    expect(html).toContain(
      'data-confirm="Withdraw ₦40,000 to your verified bank account now?"',
    );
    expect(html).toContain("Shown as Paid once Paystack confirms.");
  });
});
