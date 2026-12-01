import { api } from "@/lib/api";

export async function shortlist(applicationId: string, _actorId?: string) {
  return api(`/applications/${applicationId}/shortlist`, { method: "POST" });
}

export async function decline(applicationId: string, _actorId?: string) {
  return api(`/applications/${applicationId}/decline`, { method: "POST" });
}

/** What the brand confirmed. The backend refuses (409) if it no longer matches. */
export type AcceptExpectation = {
  expectedTotal?: number;
  expectedCommissionRateBps?: number;
};

export async function acceptApplication(
  applicationId: string,
  _actorId?: string,
  expected: AcceptExpectation = {},
) {
  return api(`/applications/${applicationId}/accept`, {
    method: "POST",
    body: expected,
  });
}

/** Reads the confirmed amount from the accept form's hidden fields. */
export function acceptExpectationFromForm(formData: FormData): AcceptExpectation {
  const read = (name: string) => {
    const raw = formData.get(name);
    if (typeof raw !== "string" || raw.trim() === "") return undefined;
    const value = Number(raw);
    return Number.isFinite(value) ? value : undefined;
  };
  return {
    expectedTotal: read("expectedTotal"),
    expectedCommissionRateBps: read("expectedCommissionRateBps"),
  };
}
