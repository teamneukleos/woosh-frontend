import { ApiError } from "@/lib/nest";
import { insufficientFundsMessage } from "@/domains/payments/breakdown";

/** What a server action returns for a refusal ActionForm should show as a toast. */
export type ActionFailure = { ok: false; title?: string; message: string };

/**
 * The backend's business-rule refusals (4xx) as a result ActionForm can show. Errors thrown
 * from a server action lose their message in production (React error #441), so only
 * unexpected failures should be rethrown. Returns null for anything else.
 */
export function expectedActionFailure(
  error: unknown,
  title: string,
): ActionFailure | null {
  if (!(error instanceof ApiError) || ![400, 403, 404, 409].includes(error.status)) {
    return null;
  }
  const insufficient =
    error.code === "INSUFFICIENT_FUNDS" ||
    error.message.startsWith("Insufficient brand funds.");
  return {
    ok: false,
    title: insufficient ? "Insufficient funds" : title,
    // Backend figures only: balance, total (compensation + platform fee), fee, shortfall.
    message:
      (error.code === "INSUFFICIENT_FUNDS"
        ? insufficientFundsMessage(error.details)
        : null) ?? error.message,
  };
}
