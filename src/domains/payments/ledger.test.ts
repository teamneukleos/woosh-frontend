import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ api: vi.fn() }));
vi.mock("@/lib/api", () => ({ api: mocks.api }));

import { listCreatorEarnings, withdrawEarning } from "./ledger";

describe("creator earnings API", () => {
  beforeEach(() => {
    mocks.api.mockReset();
  });

  it("posts a withdrawal for the creator's own payment", async () => {
    mocks.api.mockResolvedValue({ mode: "paystack", status: "processing" });
    await withdrawEarning("ob_1");
    expect(mocks.api).toHaveBeenCalledWith("/creators/me/earnings/ob_1/withdraw", {
      method: "POST",
    });
  });

  it("keeps the ready stage and the backend's canWithdraw flag", async () => {
    mocks.api.mockResolvedValue([
      {
        id: "ob_1",
        status: "APPROVED",
        stage: "ready",
        canWithdraw: true,
        grossAmount: 40000,
        netAmount: 40000,
        currency: "NGN",
        availableAt: "2026-12-03T10:00:00.000Z",
        paidAt: null,
      },
    ]);
    const [row] = await listCreatorEarnings();
    expect(row.stage).toBe("ready");
    expect(row.canWithdraw).toBe(true);
  });
});
