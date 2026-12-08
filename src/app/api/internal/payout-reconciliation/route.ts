import { proxyCronJob } from "@/lib/nest-cron";

/**
 * Optional safety net for lost Paystack webhooks: settles creator withdrawals that are
 * still with Paystack. Never starts a transfer; creators start withdrawals themselves.
 */
export async function POST(request: Request) {
  return proxyCronJob(request, "/internal/payout-reconciliation");
}
