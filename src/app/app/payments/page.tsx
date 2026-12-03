import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getWorkspaceContext } from "@/lib/workspace";
import { getWalletBalance } from "@/domains/payments/wallet";
import { listBrandPayments } from "@/domains/payments/ledger";
import { listBrandDocuments } from "@/domains/payments/documents";
import { markPaidAction } from "@/app/actions";
import { WalletFundPanel } from "@/components/payments/wallet-fund";
import { Panel, EmptyState } from "@/components/ui/panel";
import { AppPage } from "@/components/ui/app-page";
import { StatusBadge } from "@/components/ui/status-badge";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Stat } from "@/components/ui/stat";
import { Button } from "@/components/ui/button";
import { ActionForm } from "@/components/ui/action-form";
import { Input } from "@/components/ui/field";
import { Select, TextArea } from "@/components/ui/field";
import { hasPermission } from "@/lib/permissions";
import Link from "next/link";
import { createPaymentDisputeAction } from "@/app/actions";
import {
  formatCommissionRate,
  formatMoney,
} from "@/domains/payments/breakdown";

/** Plain-language names for the brand's ledger rows. */
const LEDGER_LABEL: Record<string, string> = {
  COLLECTION: "Wallet top-up",
  ADJUSTMENT: "Reserved on accept (compensation + platform fee)",
  PAYOUT: "Creator payout",
  REFUND: "Refund to wallet",
};

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ funded?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const ctx = await getWorkspaceContext(session.user.id);
  if (!ctx || ctx.kind === "creator") redirect("/app");

  const [params] = await Promise.all([searchParams]);
  const brandId = ctx.activeBrandId;
  const wallet = brandId ? await getWalletBalance(brandId) : null;

  const obligations = brandId ? await listBrandPayments(brandId) : [];
  const documents = brandId ? await listBrandDocuments(brandId) : [];
  const ledger = obligations.flatMap((item) =>
    item.transactions.map((entry) => ({
      id: entry.id,
      type: entry.type,
      provider: entry.provider,
      amount: entry.amount,
      currency: entry.currency,
      status: entry.status,
    })),
  );
  const committed = obligations
    .filter((o) =>
      ["COMMITTED", "APPROVED", "PROCESSING", "PAID"].includes(o.status),
    )
    // The backend's reserved total per hire: compensation + platform fee.
    .reduce(
      (sum, o) => sum + (o.brandBreakdown?.total ?? Number(o.grossAmount)),
      0,
    );
  const paid = obligations
    .filter((o) => o.status === "PAID")
    .reduce((sum, o) => sum + Number(o.netAmount), 0);

  const canPay =
    ctx.user.isPlatformAdmin ||
    (ctx.membership &&
      hasPermission(ctx.membership.role, "payments.approve", {
        canApprovePayments: ctx.membership.canApprovePayments,
      }));

  return (
    <AppPage
        eyebrow={ctx.kind === "agency" ? "Finance" : "Payments"}
        title={ctx.kind === "agency" ? "Finance" : "Payments"}
        description="Put money on the wallet before you pick anyone. Accepting a creator reserves their compensation plus Woosh's platform fee. Paystack processing is separate."
    >
      {params.funded === "1" ? (
        <Panel className="border-[var(--woosh-teal)]/40 bg-[var(--woosh-teal)]/10">
          Wallet funding was verified successfully.
        </Panel>
      ) : params.funded === "error" ? (
        <Panel className="border-[var(--danger)]/15 bg-[var(--danger-soft)] text-[var(--danger)]">
          Woosh could not verify that wallet payment. No balance was credited.
        </Panel>
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat
          label="Wallet"
          value={`₦${(wallet?.balance ?? 0).toLocaleString()}`}
          hint="NGN wallet"
        />
        <Stat
          label="Committed"
          value={`₦${committed.toLocaleString()}`}
          hint="Compensation + platform fee"
        />
        <Stat
          label="Paid out"
          value={`₦${paid.toLocaleString()}`}
          hint="Paid to creators"
        />
        <Stat
          label="Open items"
          value={String(obligations.filter((o) => o.status !== "PAID").length)}
          hint="Across release and payout"
        />
      </div>

      <Panel title="Top up wallet">
        {canPay ? (
          <WalletFundPanel
            canPay={canPay}
            brandName={ctx.activeBrand?.name ?? "this brand"}
            initialDva={wallet?.dva ?? null}
            defaultName={ctx.user.name}
            defaultPhone={ctx.user.phone ?? null}
          />
        ) : (
          <p className="text-sm text-[var(--woosh-dull)]/70">
            You can view this wallet. A teammate with payment permission can add
            funds.
          </p>
        )}
        <p className="mt-3 text-xs text-[var(--woosh-dull)]/65">
          Card uses Paystack Checkout. Bank transfer uses a dedicated NUBAN for
          this brand only. Accepting a creator reserves their compensation
          plus Woosh&apos;s platform fee from this wallet; you see the full amount
          before you accept.
        </p>
      </Panel>

      {obligations.length ? (
        <Table>
          <THead>
            <TR>
              <TH>Campaign</TH>
              <TH>Creator</TH>
              <TH>Creator compensation</TH>
              <TH>Platform fee</TH>
              <TH>Total reserved</TH>
              <TH>Release</TH>
              <TH>Status</TH>
              <TH />
            </TR>
          </THead>
          <TBody>
            {obligations.map((o) => (
              <TR key={o.id}>
                <TD>{o.participant.campaign.title}</TD>
                <TD>{o.participant.creator.displayName}</TD>
                <TD className="tabular-nums">
                  {formatMoney(
                    o.brandBreakdown?.creatorCompensation ?? Number(o.grossAmount),
                    o.currency,
                  )}
                </TD>
                <TD className="tabular-nums">
                  {o.brandBreakdown
                    ? `${formatMoney(o.brandBreakdown.commission, o.currency)} (${formatCommissionRate(o.brandBreakdown.commissionRateBps)})`
                    : "—"}
                </TD>
                <TD className="font-semibold tabular-nums">
                  {o.brandBreakdown
                    ? formatMoney(o.brandBreakdown.total, o.currency)
                    : "—"}
                </TD>
                <TD>{o.availableAt ? o.availableAt.toLocaleString("en-NG") : "After completion"}</TD>
                <TD>
                  <StatusBadge status={o.status} />
                </TD>
                <TD>
                  {canPay && o.status === "FAILED" ? (
                    <ActionForm
                      action={markPaidAction}
                      successTitle="Payout initiated"
                    >
                      <input type="hidden" name="obligationId" value={o.id} />
                      <Button type="submit" size="sm" variant="secondary">
                        Retry payout
                      </Button>
                    </ActionForm>
                  ) : (
                    <Link href={`/app/disputes`} className="text-sm font-semibold text-[var(--woosh-blue)]">
                      {o.disputes.some((d) => ["OPEN", "UNDER_REVIEW"].includes(d.status)) ? "View dispute" : "Support"}
                    </Link>
                  )}
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      ) : (
        <EmptyState
          title="No payment obligations yet"
          description="Accept creators (with funded wallet) and approve deliverables to create ledger entries."
        />
      )}

      {obligations.some((item) => ["APPROVED", "FAILED"].includes(item.status)) ? (
        <Panel title="Payment support" description="Opening a dispute freezes automatic payout while Woosh reviews the issue.">
          <ActionForm action={createPaymentDisputeAction} successTitle="Dispute opened" className="grid max-w-2xl gap-3">
            <Select name="obligationId" required>
              <option value="">Select campaign payment</option>
              {obligations.filter((item) => ["APPROVED", "FAILED"].includes(item.status)).map((item) => (
                <option key={item.id} value={item.id}>{item.participant.campaign.title} · {item.participant.creator.displayName}</option>
              ))}
            </Select>
            <Select name="category" required>
              <option value="CONTENT_APPROVAL">Content approval</option>
              <option value="PAYMENT_AMOUNT">Payment amount</option>
              <option value="PAYOUT_DELAY">Payout delay</option>
              <option value="CANCELLATION">Cancellation</option>
              <option value="OTHER">Other</option>
            </Select>
            <Input name="subject" required minLength={3} placeholder="Issue summary" />
            <TextArea name="description" required minLength={20} rows={3} placeholder="Explain the issue and include relevant campaign details" />
            <Button type="submit" variant="secondary" className="w-fit">Open dispute</Button>
          </ActionForm>
        </Panel>
      ) : null}

      <Panel title="Wallet and payment ledger" description="Immutable funding, commitment, payout and refund entries.">
        {ledger.length ? (
          <ul className="grid gap-2 text-sm">
            {ledger.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--woosh-border)] py-2 last:border-0">
                <span>{LEDGER_LABEL[entry.type] ?? entry.type.replaceAll("_", " ")} · {entry.provider}</span>
                <span className="font-semibold">{Number(entry.amount).toLocaleString()} {entry.currency} · {entry.status}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-[var(--woosh-dull)]/70">No ledger activity yet.</p>}
      </Panel>

      <Panel
        title="Receipts"
        description="Each receipt itemises the creator's compensation, Woosh's platform fee at the rate agreed when you accepted, and the total you paid."
      >
        {documents.length ? (
          <ul className="grid gap-2">
            {documents.map((document) => (
              <li key={document.id} className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--woosh-border)] px-4 py-3">
                <span className="font-semibold">{document.documentNumber}</span>
                <a href={`/api/financial-documents/${document.id}`} className="font-semibold text-[var(--woosh-blue)]">Download PDF</a>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-[var(--woosh-dull)]/70">Receipts are generated after successful creator payouts.</p>}
      </Panel>
    </AppPage>
  );
}
