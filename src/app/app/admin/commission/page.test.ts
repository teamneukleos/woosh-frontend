import { renderToStaticMarkup } from "react-dom/server";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  isPlatformAdmin: true,
  getCommissionSetting: vi.fn(),
  getCommissionRevenue: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  }),
}));
vi.mock("@/lib/auth", () => ({
  auth: vi.fn(async () => ({ user: { id: "admin_1" } })),
}));
vi.mock("@/lib/workspace", () => ({
  getWorkspaceContext: vi.fn(async () => ({
    user: { isPlatformAdmin: mocks.isPlatformAdmin },
  })),
}));
vi.mock("@/domains/payments/commission", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getCommissionSetting: mocks.getCommissionSetting,
  getCommissionRevenue: mocks.getCommissionRevenue,
}));
vi.mock("@/app/actions", () => ({ updateCommissionRateAction: vi.fn() }));
vi.mock("@/components/ui/action-form", () => ({
  ActionForm: ({ children }: { children: unknown }) => children,
}));

import CommissionAdminPage from "./page";

const totals = {
  currency: "NGN",
  pending: 30000,
  earned: 10000,
  reversed: 40000,
  reversedAfterEarning: 20000,
  totalEarned: 30000,
  netEarned: 10000,
  counts: { pending: 1, earned: 1, reversed: 2 },
};

async function render(searchParams: Record<string, string> = {}) {
  return renderToStaticMarkup(
    (await CommissionAdminPage({
      searchParams: Promise.resolve(searchParams),
    })) as ReactElement,
  );
}

describe("admin commission page", () => {
  beforeEach(() => {
    mocks.isPlatformAdmin = true;
    mocks.getCommissionSetting.mockResolvedValue({
      ratePercent: 0,
      rateBps: 0,
      updatedAt: new Date("2026-12-01T09:30:00.000Z"),
      updatedBy: { id: "admin_1", name: "Ops Admin", email: "ops@test" },
    });
    mocks.getCommissionRevenue.mockResolvedValue({
      range: { from: null, to: null, timeZone: "Africa/Lagos" },
      totals: [totals],
      transactions: [
        {
          id: "fee_1",
          status: "SUCCEEDED",
          classification: "earned",
          amount: 10000,
          currency: "NGN",
          rateBps: 1000,
          creatorCompensation: 100000,
          chargedAt: new Date("2026-11-30T10:00:00.000Z"),
          settledAt: new Date("2026-12-01T10:00:00.000Z"),
          note: null,
          reversedAfterEarning: false,
          obligation: { id: "ob_1", status: "PAID" },
          campaign: { id: "c1", title: "Detty December" },
          brand: { id: "b1", name: "Martell" },
          creator: { displayName: "Ada" },
        },
      ],
      page: 1,
      pageSize: 25,
      total: 1,
    });
  });

  it("sends non-admins away without loading any figures", async () => {
    mocks.isPlatformAdmin = false;
    await expect(render()).rejects.toThrow("NEXT_REDIRECT /app");
    expect(mocks.getCommissionRevenue).not.toHaveBeenCalled();
  });

  it("shows the rate with attribution, the four totals and the history", async () => {
    const html = await render();
    expect(html).toContain("0%");
    expect(html).toContain("by Ops Admin");
    expect(html).toContain("Total earned");
    expect(html).toContain("₦30,000.00");
    expect(html).toContain("Pending");
    expect(html).toContain("Reversed / refunded");
    expect(html).toContain("₦40,000.00");
    expect(html).toContain("Net earned revenue");
    expect(html).toContain("₦10,000.00");
    expect(html).toContain("₦20,000.00 was refunded after being earned");
    expect(html).toContain("Martell");
    expect(html).toContain("Detty December");
    expect(html).toContain("Earned");
    expect(html).toContain("10%");
  });

  it("passes valid filters through and drops invalid ones", async () => {
    await render({ from: "2026-01-01", to: "2026-01-31", status: "REVERSED", page: "2" });
    expect(mocks.getCommissionRevenue).toHaveBeenLastCalledWith({
      from: "2026-01-01",
      to: "2026-01-31",
      status: "REVERSED",
      page: 2,
    });

    await render({ from: "2026-02-31", status: "PAID", page: "-3" });
    expect(mocks.getCommissionRevenue).toHaveBeenLastCalledWith({
      from: undefined,
      to: undefined,
      status: undefined,
      page: 1,
    });
  });

  it("ignores a reversed date range and says so", async () => {
    const html = await render({ from: "2026-02-01", to: "2026-01-01" });
    expect(mocks.getCommissionRevenue).toHaveBeenLastCalledWith(
      expect.objectContaining({ from: undefined, to: undefined }),
    );
    expect(html).toContain("the date filter was");
  });

  it("explains an empty ledger", async () => {
    mocks.getCommissionSetting.mockResolvedValue({
      ratePercent: 0,
      rateBps: 0,
      updatedAt: null,
      updatedBy: null,
    });
    mocks.getCommissionRevenue.mockResolvedValue({
      range: { from: null, to: null, timeZone: "Africa/Lagos" },
      totals: [],
      transactions: [],
      page: 1,
      pageSize: 25,
      total: 0,
    });
    const html = await render();
    expect(html).toContain("Never changed. No commission is charged.");
    expect(html).toContain("No commission transactions");
    expect(html).toContain("₦0.00");
  });
});
