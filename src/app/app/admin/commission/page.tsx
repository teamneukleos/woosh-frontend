import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getWorkspaceContext } from "@/lib/workspace";
import {
  getCommissionRevenue,
  getCommissionSetting,
  isCommissionStatus,
  parseDayParam,
  type CommissionStatus,
  type CommissionTotals,
} from "@/domains/payments/commission";
import { updateCommissionRateAction } from "@/app/actions";
import { AppPage, DataToolbar } from "@/components/ui/app-page";
import { Panel, EmptyState } from "@/components/ui/panel";
import { Stat } from "@/components/ui/stat";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { ActionForm } from "@/components/ui/action-form";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Input, Label, Select } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { Pagination } from "@/components/ui/pagination";

const STATUS_DISPLAY: Record<
  CommissionStatus,
  { label: string; tone: "warn" | "teal" | "muted" }
> = {
  PENDING: { label: "Pending", tone: "warn" },
  SUCCEEDED: { label: "Earned", tone: "teal" },
  REVERSED: { label: "Refunded", tone: "muted" },
};

function money(currency: string, amount: number) {
  const value = amount.toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return currency === "NGN" ? `₦${value}` : `${currency} ${value}`;
}

function lagosDateTime(date: Date) {
  return date.toLocaleString("en-NG", {
    timeZone: "Africa/Lagos",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function percent(rateBps: number | null) {
  return rateBps == null ? "—" : `${(rateBps / 100).toLocaleString("en-NG")}%`;
}

const EMPTY_TOTALS: CommissionTotals = {
  currency: "NGN",
  pending: 0,
  earned: 0,
  reversed: 0,
  reversedAfterEarning: 0,
  totalEarned: 0,
  netEarned: 0,
  counts: { pending: 0, earned: 0, reversed: 0 },
};

export default async function CommissionAdminPage({
  searchParams,
}: {
  searchParams: Promise<{
    from?: string;
    to?: string;
    status?: string;
    page?: string;
  }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const ctx = await getWorkspaceContext(session.user.id);
  if (!ctx?.user.isPlatformAdmin) redirect("/app");

  const params = await searchParams;
  let from = parseDayParam(params.from);
  let to = parseDayParam(params.to);
  const rangeInvalid = Boolean(from && to && from > to);
  if (rangeInvalid) {
    from = undefined;
    to = undefined;
  }
  const status = isCommissionStatus(params.status) ? params.status : undefined;
  const pageNumber = Number(params.page);
  const page =
    Number.isInteger(pageNumber) && pageNumber > 0 ? pageNumber : 1;

  const [setting, revenue] = await Promise.all([
    getCommissionSetting(),
    getCommissionRevenue({ from, to, status, page }),
  ]);
  const totals =
    revenue.totals.find((row) => row.currency === "NGN") ??
    revenue.totals[0] ??
    EMPTY_TOTALS;
  const otherCurrencies = revenue.totals.filter((row) => row !== totals);

  const hrefForPage = (target: number) => {
    const query = new URLSearchParams();
    if (from) query.set("from", from);
    if (to) query.set("to", to);
    if (status) query.set("status", status);
    if (target > 1) query.set("page", String(target));
    const search = query.toString();
    return `/app/admin/commission${search ? `?${search}` : ""}`;
  };

  return (
    <AppPage
      eyebrow="Platform"
      title="Commission & revenue"
      description="Woosh's commission is charged to the brand on top of the creator's agreed compensation. Creators are always paid their full compensation."
      width="wide"
      actions={
        <ButtonLink href="/app/admin" variant="secondary" size="sm">
          Ops console
        </ButtonLink>
      }
    >
      <Panel
        title="Global commission rate"
        description="Applies only to creators accepted after you save. Existing payments keep the rate and amounts they were created with."
      >
        <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <div className="flex flex-col gap-1">
            <p className="text-3xl font-semibold tracking-[-0.03em] text-[var(--text-strong)]">
              {setting.ratePercent.toLocaleString("en-NG")}%
            </p>
            <p className="text-sm text-[var(--text-secondary)]">
              {setting.updatedAt
                ? `Last changed ${lagosDateTime(setting.updatedAt)} by ${
                    setting.updatedBy?.name ||
                    setting.updatedBy?.email ||
                    "a former admin"
                  }.`
                : "Never changed. No commission is charged."}
            </p>
          </div>
          <ActionForm
            action={updateCommissionRateAction}
            successTitle="Commission rate saved"
            successDescription="New hires use this rate from now on."
            confirmMessage="Change the global commission rate? It applies to every creator accepted from now on. Existing payments are not changed."
            className="flex flex-col gap-3"
          >
            <Label>
              New rate (%)
              <Input
                name="ratePercent"
                type="number"
                inputMode="decimal"
                min={0}
                max={100}
                step={0.01}
                required
                defaultValue={setting.ratePercent}
              />
            </Label>
            <p className="text-xs text-[var(--text-muted)]">
              0 to 100, up to two decimal places. Receipts and statements do
              not itemise commission yet, so leave this at 0% until they do.
            </p>
            <div>
              <Button type="submit" size="sm">
                Save rate
              </Button>
            </div>
          </ActionForm>
        </div>
      </Panel>

      <section className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat
            label="Total earned"
            value={money(totals.currency, totals.totalEarned)}
            hint="Recognised when the creator payout succeeded"
            tone="brand"
          />
          <Stat
            label="Pending"
            value={money(totals.currency, totals.pending)}
            hint={`${totals.counts.pending} reserved, not yet earned`}
          />
          <Stat
            label="Reversed / refunded"
            value={money(totals.currency, totals.reversed)}
            hint={`${totals.counts.reversed} returned to brands`}
          />
          <Stat
            label="Net earned revenue"
            value={money(totals.currency, totals.netEarned)}
            hint="Earned minus refunds of earned commission"
            tone="accent"
          />
        </div>
        <p className="text-xs text-[var(--text-muted)]">
          From the commission ledger.{" "}
          {from || to
            ? `Commission charged ${from ? `from ${from} ` : ""}${
                to ? `to ${to} ` : ""
              }(Lagos time).`
            : "All dates."}{" "}
          Totals cover every status; the status filter only narrows the
          history.
          {totals.reversedAfterEarning > 0
            ? ` ${money(totals.currency, totals.reversedAfterEarning)} was refunded after being earned.`
            : ""}
        </p>
        {otherCurrencies.map((row) => (
          <p key={row.currency} className="text-xs text-[var(--text-muted)]">
            {row.currency}: earned {money(row.currency, row.totalEarned)} ·
            pending {money(row.currency, row.pending)} · refunded{" "}
            {money(row.currency, row.reversed)} · net{" "}
            {money(row.currency, row.netEarned)}
          </p>
        ))}
      </section>

      <Panel
        title="Commission transactions"
        description="One row per hire with a commission. Dates are when the commission was charged (hire accepted) and when it was earned or refunded."
      >
        <DataToolbar className="mb-4">
          <form
            method="get"
            action="/app/admin/commission"
            className="flex flex-wrap items-end gap-2.5"
          >
            <Label>
              Charged from
              <Input type="date" name="from" defaultValue={from ?? ""} />
            </Label>
            <Label>
              Charged to
              <Input type="date" name="to" defaultValue={to ?? ""} />
            </Label>
            <Label>
              Status
              <Select name="status" defaultValue={status ?? ""}>
                <option value="">All statuses</option>
                <option value="PENDING">Pending</option>
                <option value="SUCCEEDED">Earned</option>
                <option value="REVERSED">Refunded</option>
              </Select>
            </Label>
            <Button type="submit" size="control" variant="secondary">
              Apply
            </Button>
            {from || to || status ? (
              <ButtonLink
                href="/app/admin/commission"
                size="control"
                variant="secondary"
              >
                Clear
              </ButtonLink>
            ) : null}
          </form>
        </DataToolbar>
        {rangeInvalid ? (
          <p className="mb-3 text-sm text-[var(--danger)]">
            The start date was after the end date, so the date filter was
            ignored.
          </p>
        ) : null}

        {revenue.transactions.length ? (
          <>
            <Table>
              <THead>
                <TR>
                  <TH>Charged</TH>
                  <TH>Status</TH>
                  <TH>Commission</TH>
                  <TH>Rate</TH>
                  <TH>Creator compensation</TH>
                  <TH>Brand · campaign</TH>
                  <TH>Creator</TH>
                  <TH>Earned / refunded</TH>
                </TR>
              </THead>
              <TBody>
                {revenue.transactions.map((row) => {
                  const display = STATUS_DISPLAY[row.status];
                  return (
                    <TR key={row.id}>
                      <TD className="whitespace-nowrap">
                        {lagosDateTime(row.chargedAt)}
                      </TD>
                      <TD>
                        <Badge tone={display.tone}>{display.label}</Badge>
                        {row.reversedAfterEarning ? (
                          <p className="mt-1 text-xs text-[var(--text-muted)]">
                            Refunded after being earned
                          </p>
                        ) : null}
                      </TD>
                      <TD className="font-semibold tabular-nums">
                        {money(row.currency, row.amount)}
                      </TD>
                      <TD className="tabular-nums">{percent(row.rateBps)}</TD>
                      <TD className="tabular-nums">
                        {row.creatorCompensation == null
                          ? "—"
                          : money(row.currency, row.creatorCompensation)}
                      </TD>
                      <TD>
                        {row.brand?.name ?? "—"}
                        {row.campaign ? (
                          <span className="block text-xs text-[var(--text-muted)]">
                            {row.campaign.title}
                          </span>
                        ) : null}
                      </TD>
                      <TD>{row.creator?.displayName ?? "—"}</TD>
                      <TD className="whitespace-nowrap">
                        {row.status !== "PENDING" && row.settledAt
                          ? lagosDateTime(row.settledAt)
                          : "—"}
                        {row.note ? (
                          <span className="block max-w-xs whitespace-normal text-xs text-[var(--text-muted)]">
                            {row.note}
                          </span>
                        ) : null}
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
            <Pagination
              className="mt-4"
              page={revenue.page}
              pageSize={revenue.pageSize}
              total={revenue.total}
              hrefForPage={hrefForPage}
            />
          </>
        ) : (
          <EmptyState
            title="No commission transactions"
            description={
              from || to || status
                ? "Nothing matches these filters."
                : "Commission is recorded when a brand accepts a creator at a rate above 0%."
            }
          />
        )}
      </Panel>
    </AppPage>
  );
}
