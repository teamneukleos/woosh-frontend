"use client";

import { useMemo, useState } from "react";
import { ActionForm } from "@/components/ui/action-form";
import { Button } from "@/components/ui/button";

const PIPELINE_ACTIONS = ["shortlist", "decline", "accept"] as const;
type PipelineAction = (typeof PIPELINE_ACTIONS)[number];

type ServerAction = Parameters<typeof ActionForm>[0]["action"];

/** Same rule as the backend: only new or shortlisted applications can be accepted or declined. */
export function canDecideApplication(status: string) {
  return status === "APPLIED" || status === "SHORTLISTED";
}

/**
 * The brand's Shortlist / Decline / Accept buttons for one application.
 * Accept and Decline are disabled once the saved status is no longer decidable (so
 * they stay disabled after a refresh), straight after either succeeds, and every
 * button is disabled while any of them is submitting.
 */
export function ApplicationDecisionActions({
  applicationId,
  status,
  action,
  acceptConfirmMessage,
  acceptExpected,
}: {
  applicationId: string;
  status: string;
  action: ServerAction;
  /** Shown before Accept commits funds, e.g. the total to be reserved from the wallet. */
  acceptConfirmMessage?: string;
  /**
   * The backend-calculated amount the brand is confirming. Sent with Accept so the backend
   * refuses instead of reserving a different amount if the rate or compensation changed.
   */
  acceptExpected?: { total: number; commissionRateBps: number };
}) {
  const [busy, setBusy] = useState<PipelineAction | null>(null);
  const [decided, setDecided] = useState(false);
  const decisionLocked = decided || !canDecideApplication(status);

  // One stable handler per button, so ActionForm's effect does not re-run each render.
  const pendingHandlers = useMemo(
    () =>
      Object.fromEntries(
        PIPELINE_ACTIONS.map((name) => [
          name,
          (pending: boolean) =>
            setBusy((current) =>
              pending ? name : current === name ? null : current,
            ),
        ]),
      ) as Record<PipelineAction, (pending: boolean) => void>,
    [],
  );

  return (
    <>
      {PIPELINE_ACTIONS.map((pipelineAction) => (
        <ActionForm
          key={pipelineAction}
          action={action}
          onPendingChange={pendingHandlers[pipelineAction]}
          confirmMessage={
            pipelineAction === "accept" ? acceptConfirmMessage : undefined
          }
          onSuccess={
            pipelineAction === "shortlist" ? undefined : () => setDecided(true)
          }
          successTitle={
            pipelineAction === "shortlist"
              ? "Creator shortlisted"
              : pipelineAction === "decline"
                ? "Application declined"
                : "Application accepted"
          }
        >
          <input type="hidden" name="applicationId" value={applicationId} />
          <input type="hidden" name="action" value={pipelineAction} />
          {pipelineAction === "accept" && acceptExpected ? (
            <>
              <input
                type="hidden"
                name="expectedTotal"
                value={String(acceptExpected.total)}
              />
              <input
                type="hidden"
                name="expectedCommissionRateBps"
                value={String(acceptExpected.commissionRateBps)}
              />
            </>
          ) : null}
          <Button
            type="submit"
            size="sm"
            variant={
              pipelineAction === "accept"
                ? "primary"
                : pipelineAction === "decline"
                  ? "danger-outline"
                  : "secondary"
            }
            className="capitalize"
            disabled={
              busy !== null ||
              (pipelineAction !== "shortlist" && decisionLocked)
            }
          >
            {pipelineAction}
          </Button>
        </ActionForm>
      ))}
    </>
  );
}
