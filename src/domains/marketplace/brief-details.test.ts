import { describe, expect, it } from "vitest";
import {
  briefDeliverables,
  channelLabel,
  formatBriefPay,
  termRecord,
} from "./brief-details";

describe("formatBriefPay", () => {
  it("shows a fixed amount", () => {
    expect(
      formatBriefPay({ rateMode: "FIXED_NON_NEGOTIABLE", rateAmount: 150000, currency: "NGN" }),
    ).toBe("150,000 NGN");
  });

  it("shows a negotiable range", () => {
    expect(
      formatBriefPay({
        rateMode: "RANGE_NEGOTIABLE",
        rateAmount: null,
        rateMin: 100000,
        rateMax: 180000,
        currency: "NGN",
      }),
    ).toBe("100,000–180,000 NGN");
  });

  it("handles one-sided and missing amounts", () => {
    expect(
      formatBriefPay({ rateMode: "RANGE_NEGOTIABLE", rateMin: 5000, currency: "NGN" }),
    ).toBe("From 5,000 NGN");
    expect(formatBriefPay({ rateMode: "CREATOR_BUNDLE", currency: "NGN" })).toBeNull();
  });
});

describe("briefDeliverables", () => {
  it("reads the composer's shape and the richer backend shape", () => {
    expect(
      briefDeliverables([
        { title: "Feed post", channel: "INSTAGRAM" },
        {
          title: "Reel",
          channel: "TIKTOK",
          dueAt: "2026-12-20T00:00:00.000Z",
          requirements: { length: "30s", tags: ["@brand", "#ad"] },
        },
      ]),
    ).toEqual([
      { title: "Feed post", channel: "INSTAGRAM", dueAt: null, requirements: null },
      {
        title: "Reel",
        channel: "TIKTOK",
        dueAt: new Date("2026-12-20T00:00:00.000Z"),
        requirements: "30s, @brand, #ad",
      },
    ]);
  });

  it("skips malformed entries and non-array values", () => {
    expect(briefDeliverables(null)).toEqual([]);
    expect(briefDeliverables({ title: "x" })).toEqual([]);
    expect(
      briefDeliverables([null, "text", { channel: "INSTAGRAM" }, { title: "Ok", dueAt: "nope" }]),
    ).toEqual([{ title: "Ok", channel: null, dueAt: null, requirements: null }]);
  });
});

describe("termRecord", () => {
  it("drops empty values and returns null when nothing is left", () => {
    expect(termRecord({ usage: "30 days", extra: "" })).toEqual({ usage: "30 days" });
    expect(termRecord({ usage: null })).toBeNull();
    expect(termRecord(null)).toBeNull();
    expect(termRecord(["a"])).toBeNull();
  });
});

describe("channelLabel", () => {
  it("labels known and unknown channels", () => {
    expect(channelLabel("TIKTOK")).toBe("TikTok");
    expect(channelLabel("X_TWITTER")).toBe("X twitter");
  });
});
