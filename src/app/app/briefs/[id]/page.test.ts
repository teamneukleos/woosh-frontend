import { createElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getBrief: vi.fn(),
  getWalletBalance: vi.fn(),
  kind: "brand" as "brand" | "creator",
}));

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  }),
}));
vi.mock("@/lib/auth", () => ({
  auth: vi.fn(async () => ({ user: { id: "owner_1" } })),
}));
vi.mock("@/lib/workspace", () => ({
  getWorkspaceContext: vi.fn(async () => ({
    kind: mocks.kind,
    user: { isPlatformAdmin: false },
  })),
}));
vi.mock("@/domains/marketplace/briefs", () => ({ getBrief: mocks.getBrief }));
vi.mock("@/domains/payments/wallet", () => ({
  getWalletBalance: mocks.getWalletBalance,
}));
vi.mock("@/app/actions", () => ({
  acceptOfferAction: vi.fn(),
  counterOfferAction: vi.fn(),
  pipelineAction: vi.fn(),
  publishBriefAction: vi.fn(),
  closeBriefAction: vi.fn(),
  duplicateBriefAction: vi.fn(),
}));
vi.mock("@/components/briefs/brief-invite-panel", () => ({
  BriefInvitePanel: () => null,
}));
// Renders the confirmation text so the test can see what Accept asks before committing.
vi.mock("@/components/ui/action-form", () => ({
  ActionForm: ({
    children,
    confirmMessage,
  }: {
    children: ReactNode;
    confirmMessage?: string;
  }) =>
    createElement(
      "form",
      confirmMessage ? { "data-confirm": confirmMessage } : null,
      children,
    ),
}));

import BriefDetailPage from "./page";

const params = Promise.resolve({ id: "brief_1" });

function brief(applications: unknown[], extra: Record<string, unknown> = {}) {
  return {
    id: "brief_1",
    title: "Detty December",
    description: "Two reels for the season.",
    status: "OPEN",
    distribution: "OPEN",
    rateMode: "FIXED",
    rateAmount: 100000,
    currency: "NGN",
    channels: [],
    brand: { id: "brand_1", name: "Martell" },
    duplicatedFromId: null,
    replacedById: null,
    invitations: [],
    applications,
    ...extra,
  };
}

function application(id: string, status: string, brandPayment: unknown) {
  return {
    id,
    creatorProfileId: `creator_${id}`,
    status,
    proposedRate: null,
    currency: "NGN",
    creator: {
      id: `creator_${id}`,
      displayName: `Creator ${id}`,
      avatarUrl: null,
      avatarStatus: "PENDING",
      verifiedAt: null,
      socialAccounts: [],
      ratePackages: [],
    },
    offers: [],
    brandPayment,
  };
}

const quote = {
  basis: "quote",
  currency: "NGN",
  creatorCompensation: 100000,
  commission: 10000,
  commissionRateBps: 1000,
  total: 110000,
  compensationBasis: "brief_rate",
  awaitingAgreement: false,
};

async function render() {
  return renderToStaticMarkup(
    (await BriefDetailPage({ params })) as ReactElement,
  );
}

describe("brand brief page payment breakdown", () => {
  beforeEach(() => {
    mocks.kind = "brand";
    mocks.getBrief.mockReset();
    mocks.getWalletBalance.mockReset();
    mocks.getWalletBalance.mockResolvedValue({ balance: 500000, currency: "NGN" });
  });

  it("shows the backend breakdown and asks to confirm the exact total before accepting", async () => {
    mocks.getBrief.mockResolvedValue(
      brief([application("a", "APPLIED", quote)], { commissionRateBps: 1000 }),
    );
    const html = await render();

    expect(html).toContain("Woosh platform fee (10%)");
    expect(html).toContain("Creator compensation");
    expect(html).toContain("Total payable");
    expect(html).toContain("₦110,000");
    expect(html).toContain("reserves their compensation plus Woosh");
    expect(html).toContain("Brief rate. Reserved from the brand wallet when you accept.");
    expect(html).toContain("is added on top once you accept.");
    expect(html).toContain(
      'data-confirm="Accept this creator and reserve ₦110,000 from the brand wallet? That is ₦100,000 creator compensation plus ₦10,000 Woosh platform fee (10%)."',
    );
    expect(html).toContain("Reserved from the brand wallet when you accept.");
    expect(html).toContain('name="expectedTotal" value="110000"');
    expect(html).toContain('name="expectedCommissionRateBps" value="1000"');
  });

  it("warns when the wallet cannot cover the total", async () => {
    mocks.getWalletBalance.mockResolvedValue({ balance: 105000, currency: "NGN" });
    mocks.getBrief.mockResolvedValue(brief([application("a", "APPLIED", quote)]));
    const html = await render();
    expect(html).toContain("The wallet holds");
    expect(html).toContain("₦105,000");
    expect(html).toContain('href="/app/payments"');
  });

  it("still renders when the member cannot read the wallet", async () => {
    mocks.getWalletBalance.mockRejectedValue(new Error("403"));
    mocks.getBrief.mockResolvedValue(brief([application("a", "APPLIED", quote)]));
    const html = await render();
    expect(html).toContain("Total payable");
    expect(html).not.toContain("The wallet holds");
  });

  it("does not offer a confirmation while the offer awaits the creator", async () => {
    mocks.getBrief.mockResolvedValue(
      brief([
        application("a", "APPLIED", {
          ...quote,
          compensationBasis: "pending_offer",
          awaitingAgreement: true,
        }),
      ]),
    );
    const html = await render();
    // Not agreed yet: the policy is explained, but no total is presented.
    expect(html).toContain("is not agreed yet.");
    expect(html).toContain("(10% today) is added on top");
    expect(html).not.toContain("Total payable");
    expect(html).not.toContain("₦110,000");
    expect(html).not.toContain("data-confirm=\"Accept this creator");
    expect(html).not.toContain('name="expectedTotal"');
  });

  it("shows what an accepted hire reserved", async () => {
    mocks.getBrief.mockResolvedValue(
      brief([
        application("a", "ACCEPTED", {
          basis: "reserved",
          currency: "NGN",
          creatorCompensation: 100000,
          commission: 0,
          commissionRateBps: 0,
          total: 100000,
        }),
      ]),
    );
    const html = await render();
    expect(html).toContain("Reserved from wallet");
    expect(html).toContain("Woosh platform fee (0%)");
  });

  it("renders nothing about commission when no breakdown is provided", async () => {
    mocks.getBrief.mockResolvedValue(brief([application("a", "APPLIED", undefined)]));
    const html = await render();
    expect(html).not.toContain("Woosh platform fee");
    expect(html).not.toContain("data-confirm=\"Accept");
  });

  describe("brief management actions", () => {
    const actionButtons = (html: string) => ({
      duplicate: /<button[^>]*class="([^"]*)"[^>]*>(?:(?!<\/button>).)*Duplicate brief<\/button>/.exec(html)?.[1] ?? null,
      close: /<button[^>]*class="([^"]*)"[^>]*>(?:(?!<\/button>).)*Close brief<\/button>/.exec(html)?.[1] ?? null,
    });

    it("shows Duplicate and Close as real buttons on a live brief, keeping the close confirmation", async () => {
      mocks.getBrief.mockResolvedValue(brief([], { status: "OPEN" }));
      const html = await render();
      const { duplicate, close } = actionButtons(html);
      expect(duplicate).toContain("border");
      expect(duplicate).toContain("h-10");
      expect(close).toContain("border-[var(--danger)]/25");
      expect(close).toContain("h-10");
      expect(html).toContain(
        'data-confirm="Are you sure you want to close this brief? Creators will no longer be able to apply."',
      );
      expect(html.match(/name="briefId" value="brief_1"/g)).toHaveLength(2);
    });

    it("keeps each action's own visibility rule", async () => {
      mocks.getBrief.mockResolvedValue(brief([], { status: "CLOSED" }));
      let html = await render();
      expect(actionButtons(html)).toMatchObject({ close: null });
      expect(actionButtons(html).duplicate).not.toBeNull();

      mocks.getBrief.mockResolvedValue(brief([], { status: "DRAFT" }));
      html = await render();
      expect(actionButtons(html)).toEqual({ duplicate: null, close: null });
    });

    it("hides both from people who cannot manage the brief", async () => {
      mocks.kind = "creator";
      mocks.getBrief.mockResolvedValue(brief([], { status: "OPEN" }));
      const html = await render();
      expect(actionButtons(html)).toEqual({ duplicate: null, close: null });
    });
  });
});
