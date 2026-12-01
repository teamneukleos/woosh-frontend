/**
 * What a brand pays for one creator hire. Always calculated by the backend (Woosh never
 * prices commission in the frontend); these helpers only format it.
 *
 *   reserved  from the payment obligation created at accept: what the wallet was debited.
 *   quote     what accepting now would reserve, at the commission rate in force now.
 */
export type BrandPaymentBreakdown = {
  basis: "reserved" | "quote";
  currency: string;
  creatorCompensation: number;
  commission: number;
  /** Basis points: 100 = 1%. */
  commissionRateBps: number;
  total: number;
};

export function formatMoney(amount: number, currency: string) {
  const value = amount.toLocaleString("en-NG", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return currency === "NGN" ? `₦${value}` : `${currency} ${value}`;
}

export function formatCommissionRate(rateBps: number) {
  return `${(rateBps / 100).toLocaleString("en-NG", { maximumFractionDigits: 2 })}%`;
}

/** The confirmation shown before a brand commits funds by accepting a creator. */
export function acceptConfirmMessage(breakdown: BrandPaymentBreakdown) {
  const total = formatMoney(breakdown.total, breakdown.currency);
  return (
    `Accept this creator and reserve ${total} from the brand wallet? ` +
    `That is ${formatMoney(breakdown.creatorCompensation, breakdown.currency)} creator compensation ` +
    `plus ${formatMoney(breakdown.commission, breakdown.currency)} Woosh commission ` +
    `(${formatCommissionRate(breakdown.commissionRateBps)}).`
  );
}
