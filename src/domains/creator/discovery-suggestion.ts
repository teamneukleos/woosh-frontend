import type { SocialChannel } from "@/lib/enums";

export type DiscoverySuggestion = {
  id: string;
  type: "claimed" | "prospect";
  displayName: string;
  handle?: string;
  channel?: SocialChannel;
  /** Verified followers for claimed creators; an unverified estimate for prospects. */
  followers?: number | null;
  metricsVerified?: boolean;
  status?: string;
};

export async function searchDiscoverySuggestions(
  q: string,
  options: { limit?: number; signal?: AbortSignal } = {},
) {
  const params = new URLSearchParams({ q });
  if (options.limit) params.set("limit", String(options.limit));

  const response = await fetch(
    `/api/creators/discovery/suggestions?${params.toString()}`,
    {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: options.signal,
    },
  );

  if (!response.ok) {
    throw new Error("Unable to load creator suggestions");
  }

  return (await response.json()) as DiscoverySuggestion[];
}
