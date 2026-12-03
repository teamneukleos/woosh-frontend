import { renderToStaticMarkup } from "react-dom/server";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/nest";

const mocks = vi.hoisted(() => ({
  getBrief: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

vi.mock("next/navigation", () => ({
  notFound: mocks.notFound,
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  }),
}));
vi.mock("@/lib/auth", () => ({
  auth: vi.fn(async () => ({ user: { id: "user_1" } })),
}));
vi.mock("@/lib/workspace", () => ({
  getWorkspaceContext: vi.fn(async () => ({
    creatorProfile: { id: "creator_1", marketplaceStatus: "PUBLISHED" },
  })),
}));
vi.mock("@/domains/marketplace/briefs", () => ({
  getBrief: mocks.getBrief,
  markInvitationViewed: vi.fn(async () => undefined),
}));
vi.mock("@/app/actions", () => ({
  acceptOfferAction: vi.fn(),
  applyToBriefAction: vi.fn(),
  counterOfferAction: vi.fn(),
  declineInvitationAction: vi.fn(),
  withdrawApplicationAction: vi.fn(),
}));
vi.mock("@/components/ui/action-form", () => ({
  ActionForm: ({ children }: { children: unknown }) => children,
}));

import JobDetailPage from "./page";

const params = Promise.resolve({ id: "cmx3b3rqc00059h2f9ay7y1ku" });

describe("job detail page", () => {
  beforeEach(() => {
    mocks.getBrief.mockReset();
  });

  // An invite to a brief still in moderation: the API refuses the creator with 403.
  for (const status of [403, 404]) {
    it(`shows an unavailable state instead of crashing on API ${status}`, async () => {
      mocks.getBrief.mockImplementation(async () => {
        throw new ApiError(status, "You cannot view this brief.");
      });
      const html = renderToStaticMarkup(
        (await JobDetailPage({ params })) as ReactElement,
      );
      expect(html).toContain("This brief isn’t available");
      expect(html).toContain('href="/app/jobs"');
      expect(mocks.notFound).not.toHaveBeenCalled();
    });
  }

  it("still surfaces unexpected API failures to the error boundary", async () => {
    mocks.getBrief.mockImplementation(async () => {
      throw new ApiError(500, "Server error");
    });
    await expect(JobDetailPage({ params })).rejects.toThrow("Server error");
  });

  it("renders a viewable brief as before", async () => {
    mocks.getBrief.mockResolvedValue({
      id: "brief_1",
      title: "Martell Detty December",
      description: "Two reels.",
      objective: null,
      status: "OPEN",
      rateMode: "FIXED_NEGOTIABLE",
      rateMin: 100000,
      rateMax: null,
      currency: "NGN",
      channels: ["INSTAGRAM"],
      category: "Drinks",
      eligibility: null,
      timing: null,
      rights: null,
      deliverables: [{ title: "Reel", channel: "INSTAGRAM" }],
      applicationDeadline: new Date("2026-12-24T00:00:00Z"),
      brand: { id: "brand_1", name: "Martino" },
      applications: [],
      invitations: [
        { id: "inv_1", creatorProfileId: "creator_1", status: "SENT", message: null },
      ],
    });
    const html = renderToStaticMarkup(
      (await JobDetailPage({ params })) as ReactElement,
    );
    expect(html).toContain("Martell Detty December");
    expect(html).toContain("Apply for this brief");
    expect(html).toContain("Decline invitation");
  });

  it("shows the creator's offer as paid in full, with no platform fee", async () => {
    mocks.getBrief.mockResolvedValue({
      id: "brief_1",
      title: "Martell Detty December",
      description: "Two reels.",
      objective: null,
      status: "OPEN",
      rateMode: "FIXED_NEGOTIABLE",
      rateMin: 100000,
      rateMax: null,
      currency: "NGN",
      channels: ["INSTAGRAM"],
      category: "Drinks",
      eligibility: null,
      timing: null,
      rights: null,
      deliverables: [{ title: "Reel", channel: "INSTAGRAM" }],
      applicationDeadline: new Date("2026-12-24T00:00:00Z"),
      brand: { id: "brand_1", name: "Martino" },
      applications: [
        {
          id: "app_1",
          creatorProfileId: "creator_1",
          status: "APPLIED",
          proposedRate: 100000,
          currency: "NGN",
          offers: [
            {
              id: "offer_1",
              amount: 120000,
              currency: "NGN",
              status: "OPEN",
              createdById: "brand_user",
            },
          ],
        },
      ],
      invitations: [],
    });
    const html = renderToStaticMarkup(
      (await JobDetailPage({ params })) as ReactElement,
    );
    expect(html).toContain("120,000");
    expect(html).toContain("If agreed, this is paid to you in full.");
    expect(html.toLowerCase()).not.toContain("platform fee");
    expect(html.toLowerCase()).not.toContain("estimated creator net");
    expect(html).not.toContain("Woosh platform fee");
  });
});
