/**
 * Multi-creator brief invitations: selection state, a submit guard, and the batch
 * runner the server action uses. Each creator still goes through the existing single
 * invite call (POST /briefs/:id/invites), so claimed, email-claim and admin-outreach
 * behaviour is unchanged. Pure functions so they can be unit tested.
 */
import type { BriefInviteDelivery } from "@/domains/organisation/invites";

export const MAX_BATCH_INVITES = 20;

export type InviteKind = "claimed" | "prospect";
export type InviteTarget = { kind: InviteKind; id: string };

/** `claimed:<creatorProfileId>` or `prospect:<prospectId>`, the existing target format. */
export function targetKey(target: InviteTarget) {
  return `${target.kind}:${target.id}`;
}

export function parseInviteTarget(value: string): InviteTarget | null {
  const match = /^(claimed|prospect):([A-Za-z0-9_-]{1,64})$/.exec(value.trim());
  return match ? { kind: match[1] as InviteKind, id: match[2] } : null;
}

/** Keys for everyone already invited, by claimed profile and by prospect. */
export function invitedTargetKeys(
  invitations: Array<{ creatorProfileId?: string | null; prospectId?: string | null }>,
) {
  const keys = new Set<string>();
  for (const row of invitations) {
    if (row.creatorProfileId) keys.add(`claimed:${row.creatorProfileId}`);
    if (row.prospectId) keys.add(`prospect:${row.prospectId}`);
  }
  return keys;
}

// ── Selection ────────────────────────────────────────────────────────────────

export type SelectedCreator = InviteTarget & {
  displayName: string;
  handle?: string;
};

export type ToggleOutcome = "added" | "removed" | "already_invited" | "limit";

/** Add or remove one creator. Already-invited creators and anything past the limit are refused. */
export function toggleSelection(
  selected: SelectedCreator[],
  creator: SelectedCreator,
  options: { invitedKeys: ReadonlySet<string>; max?: number },
): { selected: SelectedCreator[]; outcome: ToggleOutcome } {
  const key = targetKey(creator);
  if (selected.some((item) => targetKey(item) === key)) {
    return { selected: selected.filter((item) => targetKey(item) !== key), outcome: "removed" };
  }
  if (options.invitedKeys.has(key)) return { selected, outcome: "already_invited" };
  if (selected.length >= (options.max ?? MAX_BATCH_INVITES)) return { selected, outcome: "limit" };
  return { selected: [...selected, creator], outcome: "added" };
}

export function removeSelection(selected: SelectedCreator[], key: string) {
  return selected.filter((item) => targetKey(item) !== key);
}

/** After a batch, keep only the creators whose invitation failed, so they can be retried. */
export function selectionAfterBatch(selected: SelectedCreator[], results: BatchInviteResult[]) {
  const retry = new Set(results.filter((r) => r.outcome === "failed").map((r) => r.key));
  return selected.filter((item) => retry.has(targetKey(item)));
}

// ── Duplicate-submit guard ───────────────────────────────────────────────────

/** Runs at most one task at a time; calls made while one is running are ignored. */
export function createSubmitGuard() {
  let running = false;
  return {
    get running() {
      return running;
    },
    async run<T>(task: () => Promise<T>): Promise<T | undefined> {
      if (running) return undefined;
      running = true;
      try {
        return await task();
      } finally {
        running = false;
      }
    },
  };
}

// ── Batch ────────────────────────────────────────────────────────────────────

export type BatchInviteOutcome =
  /** Invitation saved and delivered (in-app, or claim email accepted by the provider). */
  | "sent"
  /** Invitation saved; no email on file, so the Woosh team will reach out. */
  | "outreach"
  /** Invitation saved, but the claim email was not sent; the outreach queue follows up. */
  | "email_failed"
  /** Not invited: already invited to this brief. */
  | "skipped"
  /** Not invited: the request failed. */
  | "failed";

export type BatchInviteResult = {
  key: string;
  outcome: BatchInviteOutcome;
  message: string;
};

export function deliveryOutcome(delivery: BriefInviteDelivery | undefined): {
  outcome: BatchInviteOutcome;
  message: string;
} {
  switch (delivery?.channel) {
    case "ADMIN_OUTREACH":
      return { outcome: "outreach", message: "Saved. No email on file, so the Woosh team will reach out." };
    case "EMAIL":
      return delivery.status === "sent"
        ? { outcome: "sent", message: "Claim email sent." }
        : {
            outcome: "email_failed",
            message:
              delivery.status === "not_configured"
                ? "Saved, but email isn't configured, so nothing was sent. Woosh will follow up."
                : "Saved, but the email wasn't accepted. Woosh will follow up.",
          };
    default:
      return { outcome: "sent", message: "Invitation sent." };
  }
}

/**
 * Invite each target once, one at a time, through `send` (the existing single-invite
 * call). Invalid, duplicate and already-invited targets are never sent; a failure for one
 * creator never stops the others.
 */
export async function runInviteBatch(input: {
  targets: string[];
  alreadyInvited: ReadonlySet<string>;
  send: (target: InviteTarget) => Promise<{ delivery?: BriefInviteDelivery }>;
  max?: number;
}): Promise<BatchInviteResult[]> {
  const max = input.max ?? MAX_BATCH_INVITES;
  const results: BatchInviteResult[] = [];
  const seen = new Set<string>();
  const valid: InviteTarget[] = [];

  for (const raw of input.targets) {
    const target = parseInviteTarget(raw);
    if (!target) {
      results.push({ key: String(raw), outcome: "failed", message: "Not a valid creator." });
      continue;
    }
    const key = targetKey(target);
    if (seen.has(key)) continue; // duplicate in the same batch: invite once
    seen.add(key);
    if (input.alreadyInvited.has(key)) {
      // Re-inviting would reset an existing invitation (e.g. a declined one) to SENT.
      results.push({ key, outcome: "skipped", message: "Already invited to this brief." });
      continue;
    }
    valid.push(target);
  }
  if (valid.length > max) {
    throw new Error(`You can invite up to ${max} creators at a time.`);
  }

  for (const target of valid) {
    const key = targetKey(target);
    try {
      const invite = await input.send(target);
      results.push({ key, ...deliveryOutcome(invite.delivery) });
    } catch (error) {
      results.push({
        key,
        outcome: "failed",
        message: error instanceof Error && error.message ? error.message : "Couldn't send this invitation.",
      });
    }
  }
  return results;
}

/** Honest batch summary: never "all sent" when anything failed or needs attention. */
export function summariseBatch(results: BatchInviteResult[]): {
  tone: "success" | "error" | "default";
  title: string;
  description: string;
} {
  const count = (outcome: BatchInviteOutcome) => results.filter((r) => r.outcome === outcome).length;
  const saved = count("sent") + count("outreach") + count("email_failed");
  const failed = count("failed");
  const skipped = count("skipped");
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

  const parts: string[] = [];
  if (count("sent")) parts.push(`${count("sent")} sent`);
  if (count("outreach")) parts.push(`${count("outreach")} for Woosh outreach`);
  if (count("email_failed")) parts.push(`${count("email_failed")} saved but email not sent`);
  if (skipped) parts.push(`${skipped} already invited`);
  if (failed) parts.push(`${failed} failed`);
  const description = parts.join(" · ");

  if (!saved) {
    return {
      tone: "error",
      title: failed ? "No invitations were sent" : "Nothing new to send",
      description,
    };
  }
  if (failed || count("email_failed")) {
    return {
      tone: "default",
      title: `${plural(saved, "invitation")} saved, ${failed ? `${failed} failed` : "some need follow-up"}`,
      description,
    };
  }
  return { tone: "success", title: `${plural(saved, "invitation")} saved`, description };
}
