import { api } from "@/lib/api";
import type { BrandPaymentBreakdown } from "./breakdown";
import { asDate } from "@/lib/nest";
import { isEarningsStage, type EarningsStage } from "./earnings";
import type { WithdrawalResponse } from "./withdrawal";

type NestObligation = {
  id: string;
  status: string;
  stage?: string;
  releaseAt?: string | Date | null;
  deliverables?: Array<{ id: string; title: string; state: string }>;
  grossAmount: number;
  /** Woosh platform fee. Brand responses only: the API never sends it to creators. */
  platformFee?: number;
  /** Brand responses only: compensation + platform fee = total reserved. */
  brandBreakdown?: BrandPaymentBreakdown;
  netAmount: number;
  currency: string;
  availableAt: string | Date | null;
  paidAt: string | Date | null;
  failureReason?: string | null;
  /** Creator responses: Withdraw (or Retry withdrawal) is allowed right now. */
  canWithdraw?: boolean;
  campaign?: { id: string; title: string; brand: { id: string; name: string } };
  creator?: { displayName: string };
  disputes?: Array<{ id: string; status: string; category: string; subject: string }>;
  transactions?: Array<{
    id: string;
    type: string;
    status: string;
    amount: number;
    currency: string;
    createdAt: string | Date;
    completedAt?: string | Date | null;
  }>;
};

function mapObligation(row: NestObligation) {
  // Unknown or missing stages fall back to "attention" so they are never counted as paid.
  const stage: EarningsStage = isEarningsStage(row.stage) ? row.stage : "attention";
  return {
    ...row,
    stage,
    deliverables: row.deliverables ?? [],
    availableAt: asDate(row.availableAt),
    paidAt: asDate(row.paidAt),
    participant: {
      campaignId: row.campaign?.id,
      campaign: row.campaign ?? { id: "", title: "", brand: { id: "", name: "" } },
      creator: row.creator ?? { displayName: "Creator" },
    },
    disputes: row.disputes ?? [],
    transactions: (row.transactions ?? []).map((entry) => ({
      ...entry,
      createdAt: asDate(entry.createdAt) ?? new Date(),
      provider: "paystack",
      providerReference: null as string | null,
    })),
  };
}

export async function listCreatorEarnings(_creatorProfileId?: string) {
  const rows = await api<NestObligation[]>("/creators/me/earnings");
  return rows.map(mapObligation);
}

export async function listBrandPayments(brandId: string) {
  const rows = await api<NestObligation[]>("/payments", { brandId });
  return rows.map(mapObligation);
}

export async function completePayoutFromWebhook(_input?: unknown) {
  /* Paystack payout completion is handled by the Nest webhook. */
}

/**
 * The creator withdraws their own earnings once the 72-hour hold is over. This is the
 * only way a payout starts. The backend re-checks ownership, the hold, disputes, the
 * payout account and reserved funds, and never sends a second transfer; Paid only after
 * Paystack confirms.
 */
export async function withdrawEarning(obligationId: string) {
  return api<WithdrawalResponse>(
    `/creators/me/earnings/${encodeURIComponent(obligationId)}/withdraw`,
    { method: "POST" },
  );
}
