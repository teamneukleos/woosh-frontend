import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/nest";
import {
  WITHDRAWAL_UNCONFIRMED,
  withdrawalOutcomeUnknown,
  withdrawalToast,
} from "./withdrawal";

describe("withdrawalToast", () => {
  it("processing: the transfer started", () => {
    expect(withdrawalToast({ mode: "paystack", status: "processing" })).toEqual({
      ok: true,
      title: "Withdrawal started",
      message: "Your transfer is with Paystack. It shows as Paid once the bank confirms.",
    });
  });

  it("paid: says it was already paid, not that a transfer started", () => {
    const toast = withdrawalToast({ mode: "paystack", status: "paid" });
    expect(toast).toMatchObject({ ok: true, title: "Already paid" });
    expect(toast.message).not.toMatch(/started|is with Paystack/i);
  });

  it("failed: a failure toast pointing to Needs attention, never a started transfer", () => {
    const toast = withdrawalToast({ mode: "paystack", status: "failed" });
    expect(toast).toMatchObject({ ok: false, title: "Withdrawal failed" });
    expect(toast.message).toMatch(/Needs attention/);
    expect(`${toast.title} ${toast.message}`).not.toMatch(/started|is with Paystack/i);
  });

  it("an unknown status claims neither success nor failure", () => {
    expect(withdrawalToast({ mode: "paystack", status: "otp" })).toBe(
      WITHDRAWAL_UNCONFIRMED,
    );
  });
});

describe("withdrawalOutcomeUnknown", () => {
  it.each([
    ["502 from the API", new ApiError(502, "Bad gateway")],
    ["500 from the API", new ApiError(500, "Internal server error")],
    ["504 gateway timeout", new ApiError(504, "Gateway timeout")],
    ["408 request timeout", new ApiError(408, "Request timeout")],
    ["network failure", new TypeError("fetch failed")],
    ["aborted request", Object.assign(new Error("aborted"), { name: "AbortError" })],
    ["timed-out request", Object.assign(new Error("timeout"), { name: "TimeoutError" })],
  ])("%s: outcome unknown", (_label, error) => {
    expect(withdrawalOutcomeUnknown(error)).toBe(true);
  });

  it.each([
    ["400 refusal (e.g. still on hold)", new ApiError(400, "Still in the 72-hour hold")],
    ["401 signed out", new ApiError(401, "Unauthorized")],
    ["403 not your payment", new ApiError(403, "You can only withdraw your own earnings.")],
    ["409 conflict", new ApiError(409, "Changed")],
    ["a framework redirect", Object.assign(new Error("NEXT_REDIRECT"), { digest: "NEXT_REDIRECT;/login" })],
  ])("%s: not treated as unknown", (_label, error) => {
    expect(withdrawalOutcomeUnknown(error)).toBe(false);
  });

  it("the unconfirmed message never says money moved or failed", () => {
    expect(WITHDRAWAL_UNCONFIRMED.message).toBe(
      "We couldn't confirm the transfer yet. Your withdrawal is being checked. Please check your earnings shortly.",
    );
    expect(WITHDRAWAL_UNCONFIRMED.message).not.toMatch(/\b(paid|sent|failed)\b/i);
  });
});
