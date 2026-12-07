import { ActionForm } from "@/components/ui/action-form";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/domains/payments/breakdown";

type ServerAction = Parameters<typeof ActionForm>[0]["action"];

/**
 * A creator's Withdraw (or Retry withdrawal) button for one payment whose 72-hour hold is
 * over. Rendered only when the API says `canWithdraw`; the backend re-checks everything
 * and never sends a second transfer. Paid only once Paystack confirms.
 */
export function WithdrawEarningForm({
  obligationId,
  amount,
  currency,
  action,
  retry = false,
}: {
  obligationId: string;
  amount: number;
  currency: string;
  action: ServerAction;
  /** A failed withdrawal that is safe to retry (same transfer, never a duplicate). */
  retry?: boolean;
}) {
  const total = formatMoney(amount, currency);
  return (
    <ActionForm
      action={action}
      successTitle={retry ? "Withdrawal retried" : "Withdrawal started"}
      successDescription="Your transfer is with Paystack. It shows as Paid once the bank confirms."
      confirmMessage={`${retry ? "Retry withdrawing" : "Withdraw"} ${total} to your verified bank account now?`}
    >
      <input type="hidden" name="obligationId" value={obligationId} />
      {/* ActionForm puts className on its outer wrapper, so the layout lives here. */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        <Button type="submit" className="w-full sm:w-auto">
          {retry ? "Retry withdrawal" : "Withdraw"} {total}
        </Button>
        <span className="text-xs leading-5 text-[var(--text-muted)]">
          Paid to you in full. Shown as Paid once Paystack confirms.
        </span>
      </div>
    </ActionForm>
  );
}
