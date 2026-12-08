import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getWorkspaceContext } from "@/lib/workspace";
import { BriefComposer } from "@/components/briefs/brief-composer";
import { getBrief } from "@/domains/marketplace/briefs";
import { composerInitialValues } from "@/domains/marketplace/brief-replacement";
import { hasPermission } from "@/lib/permissions";

/** Edit a DRAFT in the existing composer. Anything else goes back to the brief page. */
export default async function EditBriefPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const ctx = await getWorkspaceContext(session.user.id);
  if (!ctx || ctx.kind === "creator" || ctx.kind === "admin") redirect("/app");
  const { id } = await params;
  if (
    !ctx.membership ||
    !hasPermission(ctx.membership.role, "briefs.manage", ctx.membership)
  ) {
    redirect(`/app/briefs/${id}`);
  }
  const brief = await getBrief(id, session.user.id);
  if (!brief) notFound();
  // Published, pending and closed briefs are never edited (the backend refuses too).
  if (brief.status !== "DRAFT") redirect(`/app/briefs/${id}`);

  return (
    <BriefComposer
      brandId={brief.brandId}
      commissionRateBps={brief.commissionRateBps ?? null}
      draft={{
        id: brief.id,
        updatedAt: brief.updatedAt ?? "",
        values: composerInitialValues(brief),
        replacesTitle: brief.duplicatedFrom?.title ?? null,
      }}
    />
  );
}
