import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ api: vi.fn() }));
vi.mock("@/lib/api", () => ({ api: mocks.api }));

import {
  getCommissionRevenue,
  getCommissionSetting,
  isCommissionStatus,
  parseCommissionPercent,
  parseDayParam,
  updateCommissionRate,
} from "./commission";

describe("commission domain", () => {
  beforeEach(() => {
    mocks.api.mockReset();
  });

  it("reads the admin setting and parses its timestamp", async () => {
    mocks.api.mockResolvedValue({
      ratePercent: 12.5,
      rateBps: 1250,
      updatedAt: "2026-12-01T10:00:00.000Z",
      updatedBy: { id: "u1", name: "Ops", email: "ops@test" },
    });
    const setting = await getCommissionSetting();
    expect(mocks.api).toHaveBeenCalledWith("/admin/commission");
    expect(setting.updatedAt).toEqual(new Date("2026-12-01T10:00:00.000Z"));
  });

  it("keeps a never-saved setting's timestamp null", async () => {
    mocks.api.mockResolvedValue({ ratePercent: 0, rateBps: 0, updatedAt: null, updatedBy: null });
    expect((await getCommissionSetting()).updatedAt).toBeNull();
  });

  it("saves the rate with PUT", async () => {
    mocks.api.mockResolvedValue({});
    await updateCommissionRate(7.5);
    expect(mocks.api).toHaveBeenCalledWith("/admin/commission", {
      method: "PUT",
      body: { ratePercent: 7.5 },
    });
  });

  it("passes only the filters that are set and parses dates", async () => {
    mocks.api.mockResolvedValue({
      range: { from: null, to: null, timeZone: "Africa/Lagos" },
      totals: [],
      transactions: [
        { id: "t1", chargedAt: "2026-01-15T09:00:00.000Z", settledAt: null },
      ],
      page: 2,
      pageSize: 25,
      total: 26,
    });
    const result = await getCommissionRevenue({
      from: "2026-01-01",
      status: "SUCCEEDED",
      page: 2,
    });
    expect(mocks.api).toHaveBeenCalledWith(
      "/admin/commission/revenue?from=2026-01-01&status=SUCCEEDED&page=2",
    );
    expect(result.transactions[0].chargedAt).toEqual(
      new Date("2026-01-15T09:00:00.000Z"),
    );
    expect(result.transactions[0].settledAt).toBeNull();

    await getCommissionRevenue({ page: 1 });
    expect(mocks.api).toHaveBeenLastCalledWith("/admin/commission/revenue");
  });
});

describe("parseCommissionPercent", () => {
  it.each([
    ["0", 0],
    ["15", 15],
    ["12.5", 12.5],
    ["0.01", 0.01],
    ["100", 100],
    [" 7 ", 7],
  ])("accepts %j", (raw, expected) => {
    expect(parseCommissionPercent(raw)).toBe(expected);
  });

  it.each(["", "-1", "100.01", "101", "12.345", "abc", "1e2", "15%"])(
    "rejects %j",
    (raw) => {
      expect(parseCommissionPercent(raw)).toBeNull();
    },
  );

  it("rejects non-strings", () => {
    expect(parseCommissionPercent(null)).toBeNull();
    expect(parseCommissionPercent(15)).toBeNull();
  });
});

describe("filter params", () => {
  it("accepts real calendar days only", () => {
    expect(parseDayParam("2026-01-31")).toBe("2026-01-31");
    expect(parseDayParam("2026-02-31")).toBeUndefined();
    expect(parseDayParam("31/01/2026")).toBeUndefined();
    expect(parseDayParam(undefined)).toBeUndefined();
  });

  it("recognises commission statuses", () => {
    expect(isCommissionStatus("SUCCEEDED")).toBe(true);
    expect(isCommissionStatus("PAID")).toBe(false);
  });
});
