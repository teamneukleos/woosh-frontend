import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/actions", () => ({
  createBriefAction: vi.fn(),
  updateBriefDraftAction: vi.fn(),
}));
vi.mock("@/components/ui/action-form", () => ({
  ActionForm: ({ children }: { children: ReactNode }) =>
    createElement("form", null, children),
}));

import { BriefComposer } from "./brief-composer";

const render = (commissionRateBps: number | null) =>
  renderToStaticMarkup(
    createElement(BriefComposer, { brandId: "brand_1", commissionRateBps }),
  );

describe("brief composer platform fee disclosure", () => {
  it("discloses the configured fee on the commercial and review steps", () => {
    const html = render(1500);
    const matches = html.match(/a platform fee of 15% on the creator compensation/g);
    expect(matches).toHaveLength(2);
    expect(html).toContain("not on your campaign budget");
    // Existing fields are untouched.
    expect(html).toContain('name="rateAmount"');
    expect(html).toContain('name="rateMode"');
  });

  it("states 0% plainly when no fee is configured", () => {
    expect(render(0)).toContain("The current platform fee is 0%.");
  });
});
