import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ api: vi.fn() }));
vi.mock("@/lib/api", () => ({ api: mocks.api }));

import { acceptApplication, acceptExpectationFromForm } from "./selection";

describe("accept with the confirmed amount", () => {
  beforeEach(() => {
    mocks.api.mockReset();
  });

  it("sends what the brand confirmed", async () => {
    await acceptApplication("app_1", "u1", {
      expectedTotal: 110000,
      expectedCommissionRateBps: 1000,
    });
    expect(mocks.api).toHaveBeenCalledWith("/applications/app_1/accept", {
      method: "POST",
      body: { expectedTotal: 110000, expectedCommissionRateBps: 1000 },
    });
  });

  it("reads the hidden fields, ignoring missing or invalid values", () => {
    const form = new FormData();
    form.set("expectedTotal", "358.33");
    form.set("expectedCommissionRateBps", "750");
    expect(acceptExpectationFromForm(form)).toEqual({
      expectedTotal: 358.33,
      expectedCommissionRateBps: 750,
    });
    const empty = new FormData();
    empty.set("expectedTotal", "abc");
    expect(acceptExpectationFromForm(empty)).toEqual({
      expectedTotal: undefined,
      expectedCommissionRateBps: undefined,
    });
  });
});
