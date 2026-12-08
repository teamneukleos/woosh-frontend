import { z } from "zod";
import { api } from "@/lib/api";
import { asDate } from "@/lib/nest";
import type { SocialChannel } from "@/lib/enums";
import type { BriefLink } from "@/domains/marketplace/brief-replacement";
import type {
  ApplicationQuote,
  BrandPaymentBreakdown,
} from "@/domains/payments/breakdown";

const briefSchema = z.object({
  brandId: z.string().min(1),
  title: z.string().min(3).max(200),
  description: z.string().min(10),
  objective: z.string().optional(),
  category: z.string().optional(),
  distribution: z.enum(["OPEN", "INVITE_ONLY", "HYBRID"]).default("OPEN"),
  rateMode: z
    .enum([
      "FIXED_NON_NEGOTIABLE",
      "FIXED_NEGOTIABLE",
      "RANGE_NEGOTIABLE",
      "DELIVERABLE_BASED",
      "CREATOR_BUNDLE",
    ])
    .default("FIXED_NON_NEGOTIABLE"),
  rateAmount: z.number().nonnegative().optional(),
  rateMin: z.number().nonnegative().optional(),
  rateMax: z.number().nonnegative().optional(),
  currency: z.string().default("NGN"),
  channels: z.array(z.enum(["INSTAGRAM", "TIKTOK", "YOUTUBE"])).default([]),
  deliverables: z.any().optional(),
  applicationDeadline: z.coerce.date().optional(),
  maxCreators: z.number().int().positive().optional(),
  eligibility: z.record(z.string(), z.unknown()).optional(),
  rights: z.record(z.string(), z.unknown()).optional(),
  timing: z.record(z.string(), z.unknown()).optional(),
});

type NestBrief = {
  id: string;
  brandId: string;
  title: string;
  description: string;
  status: string;
  distribution: string;
  rateMode: string;
  rateAmount: number | null;
  rateMin?: number | null;
  rateMax?: number | null;
  currency: string;
  channels: SocialChannel[];
  objective?: string | null;
  category?: string | null;
  deliverables?: unknown;
  applicationCount?: number;
  brand?: { id: string; name: string };
  applications?: Array<{
    id: string;
    creatorProfileId: string;
    status: string;
    proposedRate: number | null;
    currency: string;
    creator: {
      id: string;
      displayName: string;
      marketplaceStatus?: string;
      avatarUrl?: string | null;
      avatarStatus?: string;
    };
    offers: Array<{
      id: string;
      amount: number;
      currency: string;
      message?: string | null;
      createdById?: string;
      status?: string;
    }>;
    /** Brand view only: what this hire costs the brand, calculated by the backend. */
    brandPayment?:
      | (BrandPaymentBreakdown & {
          compensationBasis?: string | null;
          awaitingAgreement?: boolean;
        })
      | null;
  }>;
  /** Brand view only: the commission rate (basis points) a new accept would use now. */
  commissionRateBps?: number;
  invitations?: Array<{
    id: string;
    creatorProfileId: string | null;
    prospectId?: string | null;
    status: string;
    message?: string | null;
    creator?: { id: string; displayName: string } | null;
    prospect?: { id: string; handle: string; displayName: string | null } | null;
    /** Brand view only: how an unclaimed creator is being reached. */
    outreach?: {
      state:
        | "CLAIMED"
        | "CONTACTED"
        | "EMAIL_SENT"
        | "AWAITING_OUTREACH"
        | "EMAIL_UNCONFIRMED";
      reason: "NO_EMAIL" | "EMAIL_FAILED" | null;
      contactedAt: string | null;
    } | null;
  }>;
  myApplication?: {
    id: string;
    status: string;
    proposedRate?: number | null;
    currency?: string;
  } | null;
  myInvitation?: {
    id: string;
    status: string;
    message?: string | null;
  } | null;
  applicationDeadline?: string | Date | null;
  eligibility?: unknown;
  rights?: unknown;
  timing?: unknown;
  updatedAt?: string;
  /** The published brief this draft was duplicated from (it replaces that brief). */
  duplicatedFromId?: string | null;
  /** Set once this brief was paused in favour of an approved replacement. */
  replacedById?: string | null;
  /** Brand view only. */
  duplicatedFrom?: BriefLink | null;
  replacedBy?: BriefLink | null;
  duplicates?: BriefLink[];
};

export async function createBrief(
  input: z.infer<typeof briefSchema>,
  _actorId?: string,
) {
  const parsed = briefSchema.parse(input);
  return api<NestBrief>("/briefs", {
    method: "POST",
    brandId: parsed.brandId,
    body: {
      ...parsed,
      applicationDeadline: parsed.applicationDeadline?.toISOString(),
    },
  });
}

export async function publishBrief(briefId: string, _actorId?: string) {
  return api(`/briefs/${briefId}/publish`, { method: "POST" });
}

export async function closeBrief(briefId: string) {
  return api(`/briefs/${briefId}/close`, { method: "POST" });
}

/** New DRAFT copied from a published brief; the original is not changed. */
export async function duplicateBrief(briefId: string) {
  return api<NestBrief>(`/briefs/${briefId}/duplicate`, { method: "POST" });
}

/** Edit a DRAFT. Only the fields sent change; the backend refuses non-drafts. */
export async function updateBriefDraft(
  briefId: string,
  body: Record<string, unknown> & { expectedUpdatedAt?: string },
) {
  return api<NestBrief>(`/briefs/${briefId}`, { method: "PATCH", body });
}

export type BrandApplication = {
  id: string;
  status: string;
  proposedRate: number | null;
  currency: string;
  createdAt: string;
  creator: {
    id: string;
    displayName: string;
    avatarUrl?: string | null;
    avatarStatus?: string;
  };
  brief: { id: string; title: string; status: string };
  /** What accepting this creator would reserve, calculated by the backend. */
  brandPayment?: ApplicationQuote | null;
};

export async function listBrandApplications(brandId: string) {
  return api<BrandApplication[]>("/briefs/applications", { brandId });
}

export async function listBriefsForBrand(brandId: string) {
  const briefs = await api<NestBrief[]>("/briefs", { brandId });
  return briefs.map((brief) => ({
    ...brief,
    _count: { applications: brief.applicationCount ?? 0 },
  }));
}

export async function listBriefsForPlatform() {
  const briefs = await api<NestBrief[]>("/briefs", { brandId: null });
  return briefs.map((brief) => ({
    ...brief,
    _count: { applications: brief.applicationCount ?? 0 },
  }));
}

export async function listJobsForCreator(_creatorProfileId: string, tab?: string) {
  const query = tab ? `?tab=${encodeURIComponent(tab)}` : "";
  const jobs = await api<Array<NestBrief & { brand: { id: string; name: string } }>>(
    `/jobs${query}`,
  );
  return jobs.map((job) => ({
    ...job,
    brand: job.brand,
    rateAmount: job.rateAmount,
  }));
}

export async function getBrief(id: string, _actorUserId?: string) {
  const brief = await api<NestBrief & { brand: { id: string; name: string } }>(
    `/briefs/${id}`,
  );
  return {
    ...brief,
    applicationDeadline: asDate(brief.applicationDeadline as never),
    applications: (brief.applications ?? []).map((application) => ({
      ...application,
      creator: {
        id: application.creator.id,
        displayName: application.creator.displayName,
        avatarUrl: application.creator.avatarUrl ?? null,
        avatarStatus: application.creator.avatarStatus ?? "PENDING",
        verifiedAt: null as Date | null,
        socialAccounts: [] as Array<{
          channel: string;
          handle: string;
          snapshots: Array<{
            followers: number | null;
            engagementRate: number | null;
            averageViews: number | null;
            source: string;
          }>;
        }>,
        ratePackages: [] as Array<{ price: number; currency: string }>,
      },
      offers: application.offers ?? [],
    })),
    invitations: brief.invitations ?? [],
  };
}

export async function applyToBrief(input: {
  briefId: string;
  creatorProfileId: string;
  proposedRate?: number;
  availabilityNote?: string;
  actorUserId: string;
}) {
  return api(`/jobs/${input.briefId}/apply`, {
    method: "POST",
    body: {
      proposedRate: input.proposedRate,
      availabilityNote: input.availabilityNote,
    },
  });
}

export async function markInvitationViewed(_input: {
  briefId: string;
  creatorProfileId: string;
  actorUserId: string;
}) {
  /* Nest GET /jobs/:id already marks the invite viewed. */
}
