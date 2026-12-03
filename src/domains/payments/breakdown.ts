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
    `plus ${formatMoney(breakdown.commission, breakdown.currency)} Woosh platform fee ` +
    `(${formatCommissionRate(breakdown.commissionRateBps)}).`
  );
}

export type InsufficientFundsDetails = {
  currency: string;
  availableBalance: number;
  creatorCompensation: number;
  platformFee: number;
  platformFeeRateBps: number;
  totalRequired: number;
  shortfall: number;
};

function isInsufficientFundsDetails(value: unknown): value is InsufficientFundsDetails {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.currency === "string" &&
    [
      "availableBalance",
      "creatorCompensation",
      "platformFee",
      "platformFeeRateBps",
      "totalRequired",
      "shortfall",
    ].every((key) => typeof record[key] === "number" && Number.isFinite(record[key]))
  );
}

/**
 * The brand-facing explanation of a refused accept, built only from the figures the
 * backend reserved against (nothing is recalculated). Null if the details are missing.
 */
export function insufficientFundsMessage(details: unknown) {
  if (!isInsufficientFundsDetails(details)) return null;
  const money = (amount: number) => formatMoney(amount, details.currency);
  return (
    `Your available balance is ${money(details.availableBalance)}, but accepting this creator requires ` +
    `${money(details.totalRequired)}, including the Woosh platform fee of ${money(details.platformFee)} ` +
    `(${formatCommissionRate(details.platformFeeRateBps)}). ` +
    `Please add ${money(details.shortfall)} to your wallet to continue.`
  );
}

/** A brand-facing quote for an application (backend: GET /briefs/:id, /briefs/applications). */
export type ApplicationQuote = BrandPaymentBreakdown & {
  /** Which amount Accept would commit: agreed offer, proposed rate or brief rate. */
  compensationBasis?: string | null;
  /** An offer is open or countered: nothing is agreed yet, so there is no final total. */
  awaitingAgreement?: boolean;
};

const BASIS_LABEL: Record<string, string> = {
  agreed_offer: "Agreed offer",
  proposed_rate: "Creator's proposed rate",
  brief_rate: "Brief rate",
};

export function compensationBasisLabel(basis: string | null | undefined) {
  return basis ? (BASIS_LABEL[basis] ?? null) : null;
}
