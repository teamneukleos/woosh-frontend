/**
 * Read-only presentation helpers for showing a brief to creators. They only format
 * what the API already returns; nothing here changes apply, invite or offer logic.
 */

export const CHANNEL_LABELS: Record<string, string> = {
  INSTAGRAM: "Instagram",
  TIKTOK: "TikTok",
  YOUTUBE: "YouTube",
};

export function channelLabel(channel: string) {
  return (
    CHANNEL_LABELS[channel] ??
    channel.charAt(0) + channel.slice(1).toLowerCase().replace(/_/g, " ")
  );
}

type PayInput = {
  rateMode: string;
  rateAmount?: number | null;
  rateMin?: number | null;
  rateMax?: number | null;
  currency: string;
};

/** "150,000 NGN", "100,000–180,000 NGN", "From 100,000 NGN", or null when no amount was set. */
export function formatBriefPay(brief: PayInput) {
  const amount = (value: number) => Number(value).toLocaleString("en-NG");
  if (brief.rateAmount != null) {
    return `${amount(brief.rateAmount)} ${brief.currency}`;
  }
  const min = brief.rateMin ?? null;
  const max = brief.rateMax ?? null;
  if (min != null && max != null) {
    return min === max
      ? `${amount(min)} ${brief.currency}`
      : `${amount(min)}–${amount(max)} ${brief.currency}`;
  }
  if (min != null) return `From ${amount(min)} ${brief.currency}`;
  if (max != null) return `Up to ${amount(max)} ${brief.currency}`;
  return null;
}

export type BriefDeliverable = {
  title: string;
  channel: string | null;
  dueAt: Date | null;
  requirements: string | null;
};

function requirementsText(value: unknown): string | null {
  if (value == null) return null;
  if (typeof value === "string") return value.trim() || null;
  if (Array.isArray(value)) {
    const parts = value.map((item) => requirementsText(item)).filter(Boolean);
    return parts.length ? parts.join(", ") : null;
  }
  if (typeof value === "object") {
    const parts = Object.values(value as Record<string, unknown>)
      .map((item) => requirementsText(item))
      .filter(Boolean);
    return parts.length ? parts.join(", ") : null;
  }
  return String(value);
}

/** The brief's deliverables JSON as a list, skipping anything malformed. */
export function briefDeliverables(value: unknown): BriefDeliverable[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    const title = typeof row.title === "string" ? row.title.trim() : "";
    if (!title) return [];
    const due =
      typeof row.dueAt === "string" || row.dueAt instanceof Date
        ? new Date(row.dueAt)
        : null;
    return [
      {
        title,
        channel: typeof row.channel === "string" ? row.channel : null,
        dueAt: due && !Number.isNaN(due.getTime()) ? due : null,
        requirements: requirementsText(row.requirements),
      },
    ];
  });
}

/** A JSON term object (eligibility, timing, rights) as a plain record, or null. */
export function termRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const entries = Object.entries(value as Record<string, unknown>).filter(
    ([, item]) => item !== null && item !== undefined && item !== "",
  );
  return entries.length ? Object.fromEntries(entries) : null;
}
