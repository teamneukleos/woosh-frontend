import { cn } from "@/lib/cn";
import { formatCommissionRate } from "@/domains/payments/breakdown";

/**
 * Brand-facing explanation of Woosh's platform fee. The rate always comes from the
 * backend's configured setting; nothing is calculated here.
 */
export function platformFeeSentences(rateBps: number | null) {
  const rate = rateBps == null ? null : formatCommissionRate(rateBps);
  return [
    rate && rateBps! > 0
      ? `Woosh charges a platform fee of ${rate} on the creator compensation agreed between your brand and each creator.`
      : "Woosh charges a platform fee on the creator compensation agreed between your brand and each creator.",
    "This fee is paid by the brand in addition to the creator's compensation. Creators receive their full agreed compensation.",
    rateBps === 0
      ? "The current platform fee is 0%."
      : rate
        ? "The fee is worked out on the compensation you agree with each creator, not on your campaign budget, and is shown before you accept."
        : "The current rate and the exact fee are shown before you accept each creator.",
  ];
}

export function PlatformFeeDisclosure({
  rateBps,
  className,
}: {
  /** Basis points from the backend; null if it could not be loaded. */
  rateBps: number | null;
  className?: string;
}) {
  const [headline, ...rest] = platformFeeSentences(rateBps);
  return (
    <aside
      aria-label="Woosh platform fee"
      className={cn(
        "rounded-[var(--radius-md)] border border-[var(--woosh-blue)]/15 bg-[var(--accent-soft)] px-4 py-3 text-sm leading-6",
        className,
      )}
    >
      <p className="font-semibold text-[var(--woosh-navy)]">
        Platform fee
        {rateBps != null ? (
          <span className="ml-2 rounded-full bg-white px-2 py-0.5 text-xs font-semibold tabular-nums text-[var(--woosh-blue)]">
            {formatCommissionRate(rateBps)}
          </span>
        ) : null}
      </p>
      <p className="mt-1 text-[var(--text-secondary)]">{headline}</p>
      <p className="mt-1 text-[var(--text-secondary)]">{rest.join(" ")}</p>
    </aside>
  );
}
