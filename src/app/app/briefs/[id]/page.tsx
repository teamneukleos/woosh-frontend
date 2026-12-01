
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { getWorkspaceContext } from "@/lib/workspace";
import { getBrief } from "@/domains/marketplace/briefs";
import {
  acceptOfferAction,
  counterOfferAction,
  pipelineAction,
  publishBriefAction,
  closeBriefAction,
  duplicateBriefAction,
} from "@/app/actions";
import {
  canClose,
  canDuplicate,
  replacementView,
} from "@/domains/marketplace/brief-replacement";
import { BriefReplacementNotice } from "@/components/briefs/brief-replacement-notice";
import { ButtonLink } from "@/components/ui/button-link";

import { BackLink } from "@/components/ui/back-link";
import { Panel, EmptyState } from "@/components/ui/panel";
import { AppPage } from "@/components/ui/app-page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Avatar } from "@/components/ui/avatar";
import { ActionForm } from "@/components/ui/action-form";
import { VerifiedCheck } from "@/components/ui/verified-check";
import { formatHandle } from "@/lib/handle";
import { ChannelMark } from "@/components/ui/social-icon";
import { BriefInvitePanel } from "@/components/briefs/brief-invite-panel";
import { ApplicationDecisionActions } from "@/components/briefs/application-decision-actions";
import { PaymentBreakdown } from "@/components/payments/payment-breakdown";
import {
  acceptConfirmMessage,
  formatCommissionRate,
  formatMoney,
} from "@/domains/payments/breakdown";
import { getWalletBalance } from "@/domains/payments/wallet";

function statusTone(status: string) {
  if (status === "OPEN") return "teal" as const;
  if (status === "DRAFT" || status === "PENDING_MODERATION")
    return "warn" as const;
  if (status === "ACCEPTED" || status === "SHORTLISTED") return "blue" as const;
  if (status === "DECLINED" || status === "PAUSED") return "muted" as const;
  return "navy" as const;
}

export default async function BriefDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const ctx = await getWorkspaceContext(session.user.id);
  if (!ctx) redirect("/login");
  const { id } = await params;
  const brief = await getBrief(id, session.user.id);
  if (!brief) notFound();

  const isOps = ctx.kind === "admin" || ctx.user.isPlatformAdmin;
  const canManageBrief =
    !isOps && (ctx.kind === "brand" || ctx.kind === "agency");

  const canInvite =
    canManageBrief &&
    ["DRAFT", "PENDING_MODERATION", "OPEN", "SELECTING"].includes(brief.status);
  const replacement = replacementView(brief);
  const isReplacement = Boolean(brief.duplicatedFromId);
  // Only to warn before accepting; the backend enforces funds. Roles that cannot read the
  // wallet simply see no warning.
  const wallet = canManageBrief
    ? await getWalletBalance(brief.brand.id).catch(() => null)
    : null;

  return (
    <AppPage
      eyebrow={brief.brand.name}
      title={brief.title}
      description={brief.description}
      actions={
        <Badge tone={statusTone(brief.status)}>
          {brief.status === "PAUSED" && brief.replacedById ? "PAUSED · REPLACED" : brief.status}
        </Badge>
      }
    >
      <BackLink href="/app/briefs">Briefs</BackLink>

      <BriefReplacementNotice view={replacement} />

      <Panel>
        <div className="flex flex-wrap gap-3 text-sm text-[var(--text-secondary)]">
          <span className="rounded-[var(--radius-md)] bg-[var(--woosh-mist)] px-3 py-1.5 font-medium text-[var(--woosh-navy)]">
            {brief.rateAmount != null
              ? `${Number(brief.rateAmount).toLocaleString()} ${brief.currency}`
              : brief.rateMode.replaceAll("_", " ")}
          </span>

          <span className="flex flex-wrap items-center gap-2 rounded-[var(--radius-md)] bg-[var(--woosh-mist)] px-3 py-1.5">
            {brief.channels.length
              ? brief.channels.map((channel) => (
                  <ChannelMark key={channel} channel={channel} size="sm" />
                ))
              : "Any channel"}
          </span>

          <span className="rounded-[var(--radius-md)] bg-[var(--woosh-mist)] px-3 py-1.5">
            {brief.distribution.replaceAll("_", " ")}
          </span>
        </div>

        {canManageBrief && brief.status === "DRAFT" ? (
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <ButtonLink href={`/app/briefs/${brief.id}/edit`} variant="secondary">
              Edit draft
            </ButtonLink>
            <ActionForm action={publishBriefAction} successTitle="Brief submitted">
              <input type="hidden" name="briefId" value={brief.id} />
              <Button type="submit">
                {isReplacement ? "Submit for approval" : "Submit / publish"}
              </Button>
            </ActionForm>
          </div>
        ) : null}

        {canManageBrief && brief.status === "PENDING_MODERATION" ? (
          <ActionForm
            action={publishBriefAction}
            successTitle="Brief submitted"
            className="mt-6"
          >
            <input type="hidden" name="briefId" value={brief.id} />
            <Button type="submit">Re-submit</Button>
          </ActionForm>
        ) : null}

        {canManageBrief && canDuplicate(brief) ? (
          <div className="mt-6 grid gap-2 border-t border-[var(--woosh-border)] pt-4">
            <p className="text-sm leading-6 text-[var(--text-secondary)]">
              {brief.status === "CANCELLED"
                ? "Duplicate this version to revise it. The new draft keeps your changes, still replaces the original brief, and goes through Woosh review again."
                : "Published briefs can't be edited, so creators keep the terms they applied to. To change this brief, duplicate it: the copy opens as a draft and goes through Woosh review. When it is approved, this brief is paused automatically."}
            </p>
            <ActionForm action={duplicateBriefAction} successTitle="Draft created">
              <input type="hidden" name="briefId" value={brief.id} />
              <Button type="submit" variant="secondary" className="w-fit">
                Duplicate brief
              </Button>
            </ActionForm>
          </div>
        ) : null}

        {canManageBrief && canClose(brief.status) ? (
          <ActionForm
            action={closeBriefAction}
            successTitle="Brief closed"
            successDescription="New applications are no longer accepted. You can still review existing applicants."
            confirmMessage={
              brief.status === "PAUSED"
                ? "Close this paused brief for good? It already takes no new applications. Existing applicants, offers and campaigns carry on, and its replacement is not affected."
                : "Are you sure you want to close this brief? Creators will no longer be able to apply."
            }
            className="mt-4"
          >
            <input type="hidden" name="briefId" value={brief.id} />
            <Button type="submit" variant="ghost">
              Close brief
            </Button>
          </ActionForm>
        ) : null}
      </Panel>

      {canInvite || isOps ? (
        <BriefInvitePanel
          briefId={brief.id}
          distribution={brief.distribution}
          invited={brief.invitations ?? []}
          readOnly={isOps}
        />
      ) : null}

      <section>
        <h2 className="text-[0.9375rem] font-semibold tracking-[-0.015em] text-[var(--woosh-navy)]">
          Applicants pipeline
        </h2>
        {canManageBrief && brief.commissionRateBps != null ? (
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Accepting a creator reserves their compensation plus Woosh
            commission ({formatCommissionRate(brief.commissionRateBps)}) from
            the brand wallet.
          </p>
        ) : null}

        {brief.applications.length ? (
          <ul className="mt-4 grid gap-4">
            {brief.applications.map((app) => (
              <li key={app.id}>
                <Panel>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <Avatar
                        name={app.creator.displayName}
                        src={
                          app.creator.avatarStatus === "APPROVED"
                            ? app.creator.avatarUrl
                            : null
                        }
                      />

                      <div>
                        <div className="flex min-w-0 items-center gap-1.5">
                          <Link
                            href={`/app/creators/${app.creator.id}`}
                            className="truncate font-semibold text-[var(--woosh-navy)] hover:text-[var(--woosh-blue)]"
                          >
                            {app.creator.displayName}
                          </Link>
                          {app.creator.verifiedAt ? (
                            <VerifiedCheck size="sm" />
                          ) : null}
                        </div>

                        {app.creator.socialAccounts[0]?.handle ? (
                          <p className="mt-1 text-sm font-medium text-[var(--woosh-navy)]">
                            {formatHandle(app.creator.socialAccounts[0].handle)}
                          </p>
                        ) : null}

                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <Badge tone={statusTone(app.status)}>{app.status}</Badge>
                          {app.proposedRate != null ? (
                            <span className="text-sm text-[var(--woosh-dull)]/70">
                              Proposed{" "}
                              {Number(app.proposedRate).toLocaleString()}{" "}
                              {app.currency}
                            </span>
                          ) : null}
                        </div>

                        {app.creator.socialAccounts[0]?.snapshots[0] ? (
                          <p className="mt-2 text-xs text-[var(--woosh-dull)]/65">
                            {app.creator.socialAccounts[0].snapshots[0].followers?.toLocaleString() ??
                              "—"}{" "}
                            followers ·{" "}
                            {app.creator.socialAccounts[0].snapshots[0]
                              .engagementRate != null
                              ? `${Number(
                                  app.creator.socialAccounts[0].snapshots[0]
                                    .engagementRate,
                                ).toFixed(1)}% ER`
                              : "ER pending"}
                            {app.creator.ratePackages[0]
                              ? ` · from ${app.creator.ratePackages[0].currency} ${Number(
                                  app.creator.ratePackages[0].price,
                                ).toLocaleString()}`
                              : ""}
                          </p>
                        ) : null}

                        {app.offers[0] ? (
                          <p className="mt-2 text-xs text-[var(--woosh-dull)]/65">
                            Latest offer:{" "}
                            {Number(app.offers[0].amount).toLocaleString()}{" "}
                            {app.offers[0].currency} ({app.offers[0].status})
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex min-w-0 flex-wrap gap-2">
                      {canManageBrief ? (
                        <ApplicationDecisionActions
                          applicationId={app.id}
                          status={app.status}
                          action={pipelineAction}
                          acceptConfirmMessage={
                            app.brandPayment?.basis === "quote" &&
                            !app.brandPayment.awaitingAgreement
                              ? acceptConfirmMessage(app.brandPayment)
                              : undefined
                          }
                          acceptExpected={
                            app.brandPayment?.basis === "quote" &&
                            !app.brandPayment.awaitingAgreement
                              ? {
                                  total: app.brandPayment.total,
                                  commissionRateBps:
                                    app.brandPayment.commissionRateBps,
                                }
                              : undefined
                          }
                        />
                      ) : null}
                    </div>
                  </div>

                  {(canManageBrief || isOps) && app.brandPayment ? (
                    <PaymentBreakdown
                      className="mt-4 max-w-md"
                      breakdown={app.brandPayment}
                      note={
                        app.brandPayment.basis === "reserved" ? (
                          "Reserved from the brand wallet when this creator was accepted."
                        ) : app.brandPayment.awaitingAgreement ? (
                          "Based on the latest offer. The creator must agree it before you can accept."
                        ) : wallet &&
                          wallet.balance < app.brandPayment.total ? (
                          <>
                            The wallet holds{" "}
                            {formatMoney(wallet.balance, app.brandPayment.currency)}.{" "}
                            <Link
                              href="/app/payments"
                              className="font-semibold text-[var(--woosh-blue)]"
                            >
                              Top up
                            </Link>{" "}
                            before accepting.
                          </>
                        ) : (
                          "Reserved from the brand wallet when you accept."
                        )
                      }
                    />
                  ) : null}

                  {canManageBrief ? (
                    <>
                      <ActionForm
                        action={counterOfferAction}
                        successTitle="Counter-offer sent"
                        className="mt-4 grid min-w-0 gap-2 sm:flex sm:flex-wrap"
                      >
                        <input type="hidden" name="applicationId" value={app.id} />
                        <Input
                          name="amount"
                          type="number"
                          required
                          placeholder="Counter amount"
                          className="max-w-[180px]"
                        />
                        <Button type="submit" size="sm" variant="secondary">
                          Counter
                        </Button>
                      </ActionForm>

                      {/* Same rule as the backend: only the other party can agree to an open offer. */}
                      {app.offers[0] &&
                      ["OPEN", "COUNTERED"].includes(app.offers[0].status ?? "") &&
                      app.offers[0].createdById !== session.user.id ? (
                        <ActionForm
                          action={acceptOfferAction}
                          successTitle="Offer marked agreed"
                          className="mt-2"
                        >
                          <input
                            type="hidden"
                            name="offerId"
                            value={app.offers[0].id}
                          />
                          <Button type="submit" variant="ghost" size="sm">
                            Mark latest offer agreed
                          </Button>
                        </ActionForm>
                      ) : null}
                    </>
                  ) : null}
                </Panel>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-4">
            <EmptyState
              title="No applications yet"
              description={
                brief.distribution === "INVITE_ONLY"
                  ? "Invite a claimed creator above. They will not see this brief on the marketplace until you do."
                  : "Invite a creator above, or wait for applications from the marketplace."
              }
            />
          </div>
        )}
      </section>
    </AppPage>
  );
}
