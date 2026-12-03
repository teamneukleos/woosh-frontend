import { api } from "@/lib/api";

/**
 * The current Woosh platform fee rate (basis points) for brands. Brand members and admins
 * only; returns null if it cannot be loaded so pages still render (the exact fee is always
 * shown, and enforced, at accept).
 */
export async function getBrandCommissionRateBps(): Promise<number | null> {
  try {
    const policy = await api<{ commissionRateBps: number }>(
      "/briefs/commission-policy",
    );
    return typeof policy.commissionRateBps === "number"
      ? policy.commissionRateBps
      : null;
  } catch {
    return null;
  }
}
