import { ActionForm } from "@/components/ui/action-form";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/domains/payments/breakdown";

type ServerAction = Parameters<typeof ActionForm>[0]["action"];

/**
 * TEMPORARY (immediate-withdrawal testing): a creator's Withdraw button for one released
 * payment. Rendered only when the API says `canWithdraw`; the backend re-checks
 * everything. The earning is only marked paid once Paystack confirms the transfer.
 */
export function WithdrawEarningForm({
  obligationId,
  amount,
  currency,
  action,
}: {
  obligationId: string;
  amount: number;
  currency: string;
  action: ServerAction;
}) {
  const total = formatMoney(amount, currency);
  return (
    <ActionForm
      action={action}
      successTitle="Withdrawal started"
      successDescription="Your transfer is with Paystack. It shows as Paid once the bank confirms."
      confirmMessage={`Withdraw ${total} to your verified bank account now?`}
      className="flex flex-wrap items-center gap-3"
    >
      <input type="hidden" name="obligationId" value={obligationId} />
      <Button type="submit" size="sm">
        Withdraw {total}
      </Button>
      <span className="text-xs text-[var(--text-muted)]">
        Paid to you in full. Shown as Paid once Paystack confirms.
      </span>
    </ActionForm>
  );
}
