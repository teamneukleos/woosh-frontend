import { describe, expect, it } from "vitest";
import {
  buildDraftUpdate,
  canClose,
  canDuplicate,
  composerInitialValues,
  replacementView,
  type ComposerValues,
} from "./brief-replacement";

const stored = {
  title: "Lagos launch reels",
  description: "Three reels.\n\nShow it in daily use.",
  distribution: "HYBRID",
  rateMode: "RANGE_NEGOTIABLE",
  rateAmount: null,
  rateMin: 100_000,
  rateMax: 180_000,
  channels: ["INSTAGRAM", "TIKTOK"],
  category: "Beauty",
  deliverables: [
    { title: "Reel", channel: "INSTAGRAM", requirements: { length: "30s" } },
    { title: "TikTok", channel: "TIKTOK", dueAt: "2026-12-20" },
  ],
  eligibility: { minFollowers: 10_000, locations: "Lagos", audience: "18-34" },
  rights: { usage: "Organic 30 days", exclusivity: "Category, 60 days" },
  timing: { postingWindow: "1–15 Dec", contentDue: "10 Dec", kickoff: "1 Dec" },
  applicationDeadline: "2026-12-12T22:59:59.999Z",
};

describe("buildDraftUpdate", () => {
  it("is a no-op for an untouched form: every stored value survives", () => {
    const form = composerInitialValues(stored);
    const body = buildDraftUpdate(stored, form, form);
    expect(body).toEqual({
      title: stored.title,
      description: stored.description,
      distribution: "HYBRID",
      rateMode: "RANGE_NEGOTIABLE",
      rateAmount: null,
      rateMin: 100_000,
      rateMax: 180_000,
      channels: ["INSTAGRAM", "TIKTOK"],
      category: "Beauty",
      deliverables: stored.deliverables,
      eligibility: stored.eligibility,
      timing: stored.timing,
      rights: stored.rights,
    });
    // An unchanged deadline is not re-sent (avoids any time-zone drift).
    expect(body).not.toHaveProperty("applicationDeadline");
  });

  it("keeps extra deliverables, deliverable details and unknown JSON keys", () => {
    const form: ComposerValues = {
      ...composerInitialValues(stored),
      deliverableTitle: "Hero reel",
      channels: ["TIKTOK"],
      rightsUsage: "Organic 60 days",
      postingWindow: "",
      locations: "",
    };
    const body = buildDraftUpdate(stored, form);
    expect(body.deliverables).toEqual([
      { title: "Hero reel", channel: "TIKTOK", requirements: { length: "30s" } },
      { title: "TikTok", channel: "TIKTOK", dueAt: "2026-12-20" },
    ]);
    expect(body.rights).toEqual({ usage: "Organic 60 days", exclusivity: "Category, 60 days" });
    // Cleared composer fields drop only their own key.
    expect(body.timing).toEqual({ contentDue: "10 Dec", kickoff: "1 Dec" });
    expect(body.eligibility).toEqual({ minFollowers: 10_000, audience: "18-34" });
  });

  it("never sends fields the composer does not show", () => {
    const body = buildDraftUpdate(stored, composerInitialValues(stored));
    for (const hidden of [
      "objective",
      "currency",
      "maxCreators",
      "screeningQuestions",
      "internalReference",
      "brandId",
      "status",
      "duplicatedFromId",
    ]) {
      expect(body).not.toHaveProperty(hidden);
    }
  });

  it("clears the rate fields the chosen rate mode hides", () => {
    const fixed = buildDraftUpdate(stored, {
      ...composerInitialValues(stored),
      rateMode: "FIXED_NEGOTIABLE",
      rateAmount: "150000",
    });
    expect(fixed).toMatchObject({ rateAmount: 150_000, rateMin: null, rateMax: null });

    const range = buildDraftUpdate(stored, {
      ...composerInitialValues(stored),
      rateAmount: "150000",
      rateMin: "1",
      rateMax: "2",
    });
    expect(range).toMatchObject({ rateAmount: null, rateMin: 1, rateMax: 2 });
  });

  it("sends a changed or cleared deadline and an empty JSON field as null", () => {
    const initial = composerInitialValues(stored);
    expect(
      buildDraftUpdate(stored, { ...initial, applicationDeadline: "2027-01-31" }, initial),
    ).toMatchObject({ applicationDeadline: "2027-01-31" });
    expect(
      buildDraftUpdate(stored, { ...initial, applicationDeadline: "" }, initial),
    ).toMatchObject({ applicationDeadline: null });
    expect(
      buildDraftUpdate({ rights: { usage: "x" } }, { ...initial, rightsUsage: "" }).rights,
    ).toBeNull();
  });

  it("starts a deliverables list when the draft had none", () => {
    expect(
      buildDraftUpdate({}, { ...composerInitialValues(stored), deliverableTitle: "Feed post" })
        .deliverables,
    ).toEqual([{ title: "Feed post", channel: "INSTAGRAM" }]);
    // An empty title leaves the stored deliverables untouched.
    expect(
      buildDraftUpdate(stored, { ...composerInitialValues(stored), deliverableTitle: " " }),
    ).not.toHaveProperty("deliverables");
  });
});

describe("replacementView", () => {
  const original = { id: "b_orig", title: "Original", status: "OPEN" };
  const brief = (over: Record<string, unknown>) => ({ id: "b_new", status: "DRAFT", ...over });

  it("describes a replacement through its lifecycle", () => {
    expect(replacementView(brief({ duplicatedFrom: original })).kind).toBe("replacement_draft");
    expect(
      replacementView(brief({ status: "PENDING_MODERATION", duplicatedFrom: original })).kind,
    ).toBe("replacement_pending");
    expect(replacementView(brief({ status: "CANCELLED", duplicatedFrom: original })).kind).toBe(
      "replacement_rejected",
    );
    expect(replacementView(brief({ status: "OPEN", duplicatedFrom: original }))).toEqual({
      kind: "replacement_live",
      original,
    });
  });

  it("never reports a replacement as live before it is approved", () => {
    for (const status of ["DRAFT", "PENDING_MODERATION", "CANCELLED"]) {
      expect(replacementView(brief({ status, duplicatedFrom: original })).kind).not.toBe(
        "replacement_live",
      );
    }
  });

  it("marks a replaced original and an original with replacements in progress", () => {
    const replacement = { id: "b_new", title: "New", status: "OPEN" };
    expect(
      replacementView({ id: "b_orig", status: "PAUSED", replacedById: "b_new", replacedBy: replacement }),
    ).toEqual({ kind: "original_replaced", replacement });
    expect(
      replacementView({
        id: "b_orig",
        status: "OPEN",
        duplicates: [
          { id: "d1", title: "Draft", status: "DRAFT" },
          { id: "d2", title: "Rejected", status: "CANCELLED" },
        ],
      }),
    ).toEqual({
      kind: "original_has_pending",
      replacements: [{ id: "d1", title: "Draft", status: "DRAFT" }],
    });
    expect(replacementView({ id: "b_plain", status: "OPEN" }).kind).toBe("none");
  });
});

describe("canDuplicate / canClose", () => {
  it("matches the backend's duplicable statuses, plus a rejected replacement", () => {
    for (const status of ["OPEN", "SELECTING", "PAUSED", "CLOSED"]) {
      expect(canDuplicate({ status })).toBe(true);
    }
    for (const status of ["DRAFT", "PENDING_MODERATION", "CANCELLED"]) {
      expect(canDuplicate({ status })).toBe(false);
    }
    expect(canDuplicate({ status: "CANCELLED", duplicatedFromId: "b_orig" })).toBe(true);
    expect(canDuplicate({ status: "DRAFT", duplicatedFromId: "b_orig" })).toBe(false);
  });

  it("lets live briefs and paused originals be closed", () => {
    expect(["OPEN", "SELECTING", "PAUSED"].every(canClose)).toBe(true);
    expect(["DRAFT", "PENDING_MODERATION", "CLOSED", "CANCELLED"].some(canClose)).toBe(false);
  });
});
