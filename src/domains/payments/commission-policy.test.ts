import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ api: vi.fn() }));
vi.mock("@/lib/api", () => ({ api: mocks.api }));

import { getBrandCommissionRateBps } from "./commission-policy";

describe("brand commission policy", () => {
  beforeEach(() => {
    mocks.api.mockReset();
  });

  it("reads the configured rate from the backend", async () => {
    mocks.api.mockResolvedValue({ commissionRateBps: 1500 });
    expect(await getBrandCommissionRateBps()).toBe(1500);
    expect(mocks.api).toHaveBeenCalledWith("/briefs/commission-policy");
  });

  it("returns null instead of failing the page", async () => {
    mocks.api.mockRejectedValue(new Error("403"));
    expect(await getBrandCommissionRateBps()).toBeNull();
  });
});
