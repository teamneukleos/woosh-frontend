import { ApiError } from "@/lib/nest";

/** What POST /creators/me/earnings/:id/withdraw returns (backend PayoutOutcome). */
export type WithdrawalResponse = {
  mode: string;
  status: "processing" | "paid" | "failed" | string;
  reference?: string;
};

export type WithdrawalToast =
  | { ok: true; title: string; message: string }
  | { ok: false; title: string; message: string };

export const WITHDRAWAL_UNCONFIRMED: WithdrawalToast = {
  ok: false,
  title: "Withdrawal not confirmed yet",
  message:
    "We couldn't confirm the transfer yet. Your withdrawal is being checked. Please check your earnings shortly.",
};

/**
 * The toast for what the backend actually did. Never says a transfer started unless the
 * backend reported it as processing.
 */
export function withdrawalToast(response: WithdrawalResponse): WithdrawalToast {
  switch (response.status) {
    case "processing":
      return {
        ok: true,
        title: "Withdrawal started",
        message: "Your transfer is with Paystack. It shows as Paid once the bank confirms.",
      };
    case "paid":
      return {
        ok: true,
        title: "Already paid",
        message:
          "Paystack confirmed this payment was already sent to your verified bank account.",
      };
    case "failed":
      return {
        ok: false,
        title: "Withdrawal failed",
        message:
          "Paystack reported that this transfer failed, so nothing was paid. The payment is now under Needs attention on your Earnings page.",
      };
    default:
      // Unknown answer: do not claim success or failure.
      return WITHDRAWAL_UNCONFIRMED;
  }
}

/**
 * Errors where the withdrawal may or may not have reached Paystack: the backend was
 * unreachable, timed out or failed (5xx). The backend keeps any started transfer under its
 * reference and settles it, so the creator is told to check back, not that it failed.
 * Business refusals (4xx) and auth/redirects are not included.
 */
export function withdrawalOutcomeUnknown(error: unknown) {
  if (error instanceof ApiError) {
    return error.status >= 500 || error.status === 408;
  }
  if (error instanceof TypeError) return true; // fetch: network failure
  return (
    error instanceof Error &&
    (error.name === "AbortError" || error.name === "TimeoutError")
  );
}
