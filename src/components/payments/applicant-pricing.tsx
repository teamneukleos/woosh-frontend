import Link from "next/link";
import { PaymentBreakdown } from "@/components/payments/payment-breakdown";
import {
  compensationBasisLabel,
  formatCommissionRate,
  formatMoney,
  type ApplicationQuote,
  type BrandPaymentBreakdown,
} from "@/domains/payments/breakdown";

/**
 * What hiring this applicant costs the brand, from backend figures only.
 * - Accepted: what was reserved.
 * - Decidable with a known compensation: compensation + platform fee = total payable.
 * - An open or countered offer: nothing is agreed, so no total is shown, only the policy.
 */
export function ApplicantPricing({
  payment,
  walletBalance,
  className,
}: {
  payment: ApplicationQuote | BrandPaymentBreakdown;
  /** Brand wallet balance, to warn before accepting; null when unknown. */
  walletBalance?: number | null;
  className?: string;
}) {
  const quote = payment as ApplicationQuote;
  if (payment.basis === "quote" && quote.awaitingAgreement) {
    return (
      <div
        className={`rounded-[var(--radius-md)] border border-[var(--woosh-border)] bg-[var(--surface-sunken)] px-3.5 py-3 text-sm leading-6 text-[var(--text-secondary)] ${className ?? ""}`}
      >
        <p>
          Latest offer{" "}
          <span className="font-semibold text-[var(--woosh-navy)]">
            {formatMoney(payment.creatorCompensation, payment.currency)}
          </span>{" "}
          is not agreed yet.
        </p>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Woosh&apos;s platform fee (
          {formatCommissionRate(payment.commissionRateBps)} today) is added on
          top of the compensation you agree. You see the exact total before you
          accept.
        </p>
      </div>
    );
  }
  const basis = compensationBasisLabel(quote.compensationBasis);
  const short =
    payment.basis === "quote" &&
    walletBalance != null &&
    walletBalance < payment.total;
  return (
    <PaymentBreakdown
      className={className}
      breakdown={payment}
      note={
        payment.basis === "reserved" ? (
          "Reserved from the brand wallet when this creator was accepted."
        ) : short ? (
          <>
            {basis ? `${basis}. ` : ""}The wallet holds{" "}
            {formatMoney(walletBalance!, payment.currency)}.{" "}
            <Link
              href="/app/payments"
              className="font-semibold text-[var(--woosh-blue)]"
            >
              Top up
            </Link>{" "}
            before accepting.
          </>
        ) : (
          `${basis ? `${basis}. ` : ""}Reserved from the brand wallet when you accept.`
        )
      }
    />
  );
}
