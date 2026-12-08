import { cn } from "@/lib/cn";
import {
  formatCommissionRate,
  formatMoney,
  type BrandPaymentBreakdown,
} from "@/domains/payments/breakdown";

/**
 * Brand-facing cost of one creator hire: compensation + Woosh platform fee = total.
 * Renders backend-calculated figures only. Never render this for creators.
 */
export function PaymentBreakdown({
  breakdown,
  totalLabel,
  note,
  tone = "default",
  className,
}: {
  breakdown: BrandPaymentBreakdown;
  /** Defaults to "Total payable" for a quote and "Reserved from wallet" once accepted. */
  totalLabel?: string;
  note?: React.ReactNode;
  tone?: "default" | "onDark";
  className?: string;
}) {
  const dark = tone === "onDark";
  const rows = [
    { label: "Creator compensation", value: breakdown.creatorCompensation },
    {
      label: `Woosh platform fee (${formatCommissionRate(breakdown.commissionRateBps)})`,
      value: breakdown.commission,
    },
  ];
  return (
    <div
      className={cn(
        "rounded-[var(--radius-md)] border px-3.5 py-3 text-sm",
        dark
          ? "border-white/15 bg-white/5"
          : "border-[var(--woosh-border)] bg-[var(--surface-sunken)]",
        className,
      )}
    >
      <dl className="grid gap-1.5">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-4">
            <dt className={dark ? "text-white/60" : "text-[var(--text-secondary)]"}>
              {row.label}
            </dt>
            <dd
              className={cn(
                "tabular-nums",
                dark ? "text-white" : "text-[var(--text-strong)]",
              )}
            >
              {formatMoney(row.value, breakdown.currency)}
            </dd>
          </div>
        ))}
        <div
          className={cn(
            "mt-1 flex items-baseline justify-between gap-4 border-t pt-2 font-semibold",
            dark ? "border-white/15" : "border-[var(--woosh-border)]",
          )}
        >
          <dt className={dark ? "text-white" : "text-[var(--woosh-navy)]"}>
            {totalLabel ??
              (breakdown.basis === "reserved"
                ? "Reserved from wallet"
                : "Total payable")}
          </dt>
          <dd
            className={cn(
              "tabular-nums",
              dark ? "text-white" : "text-[var(--woosh-navy)]",
            )}
          >
            {formatMoney(breakdown.total, breakdown.currency)}
          </dd>
        </div>
      </dl>
      {note ? (
        <p
          className={cn(
            "mt-2 text-xs leading-5",
            dark ? "text-white/60" : "text-[var(--text-muted)]",
          )}
        >
          {note}
        </p>
      ) : null}
    </div>
  );
}
