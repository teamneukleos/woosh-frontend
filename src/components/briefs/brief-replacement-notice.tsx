import Link from "next/link";
import type { ReplacementView } from "@/domains/marketplace/brief-replacement";

function BriefLinkText({ id, title }: { id: string; title: string }) {
  return (
    <Link href={`/app/briefs/${id}`} className="font-medium text-[var(--woosh-blue)] hover:underline">
      {title}
    </Link>
  );
}

/** Where this brief stands in a duplicate → review → replace flow (brand view). */
export function BriefReplacementNotice({
  view,
}: {
  view: ReplacementView;
}) {
  if (view.kind === "none") return null;

  const box =
    "rounded-[var(--radius-md)] border px-4 py-3 text-sm leading-6 text-[var(--text-secondary)]";

  switch (view.kind) {
    case "replacement_draft":
      return (
        <div className={`${box} border-[var(--woosh-border)] bg-[var(--surface-sunken)]`}>
          Replacement for <BriefLinkText {...view.original} />. Edit it, then submit it for
          approval. The original stays open until this one is approved, then it is paused
          automatically.
        </div>
      );
    case "replacement_pending":
      return (
        <div className={`${box} border-[var(--warning)]/20 bg-[var(--warning-soft)]`}>
          <span className="font-semibold text-[var(--text-strong)]">Awaiting Woosh review.</span>{" "}
          This replaces <BriefLinkText {...view.original} />, which stays open in the meantime.
        </div>
      );
    case "replacement_rejected":
      return (
        <div className={`${box} border-[var(--danger)]/20 bg-[var(--danger-soft)]`}>
          This replacement was not approved, so <BriefLinkText {...view.original} /> was not
          changed. Duplicate this version to revise it and submit it again.
        </div>
      );
    case "replacement_live":
      return (
        <div className={`${box} border-[var(--success)]/20 bg-[var(--success-soft)]`}>
          <span className="font-semibold text-[var(--text-strong)]">This replacement is live.</span>{" "}
          {view.original.status === "PAUSED" ? (
            <>
              <BriefLinkText {...view.original} /> was paused automatically when this was
              approved. Its existing applicants, offers and campaigns carry on there.
            </>
          ) : (
            <>
              It replaces <BriefLinkText {...view.original} /> (
              {view.original.status.toLowerCase()}).
            </>
          )}
        </div>
      );
    case "original_replaced":
      return (
        <div className={`${box} border-[var(--woosh-border)] bg-[var(--surface-sunken)]`}>
          <span className="font-semibold text-[var(--text-strong)]">Paused, replaced by</span>{" "}
          <BriefLinkText {...view.replacement} />. It no longer takes applications or
          invitations. Existing applicants, offers and campaigns carry on here.
        </div>
      );
    case "original_has_pending":
      return (
        <div className={`${box} border-[var(--woosh-border)] bg-[var(--surface-sunken)]`}>
          A replacement is in progress:{" "}
          {view.replacements.map((row, index) => (
            <span key={row.id}>
              {index ? ", " : ""}
              <BriefLinkText {...row} /> (
              {row.status === "DRAFT" ? "draft" : "awaiting review"})
            </span>
          ))}
          . This brief stays open until a replacement is approved, then it is paused
          automatically.
        </div>
      );
  }
}
