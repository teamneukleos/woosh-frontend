import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// ActionForm needs the toast provider and router; the button states are what is tested here.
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

import {
  ApplicationDecisionActions,
  canDecideApplication,
} from "./application-decision-actions";

function buttons(status: string) {
  const html = renderToStaticMarkup(
    createElement(ApplicationDecisionActions, {
      applicationId: "app_1",
      status,
      action: vi.fn(),
    }),
  );
  return Object.fromEntries(
    [...html.matchAll(/<button([^>]*)>([a-z]+)<\/button>/g)].map((m) => [
      m[2],
      /\sdisabled=""/.test(m[1]) ? "disabled" : "enabled",
    ]),
  );
}

describe("brand application decision buttons", () => {
  it("allows accept and decline only while the application is undecided", () => {
    expect(buttons("APPLIED")).toEqual({
      shortlist: "enabled",
      decline: "enabled",
      accept: "enabled",
    });
    expect(buttons("SHORTLISTED")).toMatchObject({
      decline: "enabled",
      accept: "enabled",
    });
  });

  it.each(["ACCEPTED", "DECLINED", "WITHDRAWN"])(
    "disables accept and decline for a saved %s application",
    (status) => {
      expect(buttons(status)).toMatchObject({
        decline: "disabled",
        accept: "disabled",
      });
    },
  );

  it("mirrors the backend transition rule", () => {
    expect(canDecideApplication("APPLIED")).toBe(true);
    expect(canDecideApplication("SHORTLISTED")).toBe(true);
    for (const status of ["ACCEPTED", "DECLINED", "WITHDRAWN"]) {
      expect(canDecideApplication(status)).toBe(false);
    }
  });

  it("asks the brand to confirm the reserved total before accepting, and only then", () => {
    const html = renderToStaticMarkup(
      createElement(ApplicationDecisionActions, {
        applicationId: "app_1",
        status: "APPLIED",
        action: vi.fn(),
        acceptConfirmMessage: "Reserve ₦110,000?",
      }),
    );
    const forms = [...html.matchAll(/<form([^>]*)>.*?name="action" value="([a-z]+)"/g)];
    expect(
      Object.fromEntries(forms.map((m) => [m[2], /data-confirm="([^"]*)"/.exec(m[1])?.[1] ?? null])),
    ).toEqual({ shortlist: null, decline: null, accept: "Reserve ₦110,000?" });
  });

  it("sends the confirmed amount with accept only", () => {
    const html = renderToStaticMarkup(
      createElement(ApplicationDecisionActions, {
        applicationId: "app_1",
        status: "APPLIED",
        action: vi.fn(),
        acceptExpected: { total: 110000, commissionRateBps: 1000 },
      }),
    );
    expect(html.match(/name="expectedTotal" value="110000"/g)).toHaveLength(1);
    expect(
      html.match(/name="expectedCommissionRateBps" value="1000"/g),
    ).toHaveLength(1);
    const acceptForm = /<form[^>]*>(?:(?!<\/form>).)*value="accept"(?:(?!<\/form>).)*<\/form>/.exec(html)?.[0] ?? "";
    expect(acceptForm).toContain('name="expectedTotal"');
  });
});
