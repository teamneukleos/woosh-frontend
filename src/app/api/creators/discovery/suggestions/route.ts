import { NextResponse } from "next/server";
import { api, ApiError } from "@/lib/api";
import type { DiscoverySuggestion } from "@/domains/creator/discovery-suggestion";

export async function GET(request: Request) {
  const searchParams = new URL(request.url).searchParams;
  const q = searchParams.get("q") ?? "";
  const limit = Number(searchParams.get("limit"));
  const params = new URLSearchParams({ q });
  // The backend clamps this too; forward only a sane positive integer.
  if (Number.isInteger(limit) && limit > 0) params.set("limit", String(Math.min(limit, 25)));

  try {
    const suggestions = await api<DiscoverySuggestion[]>(
      `/creators/discovery/suggestions?${params.toString()}`,
    );

    return NextResponse.json(suggestions, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 500;

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to load creator suggestions",
      },
      { status },
    );
  }
}