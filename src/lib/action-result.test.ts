import { describe, expect, it } from "vitest";
import { expectedActionFailure } from "./action-result";
import { ApiError } from "./nest";

describe("expectedActionFailure", () => {
  it("returns the backend's reason when accept is refused before the creator agrees", () => {
    const message = "The creator must agree to the active offer first.";
    expect(
      expectedActionFailure(new ApiError(400, message), "Couldn't accept application"),
    ).toEqual({ ok: false, title: "Couldn't accept application", message });
  });

  it("keeps the insufficient-funds title and message", () => {
    const message =
      "Insufficient brand funds. Need ₦30,000 (creator rate); wallet has ₦20,000. Top up the wallet first.";
    expect(
      expectedActionFailure(new ApiError(400, message), "Couldn't accept application"),
    ).toEqual({ ok: false, title: "Insufficient funds", message });
  });

  it("covers permission and conflict refusals (e.g. rate threshold, already accepted)", () => {
    expect(expectedActionFailure(new ApiError(403, "Rate exceeds manager threshold"), "t"))
      .toMatchObject({ ok: false, message: "Rate exceeds manager threshold" });
    expect(expectedActionFailure(new ApiError(409, "Already accepted"), "t"))
      .toMatchObject({ ok: false, message: "Already accepted" });
  });

  it("leaves server errors, auth errors and non-API errors to be thrown", () => {
    expect(expectedActionFailure(new ApiError(500, "Internal server error"), "t")).toBeNull();
    expect(expectedActionFailure(new ApiError(401, "Unauthorized"), "t")).toBeNull();
    expect(expectedActionFailure(new Error("network down"), "t")).toBeNull();
  });

  describe("insufficient funds on accept", () => {
    const details = (over: Record<string, unknown> = {}) => ({
      currency: "NGN",
      availableBalance: 100000,
      creatorCompensation: 100000,
      platformFee: 12000,
      platformFeeRateBps: 1200,
      totalRequired: 112000,
      shortfall: 12000,
      ...over,
    });
    const refuse = (body: unknown, message = "backend message") =>
      expectedActionFailure(
        new ApiError(400, message, "INSUFFICIENT_FUNDS", body),
        "Couldn't accept application",
      );

    it("explains balance, total with platform fee, and the exact top-up", () => {
      expect(refuse(details())).toEqual({
        ok: false,
        title: "Insufficient funds",
        message:
          "Your available balance is ₦100,000, but accepting this creator requires ₦112,000, including the Woosh platform fee of ₦12,000 (12%). Please add ₦12,000 to your wallet to continue.",
      });
    });

    it("reflects whatever rate and amounts the backend priced", () => {
      expect(
        refuse(details({ platformFee: 20000, platformFeeRateBps: 2000, totalRequired: 120000, shortfall: 20000 }))?.message,
      ).toBe(
        "Your available balance is ₦100,000, but accepting this creator requires ₦120,000, including the Woosh platform fee of ₦20,000 (20%). Please add ₦20,000 to your wallet to continue.",
      );
      expect(
        refuse(details({ availableBalance: 90000, platformFee: 0, platformFeeRateBps: 0, totalRequired: 100000, shortfall: 10000 }))?.message,
      ).toContain("including the Woosh platform fee of ₦0 (0%). Please add ₦10,000");
      expect(
        refuse(details({ availableBalance: 300, creatorCompensation: 333.33, platformFee: 25, platformFeeRateBps: 750, totalRequired: 358.33, shortfall: 58.33 }))?.message,
      ).toBe(
        "Your available balance is ₦300, but accepting this creator requires ₦358.33, including the Woosh platform fee of ₦25 (7.5%). Please add ₦58.33 to your wallet to continue.",
      );
    });

    it("falls back to the backend's own message if the figures are missing", () => {
      expect(refuse(undefined, "Your available balance is ₦1 ...")).toEqual({
        ok: false,
        title: "Insufficient funds",
        message: "Your available balance is ₦1 ...",
      });
      expect(refuse({ currency: "NGN" })?.message).toBe("backend message");
    });
  });
});
