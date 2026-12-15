import type { DiscoveryItem } from "@/domains/creator/prospects";
import { slugifyCreatorName } from "@/lib/creator-slug";

export const PUBLIC_HIRE_PAGE_SIZE = 10;

export type HireCreator = {
  id: string;
  href: string;
  displayName: string;
  bio: string | null;
  coverUrl: string | null;
  locationCity: string | null;
  categories: string[];
  verified: boolean;
  reach: number;
};

export function toHireCreator(item: DiscoveryItem & { slug?: string }): HireCreator {
  const fromApi = item.slug?.trim().replace(/^@/, "").toLowerCase();
  const handle = item.handle?.trim().replace(/^@/, "").toLowerCase();
  const slug = fromApi || handle || slugifyCreatorName(item.displayName);
  return {
    id: item.id,
    href: `/creators/${encodeURIComponent(slug)}`,
    displayName: item.displayName,
    bio: null,
    coverUrl: item.avatarUrl ?? null,
    locationCity: item.locationCity ?? null,
    categories: item.categories,
    verified: item.verified,
    reach: item.followers ?? item.followerEstimate ?? 0,
  };
}
