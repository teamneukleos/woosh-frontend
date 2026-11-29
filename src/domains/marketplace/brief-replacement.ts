/**
 * Published briefs are never edited. A change is a duplicated DRAFT ("replacement")
 * that goes through admin review; approving it pauses the original automatically.
 * Pure helpers for the composer edit flow and the replacement banners.
 */

export type BriefLink = {
  id: string;
  title: string;
  status: string;
  publishedAt?: string | null;
  createdAt?: string | null;
};

/** Statuses the backend lets a brand duplicate (BriefsService.duplicate). */
export const DUPLICABLE_STATUSES = ["OPEN", "SELECTING", "PAUSED", "CLOSED"] as const;
const LIVE = new Set(["OPEN", "SELECTING"]);

/** Published briefs, plus a rejected replacement (the copy still replaces the original). */
export function canDuplicate(brief: { status: string; duplicatedFromId?: string | null }) {
  return (
    (DUPLICABLE_STATUSES as readonly string[]).includes(brief.status) ||
    (brief.status === "CANCELLED" && Boolean(brief.duplicatedFromId))
  );
}

/** Live briefs and paused (replaced) originals can be closed for good. */
export function canClose(status: string) {
  return LIVE.has(status) || status === "PAUSED";
}

export type ReplacementView =
  | { kind: "none" }
  /** This brief is a replacement still being written. */
  | { kind: "replacement_draft"; original: BriefLink }
  | { kind: "replacement_pending"; original: BriefLink }
  | { kind: "replacement_rejected"; original: BriefLink }
  /** Replacement is live; approving it paused the original (unless it had already ended). */
  | { kind: "replacement_live"; original: BriefLink }
  /** This brief has been paused in favour of `replacement`. */
  | { kind: "original_replaced"; replacement: BriefLink }
  /** This brief is open and has a replacement in progress. */
  | { kind: "original_has_pending"; replacements: BriefLink[] };

export function replacementView(brief: {
  id: string;
  status: string;
  replacedById?: string | null;
  duplicatedFrom?: BriefLink | null;
  replacedBy?: BriefLink | null;
  duplicates?: BriefLink[] | null;
}): ReplacementView {
  if (brief.replacedBy) return { kind: "original_replaced", replacement: brief.replacedBy };

  const original = brief.duplicatedFrom;
  if (original) {
    switch (brief.status) {
      case "DRAFT":
        return { kind: "replacement_draft", original };
      case "PENDING_MODERATION":
        return { kind: "replacement_pending", original };
      case "CANCELLED":
        return { kind: "replacement_rejected", original };
      case "OPEN":
      case "SELECTING":
        return { kind: "replacement_live", original };
    }
  }

  const inProgress = (brief.duplicates ?? []).filter(
    (row) => row.status === "DRAFT" || row.status === "PENDING_MODERATION",
  );
  if (inProgress.length && LIVE.has(brief.status)) {
    // Stays open until a replacement is approved, which pauses it automatically.
    return { kind: "original_has_pending", replacements: inProgress };
  }
  return { kind: "none" };
}

// ── Composer edit ────────────────────────────────────────────────────────────

type Json = Record<string, unknown>;
const isRecord = (value: unknown): value is Json =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

/** What the composer form submits (same field names as createBriefAction reads). */
export type ComposerValues = {
  title: string;
  description: string;
  distribution: string;
  rateMode: string;
  rateAmount: string;
  rateMin: string;
  rateMax: string;
  deliverableTitle: string;
  channels: string[];
  category: string;
  minFollowers: string;
  locations: string;
  languages: string;
  applicationDeadline: string;
  postingWindow: string;
  contentDue: string;
  rightsUsage: string;
};

/** The stored draft, as GET /briefs/:id returns it. */
export type StoredDraft = {
  deliverables?: unknown;
  eligibility?: unknown;
  rights?: unknown;
  timing?: unknown;
};

const text = (value: string) => value.trim() || null;
const amount = (value: string) => {
  if (!value.trim()) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

/** Set the composer-managed keys on a stored JSON object, keeping every other key. */
function mergeTerms(current: unknown, managed: Record<string, unknown>) {
  const next: Json = isRecord(current) ? { ...current } : {};
  for (const [key, value] of Object.entries(managed)) {
    if (value === null || value === undefined || value === "") delete next[key];
    else next[key] = value;
  }
  return Object.keys(next).length ? next : null;
}

/**
 * PATCH body for a draft edit. Only fields the composer shows are sent; inside JSON
 * fields only the keys it manages change, so extra deliverables, deliverable due
 * dates/requirements and any other stored keys survive. Fields the composer never
 * shows (objective, currency, max creators, screening questions, internal reference)
 * are not sent at all, so the backend keeps them.
 */
export function buildDraftUpdate(
  current: StoredDraft,
  form: ComposerValues,
  /** The values the composer opened with; an untouched deadline is not re-sent. */
  initial?: Pick<ComposerValues, "applicationDeadline">,
) {
  const range = form.rateMode === "RANGE_NEGOTIABLE";
  const channels = form.channels;

  let deliverables: unknown = undefined;
  const title = form.deliverableTitle.trim();
  if (title) {
    const list = Array.isArray(current.deliverables) ? [...current.deliverables] : [];
    const first = isRecord(list[0]) ? list[0] : {};
    list[0] = {
      ...first,
      title,
      ...(channels[0] ? { channel: channels[0] } : {}),
    };
    deliverables = list;
  }

  return {
    title: form.title.trim(),
    description: form.description,
    distribution: form.distribution,
    rateMode: form.rateMode,
    // The composer shows either one amount or a range; clear whichever it hides.
    rateAmount: range ? null : amount(form.rateAmount),
    rateMin: range ? amount(form.rateMin) : null,
    rateMax: range ? amount(form.rateMax) : null,
    channels,
    category: text(form.category),
    ...(deliverables !== undefined ? { deliverables } : {}),
    eligibility: mergeTerms(current.eligibility, {
      minFollowers: amount(form.minFollowers),
      locations: text(form.locations),
      languages: text(form.languages),
    }),
    timing: mergeTerms(current.timing, {
      postingWindow: text(form.postingWindow),
      contentDue: text(form.contentDue),
    }),
    rights: mergeTerms(current.rights, { usage: text(form.rightsUsage) }),
    ...(initial && initial.applicationDeadline === form.applicationDeadline
      ? {}
      : { applicationDeadline: text(form.applicationDeadline) }),
  };
}

/** Composer initial values from a stored draft. */
export function composerInitialValues(brief: {
  title: string;
  description: string;
  distribution: string;
  rateMode: string;
  rateAmount?: number | null;
  rateMin?: number | null;
  rateMax?: number | null;
  channels: string[];
  category?: string | null;
  deliverables?: unknown;
  eligibility?: unknown;
  rights?: unknown;
  timing?: unknown;
  applicationDeadline?: string | Date | null;
}): ComposerValues {
  const str = (value: unknown) => (value == null ? "" : String(value));
  const eligibility = isRecord(brief.eligibility) ? brief.eligibility : {};
  const timing = isRecord(brief.timing) ? brief.timing : {};
  const rights = isRecord(brief.rights) ? brief.rights : {};
  const first =
    Array.isArray(brief.deliverables) && isRecord(brief.deliverables[0])
      ? brief.deliverables[0]
      : {};
  // Date part only. An unchanged deadline is never re-sent (see buildDraftUpdate).
  const deadline = brief.applicationDeadline
    ? new Date(brief.applicationDeadline).toISOString().slice(0, 10)
    : "";
  return {
    title: brief.title,
    description: brief.description,
    distribution: brief.distribution,
    rateMode: brief.rateMode,
    rateAmount: str(brief.rateAmount),
    rateMin: str(brief.rateMin),
    rateMax: str(brief.rateMax),
    deliverableTitle: str(first.title),
    channels: brief.channels,
    category: str(brief.category),
    minFollowers: str(eligibility.minFollowers),
    locations: str(eligibility.locations),
    languages: str(eligibility.languages),
    applicationDeadline: deadline,
    postingWindow: str(timing.postingWindow),
    contentDue: str(timing.contentDue),
    rightsUsage: str(rights.usage),
  };
}
