import { NextResponse } from "next/server";
import { PUBLIC_HIRE_PAGE_SIZE, toHireCreator } from "@/domains/creator/public-hire";
import type { DiscoveryItem } from "@/domains/creator/prospects";
import { ApiError, publicApi } from "@/lib/api";

export async function GET(request: Request) {
  const searchParams = new URL(request.url).searchParams;
  const params = new URLSearchParams({ limit: String(PUBLIC_HIRE_PAGE_SIZE) });
  const category = searchParams.get("category")?.trim();
  if (category) params.set("category", category);

  try {
    const page = await publicApi<{ items: Array<DiscoveryItem & { slug?: string }> }>(
      `/public/creators?${params.toString()}`,
    );
    return NextResponse.json(
      { items: page.items.slice(0, PUBLIC_HIRE_PAGE_SIZE).map(toHireCreator) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 500;
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load creators" },
      { status },
    );
  }
}
