import { api } from "@/lib/api";
import { asDate } from "@/lib/nest";

/** Platform-admin only. The backend enforces this; these helpers never decide access. */

export type CommissionSetting = {
  ratePercent: number;
  rateBps: number;
  updatedAt: Date | null;
  updatedBy: { id: string; name: string | null; email: string } | null;
};

export async function getCommissionSetting(): Promise<CommissionSetting> {
  const row = await api<
    Omit<CommissionSetting, "updatedAt"> & { updatedAt: string | null }
  >("/admin/commission");
  return { ...row, updatedAt: asDate(row.updatedAt) ?? null };
}

export async function updateCommissionRate(ratePercent: number) {
  return api("/admin/commission", {
    method: "PUT",
    body: { ratePercent },
  });
}

export const COMMISSION_STATUSES = ["PENDING", "SUCCEEDED", "REVERSED"] as const;
export type CommissionStatus = (typeof COMMISSION_STATUSES)[number];

export function isCommissionStatus(value: unknown): value is CommissionStatus {
  return COMMISSION_STATUSES.includes(value as CommissionStatus);
}

export type CommissionTotals = {
  currency: string;
  pending: number;
  earned: number;
  reversed: number;
  reversedAfterEarning: number;
  totalEarned: number;
  netEarned: number;
  counts: { pending: number; earned: number; reversed: number };
};

export type CommissionTransaction = {
  id: string;
  status: CommissionStatus;
  classification: "pending" | "earned" | "reversed";
  amount: number;
  currency: string;
  rateBps: number | null;
  creatorCompensation: number | null;
  chargedAt: Date;
  settledAt: Date | null;
  note: string | null;
  reversedAfterEarning: boolean;
  obligation: { id: string; status: string } | null;
  campaign: { id: string; title: string } | null;
  brand: { id: string; name: string } | null;
  creator: { displayName: string } | null;
};

export type CommissionRevenueQuery = {
  from?: string;
  to?: string;
  status?: CommissionStatus;
  page?: number;
};

export async function getCommissionRevenue(query: CommissionRevenueQuery) {
  const params = new URLSearchParams();
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  if (query.status) params.set("status", query.status);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  const search = params.size ? `?${params.toString()}` : "";
  const result = await api<{
    range: { from: string | null; to: string | null; timeZone: string };
    totals: CommissionTotals[];
    transactions: Array<
      Omit<CommissionTransaction, "chargedAt" | "settledAt"> & {
        chargedAt: string;
        settledAt: string | null;
      }
    >;
    page: number;
    pageSize: number;
    total: number;
  }>(`/admin/commission/revenue${search}`);
  return {
    ...result,
    transactions: result.transactions.map((row) => ({
      ...row,
      chargedAt: asDate(row.chargedAt) ?? new Date(),
      settledAt: asDate(row.settledAt) ?? null,
    })),
  };
}

/** Same rule as the backend: a percentage from 0 to 100 with at most two decimals. */
export function parseCommissionPercent(raw: unknown): number | null {
  if (typeof raw !== "string") return null;
  const text = raw.trim();
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(text)) return null;
  const value = Number(text);
  return value >= 0 && value <= 100 ? value : null;
}

/** "YYYY-MM-DD" only, and a real calendar day. */
export function parseDayParam(raw: unknown): string | undefined {
  if (typeof raw !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return undefined;
  const date = new Date(`${raw}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === raw
    ? raw
    : undefined;
}
