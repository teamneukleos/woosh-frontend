"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { api, ApiError } from "@/lib/api";
import { expectedActionFailure } from "@/lib/action-result";
import { setActiveBrandId } from "@/lib/brand-cookie";
import { getWorkspaceContext } from "@/lib/workspace";
import { createProspect } from "@/domains/creator/prospects";
import { expressInterest, claimProspect } from "@/domains/creator/claim";
import {
  updateCreatorProfile,
} from "@/domains/creator/profile";
import {
  createBrief,
  publishBrief,
  closeBrief,
  applyToBrief,
  getBrief,
  duplicateBrief,
  updateBriefDraft,
} from "@/domains/marketplace/briefs";
import {
  buildDraftUpdate,
  type ComposerValues,
} from "@/domains/marketplace/brief-replacement";
import {
  invitedTargetKeys,
  runInviteBatch,
  type BatchInviteResult,
} from "@/domains/marketplace/batch-invite";
import {
  shortlist,
  decline,
  acceptApplication,
  acceptExpectationFromForm,
} from "@/domains/marketplace/selection";
import { counterOffer, acceptOffer } from "@/domains/commercial/offers";
import { sendMessage } from "@/domains/messaging/threads";
import {
  submitDraft,
  requestRevision,
  approveDeliverable,
} from "@/domains/campaign/deliverables";
import { withdrawEarning } from "@/domains/payments/ledger";
import {
  WITHDRAWAL_UNCONFIRMED,
  withdrawalOutcomeUnknown,
  withdrawalToast,
} from "@/domains/payments/withdrawal";
import {
  approveBrief,
  rejectBrief,
  verifyOrganisation,
  adminSeedProspects,
  renewInviteClaimLink,
  setUserAdmin,
  updateInviteOutreach,
  type OutreachChannel,
  moderateCreatorMedia,
  moderateCreatorProfile,
} from "@/domains/trust/admin";
import {
  listDvaBanks,
  requestBrandDva,
  startWalletTopUp,
} from "@/domains/payments/wallet";
import {
  inviteTeammate,
  inviteToBrief,
  sendVerificationEmail,
  requestVerificationEmail,
  requestPasswordReset,
  resetPassword,
  acceptTeamInvite,
  type BriefInviteDelivery,
} from "@/domains/organisation/invites";
import {
  completeDevOAuth,
  refreshSocialMetrics,
  startSocialOAuth,
} from "@/domains/creator/oauth";
import {
  addPortfolioEmbed,
  addPortfolioUpload,
  deletePortfolioItem,
  reorderPortfolioItems,
  submitCreatorForReview,
  uploadCreatorImage,
  updatePortfolioItem,
  addCampaignContentToPortfolio,
} from "@/domains/creator/media";
import {
  createRatePackage,
  deleteRatePackage,
} from "@/domains/creator/rates";
import { saveCreator, unsaveCreator } from "@/domains/creator/lists";
import {
  logCampaignMetric,
  setDeliverableLive,
  completeDeliverable,
} from "@/domains/analytics";
import type {
  DisputeCategory,
  DisputeResolutionType,
  MembershipRole,
  SocialChannel,
} from "@/lib/enums";
import {
  createBrandForOrganisation,
  updateOrganisationProfile,
} from "@/domains/organisation/brands";
import {
  parseSelectedCategories,
  parseSelectedLanguages,
  CREATOR_CATEGORIES,
} from "@/lib/taxonomy";
import {
  changePassword,
  updateNotificationPreferences,
} from "@/domains/identity/account-settings";
import { replayPaystackWebhook } from "@/domains/payments/webhooks";
import {
  parseCommissionPercent,
  updateCommissionRate,
} from "@/domains/payments/commission";
import { verifyAndSavePayoutAccount } from "@/domains/payments/payout-account";
import {
  createPaymentDispute,
  resolvePaymentDispute,
} from "@/domains/payments/disputes";
import { createCreatorStatement } from "@/domains/payments/documents";
import { markNotificationsRead } from "@/domains/identity/notifications";
import {
  acceptCampaignTerms,
  declineInvitation,
  startDeliverable,
  withdrawApplication,
} from "@/domains/work/lifecycle";

function compactRecord(value: Record<string, unknown>) {
  const next: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (entry === undefined || entry === "" || Number.isNaN(entry)) continue;
    next[key] = entry;
  }
  return Object.keys(next).length ? next : undefined;
}

async function requireUser() {
  const session = await auth();
  if (!session?.user?.id || session.error === "RefreshFailed" || !session.accessToken) {
    throw new Error("Unauthorized");
  }
  return session.user;
}

export async function switchBrandAction(formData: FormData) {
  await requireUser();
  const brandId = String(formData.get("brandId") ?? "");
  if (!brandId) return;
  await api("/workspace/active-brand", {
    method: "POST",
    body: { brandId },
    brandId,
  });
  await setActiveBrandId(brandId);
  revalidatePath("/app", "layout");
}

export async function createProspectAction(formData: FormData) {
  const user = await requireUser();
  await createProspect(
    {
      channel: String(formData.get("channel")) as SocialChannel,
      handle: String(formData.get("handle") ?? ""),
      displayName: String(formData.get("displayName") || "") || undefined,
      categories: parseSelectedCategories(formData),
      followerEstimate: formData.get("followerEstimate")
        ? Number(formData.get("followerEstimate"))
        : undefined,
      locationCountry: String(formData.get("locationCountry") || "") || undefined,
      locationCity: String(formData.get("locationCity") || "") || undefined,
      contactEmail: String(formData.get("contactEmail") || "") || undefined,
    },
    user.id,
  );
  revalidatePath("/app/creators");
  revalidatePath("/admin");
}

export async function expressInterestAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  const brandId =
    String(formData.get("brandId") || "") || ctx?.activeBrandId || "";
  if (!brandId) throw new Error("Select a brand first");

  await expressInterest({
    brandId,
    createdById: user.id!,
    prospectId: String(formData.get("prospectId") || "") || undefined,
    creatorProfileId:
      String(formData.get("creatorProfileId") || "") || undefined,
    message: String(formData.get("message") || "") || undefined,
  });

  revalidatePath("/app/creators");
  const prospectId = String(formData.get("prospectId") || "");
  const creatorProfileId = String(formData.get("creatorProfileId") || "");
  if (prospectId) revalidatePath(`/app/creators/${prospectId}`);
  if (creatorProfileId) revalidatePath(`/app/creators/${creatorProfileId}`);
}

export async function toggleSaveCreatorAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.organisation || ctx.kind === "creator") {
    throw new Error("Brand or agency workspace required");
  }
  const creatorProfileId =
    String(formData.get("creatorProfileId") || "") || undefined;
  const prospectId = String(formData.get("prospectId") || "") || undefined;
  const input = {
    organisationId: ctx.organisation.id,
    brandId: ctx.activeBrandId ?? undefined,
    creatorProfileId,
    prospectId,
    actorUserId: user.id!,
  };
  if (formData.get("saved") === "1") {
    await unsaveCreator(input);
  } else {
    await saveCreator(input);
  }
  revalidatePath("/app/creators");
  revalidatePath(`/app/creators/${creatorProfileId || prospectId}`);
}

export async function claimInviteAction(
  _prev: { ok: boolean; error?: string },
  formData: FormData,
) {
  try {
    const session = await auth();
    const token = String(formData.get("token") ?? "");
    const mode = String(formData.get("mode") ?? "register");

    if (mode === "login" && session?.user?.id) {
      await claimProspect({ token, userId: session.user.id });
    } else {
      await claimProspect({
        token,
        register: {
          name: String(formData.get("name") ?? ""),
          email: String(formData.get("email") ?? ""),
          password: String(formData.get("password") ?? ""),
        },
      });
    }
    return { ok: true };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Claim failed",
    };
  }
}

export async function createBriefAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  const brandId =
    String(formData.get("brandId") || "") || ctx?.activeBrandId || "";
  if (!brandId) throw new Error("No active brand");

  const channels = formData.getAll("channels").map(String) as SocialChannel[];
  const brief = await createBrief(
    {
      brandId,
      title: String(formData.get("title") ?? ""),
      description: String(formData.get("description") ?? ""),
      objective: String(formData.get("objective") || "") || undefined,
      category: String(formData.get("category") || "") || undefined,
      distribution: (String(formData.get("distribution") || "OPEN") as
        | "OPEN"
        | "INVITE_ONLY"
        | "HYBRID"),
      rateMode: (String(formData.get("rateMode") || "FIXED_NON_NEGOTIABLE") as
        | "FIXED_NON_NEGOTIABLE"
        | "FIXED_NEGOTIABLE"
        | "RANGE_NEGOTIABLE"
        | "DELIVERABLE_BASED"
        | "CREATOR_BUNDLE"),
      rateAmount: formData.get("rateAmount")
        ? Number(formData.get("rateAmount"))
        : undefined,
      rateMin: formData.get("rateMin")
        ? Number(formData.get("rateMin"))
        : undefined,
      rateMax: formData.get("rateMax")
        ? Number(formData.get("rateMax"))
        : undefined,
      currency: String(formData.get("currency") || "NGN"),
      channels,
      deliverables: [
        {
          title: String(formData.get("deliverableTitle") || "Primary post"),
          channel: channels[0],
        },
      ],
      eligibility: compactRecord({
        minFollowers: formData.get("minFollowers")
          ? Number(formData.get("minFollowers"))
          : undefined,
        locations: String(formData.get("locations") || "") || undefined,
        languages: String(formData.get("languages") || "") || undefined,
      }),
      rights: compactRecord({
        usage: String(formData.get("rightsUsage") || "") || undefined,
      }),
      timing: compactRecord({
        postingWindow: String(formData.get("postingWindow") || "") || undefined,
        contentDue: String(formData.get("contentDue") || "") || undefined,
      }),
      applicationDeadline: formData.get("applicationDeadline")
        ? new Date(String(formData.get("applicationDeadline")))
        : undefined,
    },
    user.id!,
  );

  if (formData.get("publish") === "1") {
    await publishBrief(brief.id, user.id!);
  }

  redirect(`/app/briefs/${brief.id}`);
}

export async function publishBriefAction(formData: FormData) {
  const user = await requireUser();
  await publishBrief(String(formData.get("briefId")), user.id!);
  revalidatePath("/app/briefs");
}

export async function closeBriefAction(formData: FormData) {
  const user = await requireUser();
  await closeBrief(String(formData.get("briefId")));
  revalidatePath("/app/briefs");
  revalidatePath(`/app/briefs/${String(formData.get("briefId"))}`);
}

/** Published briefs are never edited: copy one into a new draft and open it for editing. */
export async function duplicateBriefAction(formData: FormData) {
  await requireUser();
  const briefId = String(formData.get("briefId") || "");
  let copyId: string;
  try {
    copyId = (await duplicateBrief(briefId)).id;
  } catch (error) {
    const failure = expectedActionFailure(error, "Couldn't duplicate brief");
    if (failure) return failure;
    throw error;
  }
  revalidatePath("/app/briefs");
  revalidatePath(`/app/briefs/${briefId}`);
  redirect(`/app/briefs/${copyId}/edit`);
}

/** Save a DRAFT from the composer, optionally submitting it afterwards. */
export async function updateBriefDraftAction(formData: FormData) {
  const user = await requireUser();
  const briefId = String(formData.get("briefId") || "");
  if (!briefId) throw new Error("Missing brief");
  const field = (name: string) => String(formData.get(name) ?? "");
  const form: ComposerValues = {
    title: field("title"),
    description: field("description"),
    distribution: field("distribution") || "OPEN",
    rateMode: field("rateMode") || "FIXED_NON_NEGOTIABLE",
    rateAmount: field("rateAmount"),
    rateMin: field("rateMin"),
    rateMax: field("rateMax"),
    deliverableTitle: field("deliverableTitle"),
    channels: formData.getAll("channels").map(String),
    category: field("category"),
    minFollowers: field("minFollowers"),
    locations: field("locations"),
    languages: field("languages"),
    applicationDeadline: field("applicationDeadline"),
    postingWindow: field("postingWindow"),
    contentDue: field("contentDue"),
    rightsUsage: field("rightsUsage"),
  };

  const submit = formData.get("publish") === "1";
  if (submit && form.applicationDeadline) {
    const deadline = new Date(`${form.applicationDeadline}T23:59:59.999`);
    if (deadline <= new Date()) {
      return {
        ok: false as const,
        title: "Couldn't submit",
        message: "Set an application deadline in the future before submitting.",
      };
    }
  }

  try {
    // Merge into the stored draft so fields the composer does not show are kept.
    const current = await getBrief(briefId, user.id!);
    const body = buildDraftUpdate(current, form, {
      applicationDeadline: field("initialApplicationDeadline"),
    });
    await updateBriefDraft(briefId, {
      ...body,
      expectedUpdatedAt: field("expectedUpdatedAt") || undefined,
    });
  } catch (error) {
    const failure = expectedActionFailure(error, "Couldn't save draft");
    if (failure) return failure;
    throw error;
  }
  if (submit) {
    try {
      await publishBrief(briefId, user.id!);
    } catch (error) {
      const failure = expectedActionFailure(error, "Saved, but not submitted");
      if (!failure) throw error;
      revalidatePath(`/app/briefs/${briefId}`);
      return {
        ...failure,
        message: `Your changes were saved. ${failure.message} Open the brief to submit it.`,
      };
    }
  }
  revalidatePath("/app/briefs");
  revalidatePath(`/app/briefs/${briefId}`);
  redirect(`/app/briefs/${briefId}`);
}

export async function applyToBriefAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.creatorProfile) throw new Error("Creator profile required");

  await applyToBrief({
    briefId: String(formData.get("briefId")),
    creatorProfileId: ctx.creatorProfile.id,
    proposedRate: formData.get("proposedRate")
      ? Number(formData.get("proposedRate"))
      : undefined,
    availabilityNote:
      String(formData.get("availabilityNote") || "") || undefined,
    actorUserId: user.id!,
  });

  revalidatePath("/app/jobs");
  redirect(`/app/jobs/${formData.get("briefId")}`);
}


export async function pipelineAction(formData: FormData) {
  const user = await requireUser();
  const applicationId = String(formData.get("applicationId"));
  const action = String(formData.get("action"));

  if (action === "shortlist") {
    await shortlist(applicationId, user.id!);
  }

  if (action === "decline") {
    try {
      await decline(applicationId, user.id!);
    } catch (error) {
      if (error instanceof ApiError && error.status === 400) {
        return {
          ok: false as const,
          message: error.message,
        };
      }

      throw error;
    }
  }

  if (action === "accept") {
    try {
      await acceptApplication(
        applicationId,
        user.id!,
        acceptExpectationFromForm(formData),
      );
    } catch (error) {
      const failure = expectedActionFailure(error, "Couldn't accept application");
      if (failure) {
        // Show the current amounts straight away (e.g. after a 409 "amount changed").
        revalidatePath("/app/briefs", "layout");
        return failure;
      }
      throw error;
    }
  }

  revalidatePath("/app/briefs");
  revalidatePath("/app/campaigns");
}


export async function counterOfferAction(formData: FormData) {
  const user = await requireUser();
  await counterOffer({
    applicationId: String(formData.get("applicationId")),
    amount: Number(formData.get("amount")),
    message: String(formData.get("message") || "") || undefined,
    createdById: user.id!,
  });
  revalidatePath("/app/briefs");
  revalidatePath("/app/work");
}

export async function acceptOfferAction(formData: FormData) {
  const user = await requireUser();
  try {
    await acceptOffer({
      offerId: String(formData.get("offerId")),
      actorUserId: user.id!,
    });
  } catch (error) {
    const failure = expectedActionFailure(error, "Couldn't accept offer");
    if (failure) return failure;
    throw error;
  }
  revalidatePath("/app/briefs");
  revalidatePath("/app/jobs");
  revalidatePath("/app/work");
}

export async function declineInvitationAction(formData: FormData) {
  const user = await requireUser();
  await declineInvitation({
    invitationId: String(formData.get("invitationId")),
    actorUserId: user.id!,
    reason: String(formData.get("reason") || "") || undefined,
  });
  revalidatePath("/app/invitations");
  revalidatePath("/app/jobs");
  revalidatePath("/app/work");
}

export async function withdrawApplicationAction(formData: FormData) {
  const user = await requireUser();
  await withdrawApplication({
    applicationId: String(formData.get("applicationId")),
    actorUserId: user.id!,
    reason: String(formData.get("reason") || "") || undefined,
  });
  revalidatePath("/app/applications");
  revalidatePath("/app/jobs");
  revalidatePath("/app/work");
}

export async function acceptCampaignTermsAction(formData: FormData) {
  const user = await requireUser();
  await acceptCampaignTerms({
    campaignId: String(formData.get("campaignId") || ""),
    campaignParticipantId: String(formData.get("campaignParticipantId")),
    actorUserId: user.id!,
  });
  revalidatePath("/app/campaigns");
  revalidatePath("/app/work");
}

export async function startDeliverableAction(formData: FormData) {
  const user = await requireUser();
  await startDeliverable({
    deliverableId: String(formData.get("deliverableId")),
    actorUserId: user.id!,
  });
  revalidatePath("/app/campaigns");
  revalidatePath("/app/work");
}

export async function sendMessageAction(formData: FormData) {
  const user = await requireUser();
  const conversationId = String(formData.get("conversationId"));
  await sendMessage({
    conversationId,
    senderUserId: user.id!,
    body: String(formData.get("body") ?? ""),
  });
  revalidatePath("/app/messages");
}

export async function sendCampaignMessageAction(formData: FormData) {
  const user = await requireUser();
  await sendMessage({
    conversationId: String(formData.get("conversationId")),
    senderUserId: user.id!,
    body: String(formData.get("body") ?? ""),
  });
  revalidatePath(
    `/app/campaigns/${String(formData.get("campaignId") ?? "")}`,
  );
}

export async function submitDraftAction(formData: FormData) {
  const user = await requireUser();
  await submitDraft({
    deliverableId: String(formData.get("deliverableId")),
    draftUrl: String(formData.get("draftUrl") ?? ""),
    notes: String(formData.get("notes") || "") || undefined,
    actorUserId: user.id!,
  });
  revalidatePath("/app/campaigns");
  revalidatePath("/app/work");
}

export async function revisionAction(formData: FormData) {
  const user = await requireUser();
  await requestRevision({
    deliverableId: String(formData.get("deliverableId")),
    reviewNotes: String(formData.get("reviewNotes") ?? ""),
    actorUserId: user.id!,
  });
  revalidatePath("/app/campaigns");
  revalidatePath("/app/work");
}

export async function approveDeliverableAction(formData: FormData) {
  const user = await requireUser();
  await approveDeliverable({
    deliverableId: String(formData.get("deliverableId")),
    actorUserId: user.id!,
    liveUrl: String(formData.get("liveUrl") || "") || undefined,
  });
  revalidatePath("/app/campaigns");
  revalidatePath("/app/earnings");
  revalidatePath("/app/work");
}

export async function walletTopUpAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx || ctx.kind === "creator" || !ctx.activeBrandId) {
    throw new Error("Brand workspace required");
  }
  const amount = Number(formData.get("amount"));
  if (!amount || amount <= 0) throw new Error("Enter a positive amount");

  const result = await startWalletTopUp({
    brandId: ctx.activeBrandId,
    amountMajor: amount,
    actorUserId: user.id!,
    actorEmail: user.email || "billing@woosh.test",
  });

  revalidatePath("/app/payments");
  if (result.mode === "paystack" && result.authorizationUrl) {
    redirect(result.authorizationUrl);
  }
}

export async function createWalletDvaAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx || ctx.kind === "creator" || !ctx.activeBrandId) {
    throw new Error("Brand workspace required");
  }
  const result = await requestBrandDva({
    brandId: ctx.activeBrandId,
    firstName: String(formData.get("firstName") ?? "").trim(),
    lastName: String(formData.get("lastName") ?? "").trim(),
    phone: String(formData.get("phone") ?? "").trim(),
    consent: String(formData.get("consent") ?? "") === "true",
    bvn: String(formData.get("bvn") ?? "").trim() || undefined,
    accountNumber: String(formData.get("accountNumber") ?? "").trim() || undefined,
    bankCode: String(formData.get("bankCode") ?? "").trim() || undefined,
  });
  revalidatePath("/app/payments");
  return result;
}

export async function listDvaBanksAction() {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx || ctx.kind === "creator") {
    throw new Error("Brand workspace required");
  }
  return listDvaBanks(ctx.activeBrandId ?? undefined);
}

export async function updateCreatorProfileAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.creatorProfile) throw new Error("Not a creator");

  await updateCreatorProfile(
    ctx.creatorProfile.id,
    {
      displayName: String(formData.get("displayName") ?? ""),
      bio: String(formData.get("bio") || "") || undefined,
      locationCountry:
        String(formData.get("locationCountry") || "") || undefined,
      locationState:
        String(formData.get("locationState") || "") || undefined,
      locationCity: String(formData.get("locationCity") || "") || undefined,
      websiteUrl: String(formData.get("websiteUrl") || "") || undefined,
      phone: String(formData.get("phone") || "").trim() || null,
      categories: parseSelectedCategories(formData) as never,
      languages: parseSelectedLanguages(formData) as never,
      preferredIndustries: formData
        .getAll("preferredIndustries")
        .map(String)
        .filter(Boolean),
      excludedIndustries: formData
        .getAll("excludedIndustries")
        .map(String)
        .filter(Boolean),
      ageBand: (() => {
        const value = String(formData.get("ageBand") || "").trim();
        if (!value) throw new Error("Age band is required.");
        return value;
      })(),
      gender: (() => {
        const value = String(formData.get("gender") || "").trim();
        if (!value) throw new Error("Gender is required.");
        return value;
      })(),
      ageSearchable: formData.get("ageSearchable") === "on",
      genderSearchable: formData.get("genderSearchable") === "on",
      availabilityNotes:
        String(formData.get("availabilityNotes") || "") || undefined,
    },
    user.id!,
  );

  revalidatePath("/app/settings");
  revalidatePath("/app/profile");
}

export async function uploadCreatorImageAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.creatorProfile) throw new Error("Creator only");
  const file = formData.get("file");
  const kind = String(formData.get("kind")) as "avatar" | "cover";
  if (!(file instanceof File) || !file.size) throw new Error("Choose an image");
  if (!["avatar", "cover"].includes(kind)) throw new Error("Invalid image kind");
  await uploadCreatorImage({
    creatorProfileId: ctx.creatorProfile.id,
    actorUserId: user.id!,
    kind,
    file,
  });
  revalidatePath("/app/profile");
  revalidatePath("/app/creators");
}

export async function addPortfolioItemAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.creatorProfile) throw new Error("Creator only");
  const common = {
    creatorProfileId: ctx.creatorProfile.id,
    actorUserId: user.id!,
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") || "") || undefined,
    channel:
      (String(formData.get("channel") || "") as SocialChannel) || undefined,
    campaignType:
      String(formData.get("campaignType") || "") || undefined,
    brandName: String(formData.get("brandName") || "") || undefined,
    tags: String(formData.get("tags") || "")
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
  };
  const file = formData.get("file");
  const embedUrl = String(formData.get("embedUrl") || "");
  if (file instanceof File && file.size) {
    await addPortfolioUpload({ ...common, file });
  } else if (embedUrl) {
    await addPortfolioEmbed({ ...common, url: embedUrl });
  } else {
    throw new Error("Choose a file or add a social post URL");
  }
  revalidatePath("/app/profile");
}

export async function deletePortfolioItemAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.creatorProfile) throw new Error("Creator only");
  await deletePortfolioItem({
    creatorProfileId: ctx.creatorProfile.id,
    itemId: String(formData.get("itemId")),
    actorUserId: user.id!,
  });
  revalidatePath("/app/profile");
}

export async function updatePortfolioItemAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.creatorProfile) throw new Error("Creator only");
  await updatePortfolioItem({
    creatorProfileId: ctx.creatorProfile.id,
    itemId: String(formData.get("itemId")),
    actorUserId: user.id!,
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") || "") || undefined,
    channel:
      (String(formData.get("channel") || "") as SocialChannel) || undefined,
    campaignType:
      String(formData.get("campaignType") || "") || undefined,
    brandName: String(formData.get("brandName") || "") || undefined,
    tags: String(formData.get("tags") || "")
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
  });
  revalidatePath("/app/profile");
}

export async function addCampaignContentToPortfolioAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.creatorProfile) throw new Error("Creator only");
  await addCampaignContentToPortfolio({
    creatorProfileId: ctx.creatorProfile.id,
    submissionId: String(formData.get("submissionId")),
    actorUserId: user.id!,
    title: String(formData.get("title") || "Campaign content"),
  });
  revalidatePath("/app/profile");
  revalidatePath("/app/campaigns");
  revalidatePath("/app/work");
}

export async function reorderPortfolioItemsAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.creatorProfile) throw new Error("Creator only");
  await reorderPortfolioItems({
    creatorProfileId: ctx.creatorProfile.id,
    orderedIds: String(formData.get("orderedIds") || "")
      .split(",")
      .filter(Boolean),
    actorUserId: user.id!,
  });
  revalidatePath("/app/profile");
}

export async function createRatePackageAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.creatorProfile) throw new Error("Creator only");
  await createRatePackage({
    creatorProfileId: ctx.creatorProfile.id,
    actorUserId: user.id!,
    channel: String(formData.get("channel")) as SocialChannel,
    deliverableType: String(formData.get("deliverableType") ?? ""),
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") || "") || undefined,
    price: Number(formData.get("price")),
    currency: String(formData.get("currency") || "NGN"),
    turnaroundDays: formData.get("turnaroundDays")
      ? Number(formData.get("turnaroundDays"))
      : undefined,
    revisions: formData.get("revisions")
      ? Number(formData.get("revisions"))
      : 1,
    usageRights: String(formData.get("usageRights") || "") || undefined,
  });
  revalidatePath("/app/profile");
}

export async function deleteRatePackageAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.creatorProfile) throw new Error("Creator only");
  await deleteRatePackage({
    creatorProfileId: ctx.creatorProfile.id,
    ratePackageId: String(formData.get("ratePackageId")),
    actorUserId: user.id!,
  });
  revalidatePath("/app/profile");
}

export async function submitCreatorForReviewAction() {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.creatorProfile) throw new Error("Creator only");
  await submitCreatorForReview({
    creatorProfileId: ctx.creatorProfile.id,
    actorUserId: user.id!,
  });
  revalidatePath("/app/profile");
}

export async function refreshSocialMetricsAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.creatorProfile) throw new Error("Creator only");
  await refreshSocialMetrics(String(formData.get("socialAccountId") ?? ""));
  revalidatePath("/app/profile");
}

export async function createClientBrandAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.organisation) throw new Error("Organisation required");
  if (ctx.kind !== "agency" && ctx.kind !== "brand" && ctx.kind !== "admin") {
    throw new Error("Only brand and agency seats can add brands");
  }

  await createBrandForOrganisation(
    {
      organisationId: ctx.organisation.id,
      name: String(formData.get("name") ?? ""),
      industry: String(formData.get("industry") || "") || undefined,
      country: String(formData.get("country") || "NG"),
    },
    user.id!,
  );

  revalidatePath("/app");
  revalidatePath("/app/brands");
  const next = String(formData.get("next") || "/app");
  redirect(next.startsWith("/") ? next : "/app");
}

/** Creators connect channels — redirects to OAuth when configured. */
export async function connectSocialAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.creatorProfile) throw new Error("Not a creator");
  if (!ctx.user.emailVerified || ctx.user.status !== "ACTIVE") {
    throw new Error("Verify your email before connecting social accounts");
  }

  const channel = String(formData.get("channel") || "") as SocialChannel;
  if (!channel) throw new Error("Channel required");

  const result = await startSocialOAuth(channel);
  if (result.authorizeUrl) redirect(result.authorizeUrl);
  revalidatePath("/app/profile");
}

export async function devOAuthCompleteAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.creatorProfile) throw new Error("Not a creator");

  await completeDevOAuth({
    creatorProfileId: ctx.creatorProfile.id,
    channel: String(formData.get("channel")) as SocialChannel,
    handle: String(formData.get("handle") ?? ""),
    followers: formData.get("followers")
      ? Number(formData.get("followers"))
      : undefined,
    actorUserId: user.id!,
  });

  revalidatePath("/app/profile");
  redirect("/app/profile?oauth=success");
}

export async function inviteTeammateAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.organisation) throw new Error("Organisation required");

  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const role = String(formData.get("role") ?? "MANAGER") as MembershipRole;
  const brandId =
    String(formData.get("brandId") ?? "").trim() || ctx.activeBrandId || "";
  if (!email || !email.includes("@")) throw new Error("Valid email required");
  if (!brandId) throw new Error("Select the brand this person can access");

  await inviteTeammate({
    organisationId: ctx.organisation.id,
    email,
    role,
    brandId,
    invitedById: user.id!,
  });

  revalidatePath("/app/team");
  revalidatePath("/app/notifications");
}

export async function inviteToBriefAction(formData: FormData) {
  const user = await requireUser();
  const target = String(formData.get("target") || formData.get("creatorProfileId") || "");
  const prospectId = target.startsWith("prospect:")
    ? target.slice("prospect:".length)
    : String(formData.get("prospectId") || "") || undefined;
  const creatorProfileId = target.startsWith("claimed:")
    ? target.slice("claimed:".length)
    : target.startsWith("prospect:")
      ? undefined
      : target || undefined;
  const invite = await inviteToBrief({
    briefId: String(formData.get("briefId")),
    creatorProfileId,
    prospectId,
    message: String(formData.get("message") || "") || undefined,
    actorUserId: user.id!,
  });
  revalidatePath("/app/briefs");
  revalidatePath(`/app/briefs/${String(formData.get("briefId"))}`);
  revalidatePath("/app/invitations");
  revalidatePath("/app/creators");
  if (prospectId) {
    revalidatePath(`/app/creators/${prospectId}`);
  }
  return inviteDeliveryResult(invite.delivery);
}

/**
 * Invite several creators to one brief. Each one goes through the same single-invite
 * call as inviteToBriefAction, so per-creator invitation, claim-email and admin-outreach
 * behaviour is unchanged. Creators already invited to the brief are skipped (re-inviting
 * would reset their invitation), and one failure never stops the rest.
 */
export async function inviteCreatorsToBriefAction(input: {
  briefId: string;
  targets: string[];
  message?: string;
}): Promise<{ results: BatchInviteResult[] }> {
  const user = await requireUser();
  const briefId = String(input.briefId || "");
  if (!briefId) throw new Error("Missing brief");
  const message = input.message?.trim() || undefined;

  // Current invitations, checked on the server so a stale page can't re-invite anyone.
  const brief = await getBrief(briefId, user.id!);
  const results = await runInviteBatch({
    targets: Array.isArray(input.targets) ? input.targets.map(String) : [],
    alreadyInvited: invitedTargetKeys(brief.invitations ?? []),
    send: (target) =>
      inviteToBrief({
        briefId,
        creatorProfileId: target.kind === "claimed" ? target.id : undefined,
        prospectId: target.kind === "prospect" ? target.id : undefined,
        message,
        actorUserId: user.id!,
      }),
  });

  revalidatePath("/app/briefs");
  revalidatePath(`/app/briefs/${briefId}`);
  revalidatePath("/app/invitations");
  revalidatePath("/app/creators");
  for (const result of results) {
    if (result.key.startsWith("prospect:") && result.outcome !== "failed") {
      revalidatePath(`/app/creators/${result.key.slice("prospect:".length)}`);
    }
  }
  return { results };
}

/** Toast copy that says what actually happened to the invitation. */
function inviteDeliveryResult(delivery: BriefInviteDelivery | undefined) {
  switch (delivery?.channel) {
    case "ADMIN_OUTREACH":
      return {
        ok: true as const,
        title: "Invitation saved",
        message:
          "This creator has no email on file. The Woosh team will contact them and share the claim link. You don't need to reach out.",
      };
    case "EMAIL":
      if (delivery.status === "sent") {
        return {
          ok: true as const,
          title: "Invitation sent",
          message: "We emailed the creator a link to claim their profile and view the brief.",
        };
      }
      return {
        ok: false as const,
        title: "Invitation saved, but the email wasn't sent",
        message:
          delivery.status === "not_configured"
            ? "Email isn't configured on this server, so nothing was sent. The Woosh team can follow up from the outreach queue."
            : "Our email provider didn't accept the message. The Woosh team will follow up from the outreach queue.",
      };
    default:
      return { ok: true as const, title: "Invitation sent" };
  }
}

export async function uploadDraftAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.creatorProfile) throw new Error("Creator only");
  const deliverableId = String(formData.get("deliverableId"));
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Choose a file to upload");
  }

  const body = new FormData();
  body.set("file", file);
  const notes = String(formData.get("notes") || "");
  if (notes) body.set("notes", notes);
  await api(`/deliverables/${deliverableId}/upload`, {
    method: "POST",
    body,
  });

  revalidatePath("/app/campaigns");
  revalidatePath("/app/work");
}

export async function logMetricAction(formData: FormData) {
  const user = await requireUser();
  const campaignId = String(formData.get("campaignId"));
  const optionalNumber = (key: string) => {
    const raw = String(formData.get(key) || "");
    return raw ? Number(raw) : undefined;
  };
  await logCampaignMetric({
    campaignId,
    source: String(formData.get("source") || "manual"),
    postUrl: String(formData.get("postUrl") || "") || undefined,
    reach: optionalNumber("reach"),
    views: optionalNumber("views"),
    impressions: optionalNumber("impressions"),
    engagement: optionalNumber("engagement"),
    creatorProfileId:
      String(formData.get("creatorProfileId") || "") || undefined,
    deliverableId: String(formData.get("deliverableId") || "") || undefined,
    submissionId: String(formData.get("submissionId") || "") || undefined,
    actorUserId: user.id!,
  });
  revalidatePath("/app/analytics");
  revalidatePath("/app/insights");
  revalidatePath("/app/campaigns");
}

export async function setDeliverableLiveAction(formData: FormData) {
  const user = await requireUser();
  await setDeliverableLive({
    deliverableId: String(formData.get("deliverableId")),
    liveUrl: String(formData.get("liveUrl") || "") || undefined,
    actorUserId: user.id!,
  });
  revalidatePath("/app/campaigns");
  revalidatePath("/app/work");
}

export async function completeDeliverableAction(formData: FormData) {
  const user = await requireUser();
  await completeDeliverable({
    deliverableId: String(formData.get("deliverableId")),
    actorUserId: user.id!,
  });
  revalidatePath("/app/campaigns");
  revalidatePath("/app/work");
}

export async function savePayoutAccountAction(formData: FormData) {
  const user = await requireUser();
  await verifyAndSavePayoutAccount({
    actorUserId: user.id!,
    bankCode: String(formData.get("bankCode") ?? ""),
    accountNumber: String(formData.get("accountNumber") ?? ""),
  });

  revalidatePath("/app/profile");
  revalidatePath("/app/earnings");
}

/**
 * The creator withdraws (or retries) one payment after its 72-hour hold. The backend
 * enforces ownership, the hold and every payout safeguard; refusals (for example
 * "still in the 72-hour hold until …") come back as a readable message.
 */
export async function withdrawEarningAction(formData: FormData) {
  await requireUser();
  const obligationId = String(formData.get("obligationId") ?? "").trim();
  if (!obligationId) {
    return { ok: false as const, title: "Couldn't withdraw", message: "Missing payment." };
  }
  let response: Awaited<ReturnType<typeof withdrawEarning>>;
  try {
    response = await withdrawEarning(obligationId);
  } catch (error) {
    const failure = expectedActionFailure(error, "Couldn't withdraw");
    if (failure) {
      revalidatePath("/app/earnings");
      return failure;
    }
    // Unreachable, timed out or 5xx: the transfer may or may not have started. Never
    // claim either; the backend settles it under its reference.
    if (withdrawalOutcomeUnknown(error)) {
      revalidatePath("/app/earnings");
      return WITHDRAWAL_UNCONFIRMED;
    }
    throw error;
  }
  revalidatePath("/app/earnings");
  // The toast reflects what the backend did: processing, already paid or failed.
  return withdrawalToast(response);
}

export async function createPaymentDisputeAction(formData: FormData) {
  const user = await requireUser();
  await createPaymentDispute({
    obligationId: String(formData.get("obligationId")),
    actorUserId: user.id!,
    category: String(formData.get("category")) as DisputeCategory,
    subject: String(formData.get("subject") ?? ""),
    description: String(formData.get("description") ?? ""),
    requestedResolution:
      String(formData.get("requestedResolution") || "") || undefined,
  });
  revalidatePath("/app/earnings");
  revalidatePath("/app/payments");
  revalidatePath("/app/disputes");
  revalidatePath("/app/admin");
}

export async function resolvePaymentDisputeAction(formData: FormData) {
  const user = await requireUser();
  await resolvePaymentDispute({
    disputeId: String(formData.get("disputeId")),
    actorUserId: user.id!,
    resolutionType: String(
      formData.get("resolutionType"),
    ) as DisputeResolutionType,
    resolution: String(formData.get("resolution") ?? ""),
  });
  revalidatePath("/app/disputes");
  revalidatePath("/app/admin");
  revalidatePath("/app/earnings");
  revalidatePath("/app/payments");
}

export async function createCreatorStatementAction(formData: FormData) {
  const user = await requireUser();
  await createCreatorStatement({
    actorUserId: user.id!,
    year: Number(formData.get("year")),
    month: Number(formData.get("month")),
  });
  revalidatePath("/app/earnings");
}

export async function markNotificationsReadAction() {
  const user = await requireUser();
  await markNotificationsRead(user.id!);
  revalidatePath("/app/notifications");
  revalidatePath("/app", "layout");
}

function appPath(raw: string) {
  const href = raw.trim();
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  return "/app/notifications";
}

export async function openNotificationAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "").trim();
  if (id) await markNotificationsRead(user.id!, [id]);
  revalidatePath("/app/notifications");
  revalidatePath("/app", "layout");
  redirect(appPath(String(formData.get("href") ?? "")));
}

export async function updateNotificationPreferencesAction(formData: FormData) {
  const user = await requireUser();
  await updateNotificationPreferences({
    userId: user.id!,
    emailNotifications: formData.get("emailNotifications") === "on",
    weeklyDigest: formData.get("weeklyDigest") === "on",
  });
  revalidatePath("/app/settings");
}

export async function changePasswordAction(formData: FormData) {
  const user = await requireUser();
  const newPassword = String(formData.get("newPassword") ?? "");
  if (newPassword !== String(formData.get("confirmPassword") ?? "")) {
    throw new Error("New passwords do not match");
  }
  await changePassword(user.id!, {
    currentPassword: String(formData.get("currentPassword") ?? ""),
    newPassword,
  });
}

export async function replayPaystackWebhookAction(formData: FormData) {
  const user = await requireUser();
  await replayPaystackWebhook(String(formData.get("eventId") ?? ""), user.id!);
  revalidatePath("/app/admin");
}

/**
 * Platform admin: sets the global Woosh commission for hires accepted from now on.
 * The backend enforces admin access and validation; this only pre-checks the input.
 */
export async function updateCommissionRateAction(formData: FormData) {
  await requireUser();
  const ratePercent = parseCommissionPercent(formData.get("ratePercent"));
  if (ratePercent === null) {
    return {
      ok: false as const,
      title: "Couldn't save the rate",
      message: "Enter a percentage from 0 to 100 with at most two decimal places.",
    };
  }
  try {
    await updateCommissionRate(ratePercent);
  } catch (error) {
    const failure = expectedActionFailure(error, "Couldn't save the rate");
    if (failure) return failure;
    throw error;
  }
  revalidatePath("/app/admin");
  revalidatePath("/app/admin/commission");
}

export async function requestPasswordResetAction(
  _previous: { ok: boolean; message?: string },
  formData: FormData,
) {
  await requestPasswordReset(String(formData.get("email") ?? ""));
  return {
    ok: true,
    message: "If that account exists, a reset link is on its way.",
  };
}

export async function resetPasswordAction(
  _previous: { ok: boolean; message?: string },
  formData: FormData,
) {
  const password = String(formData.get("password") ?? "");
  if (password.length < 8 || password.length > 128) {
    return { ok: false, message: "Use a password between 8 and 128 characters." };
  }
  try {
    await resetPassword({
      email: String(formData.get("email") ?? "").trim().toLowerCase(),
      token: String(formData.get("token") ?? ""),
      newPassword: password,
    });
  } catch {
    return { ok: false, message: "This reset link is invalid or has expired." };
  }
  redirect("/login?reset=done");
}

export async function requestVerificationAction(
  _previous: { ok: boolean; message?: string },
  formData: FormData,
) {
  await requestVerificationEmail(String(formData.get("email") ?? ""));
  return {
    ok: true,
    message: "If the account still needs verification, a fresh link is on its way.",
  };
}

export async function resendVerificationAction() {
  const user = await requireUser();
  await sendVerificationEmail(user.id!);
}

export async function acceptInviteOnRegisterAction(token: string, userId: string) {
  await acceptTeamInvite({ token, userId });
}

export async function adminRejectBriefAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.user.isPlatformAdmin) throw new Error("Admin only");
  await rejectBrief(
    String(formData.get("briefId")),
    user.id!,
    String(formData.get("reason") || "") || undefined,
  );
  revalidatePath("/app/admin");
}

const OUTREACH_CHANNELS: OutreachChannel[] = ["INSTAGRAM_DM", "TEXT", "EMAIL", "OTHER"];

/** Admin confirms (or undoes) that they manually contacted an unclaimed creator. */
export async function adminUpdateInviteOutreachAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.user.isPlatformAdmin) throw new Error("Admin only");
  const contacted = formData.get("contacted") === "1";
  const channel = String(formData.get("channel") || "") as OutreachChannel;
  if (contacted && !OUTREACH_CHANNELS.includes(channel)) {
    return { ok: false as const, message: "Choose how you contacted the creator." };
  }
  try {
    await updateInviteOutreach(String(formData.get("invitationId")), {
      contacted,
      ...(contacted ? { channel } : {}),
      note: String(formData.get("note") || "").trim() || undefined,
    });
  } catch (error) {
    return {
      ok: false as const,
      message: error instanceof Error ? error.message : "Couldn't update outreach.",
    };
  }
  revalidatePath("/app/admin");
}

export async function adminRenewClaimLinkAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.user.isPlatformAdmin) throw new Error("Admin only");
  try {
    await renewInviteClaimLink(String(formData.get("invitationId")));
  } catch (error) {
    return {
      ok: false as const,
      message: error instanceof Error ? error.message : "Couldn't create a claim link.",
    };
  }
  revalidatePath("/app/admin");
}

export async function adminVerifyOrgAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.user.isPlatformAdmin) throw new Error("Admin only");
  await verifyOrganisation(
    String(formData.get("organisationId")),
    user.id!,
    formData.get("verified") === "1",
  );
  revalidatePath("/app/admin");
}

export async function adminModerateCreatorAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.user.isPlatformAdmin) throw new Error("Admin only");
  await moderateCreatorProfile({
    creatorProfileId: String(formData.get("creatorProfileId")),
    actorId: user.id!,
    approve: formData.get("approve") === "1",
    reason: String(formData.get("reason") || "") || undefined,
  });
  revalidatePath("/app/admin");
  revalidatePath("/app/creators");
}

export async function adminModerateCreatorMediaAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.user.isPlatformAdmin) throw new Error("Admin only");
  await moderateCreatorMedia({
    itemId: String(formData.get("itemId")),
    actorId: user.id!,
    approve: formData.get("approve") === "1",
    reason: String(formData.get("reason") || "") || undefined,
  });
  revalidatePath("/app/admin");
  revalidatePath("/app/profile");
}

export async function updateOrgAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.organisation) throw new Error("Organisation required");

  await updateOrganisationProfile(
    ctx.organisation.id,
    {
      publicName: String(formData.get("publicName") || "") || undefined,
      website: String(formData.get("website") || "") || undefined,
      industry: String(formData.get("industry") || "") || undefined,
    },
    user.id!,
  );
  revalidatePath("/app/settings");
}

export async function adminApproveBriefAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.user.isPlatformAdmin) throw new Error("Admin only");
  await approveBrief(String(formData.get("briefId")), user.id!);
  revalidatePath("/admin");
  revalidatePath("/app/admin");
}

export async function adminSeedAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.user.isPlatformAdmin) throw new Error("Admin only");

  const raw = String(formData.get("rows") ?? "");
  const allowedChannels = new Set(["INSTAGRAM", "TIKTOK", "YOUTUBE"]);
  const rows = raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [channel, handle, displayName, categories, followers] =
        line.split("|").map((s) => s.trim());
      const cats = (categories ? categories.split(/[;,]/) : [])
        .map((s) => s.trim())
        .filter((c) =>
          (CREATOR_CATEGORIES as readonly string[]).includes(c),
        );
      const estimate = followers ? Number(followers) : undefined;
      return {
        channel: (allowedChannels.has(channel) ? channel : "INSTAGRAM") as SocialChannel,
        handle: handle || "",
        displayName: displayName || undefined,
        categories: cats,
        followerEstimate:
          estimate && Number.isFinite(estimate) && estimate >= 1
            ? estimate
            : undefined,
        locationCountry: "NG",
      };
    })
    .filter((row) => row.handle);

  await adminSeedProspects(rows, user.id!);
  revalidatePath("/admin");
  revalidatePath("/app/admin");
  revalidatePath("/app/creators");
}

export async function adminSetAdminAction(formData: FormData) {
  const user = await requireUser();
  const ctx = await getWorkspaceContext(user.id!);
  if (!ctx?.user.isPlatformAdmin) throw new Error("Admin only");
  await setUserAdmin(
    String(formData.get("userId")),
    formData.get("isAdmin") === "1",
    user.id!,
  );
  revalidatePath("/admin");
  revalidatePath("/app/admin");
}
