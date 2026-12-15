import { PUBLIC_CREATOR_ROSTER } from "@/lib/public-creator-roster";

export {
  creatorHirePath,
  publicCreatorPath,
  socialProfileUrl,
} from "@/lib/creator-slug";

const DEMO_ROSTER_PREFIX = "roster:";
const DEMO_PUBLISHED_AT = new Date("2026-08-24T00:00:00.000Z");

export function isDemoPublicCreatorId(id: string) {
  return id.startsWith(DEMO_ROSTER_PREFIX);
}

function channelReach(
  socialAccounts: Array<{ snapshots: Array<{ followers: number | null }> }>,
) {
  return socialAccounts.reduce(
    (sum, account) => sum + (account.snapshots[0]?.followers ?? 0),
    0,
  );
}

function demoRosterListings() {
  return PUBLIC_CREATOR_ROSTER.map((row) => {
    const socialAccounts = row.channels.map((channel) => ({
      channel: channel.channel,
      snapshots: [{ followers: channel.followers }],
    }));
    return {
      id: `${DEMO_ROSTER_PREFIX}${row.slug}`,
      publicSlug: row.slug,
      displayName: row.name,
      bio: row.bio,
      avatarUrl: row.coverUrl,
      avatarStatus: "APPROVED",
      coverUrl: row.coverUrl,
      coverStatus: "APPROVED",
      locationCity: row.city,
      locationState: row.state,
      locationCountry: "NG",
      categories: row.categories,
      updatedAt: DEMO_PUBLISHED_AT,
      verifiedAt: DEMO_PUBLISHED_AT,
      socialAccounts,
      reach: channelReach(socialAccounts),
    };
  }).sort((a, b) => b.reach - a.reach || a.displayName.localeCompare(b.displayName));
}

function demoRosterProfile(slug: string) {
  const row = PUBLIC_CREATOR_ROSTER.find((item) => item.slug === slug);
  if (!row) return null;
  return {
    id: `${DEMO_ROSTER_PREFIX}${row.slug}`,
    publicSlug: row.slug,
    displayName: row.name,
    bio: row.bio,
    avatarUrl: row.coverUrl,
    avatarStatus: "APPROVED" as const,
    coverUrl: row.coverUrl,
    coverStatus: "APPROVED" as const,
    websiteUrl: row.websiteUrl ?? null,
    locationCountry: "NG",
    locationState: row.state,
    locationCity: row.city,
    categories: row.categories,
    languages: row.languages,
    availabilityNotes: row.availability,
    verifiedAt: DEMO_PUBLISHED_AT,
    socialAccounts: row.channels.map((channel) => ({
      id: `${DEMO_ROSTER_PREFIX}${row.slug}:${channel.channel}`,
      channel: channel.channel,
      handle: channel.handle,
      snapshots: [{ followers: channel.followers }],
    })),
    portfolioItems: row.work.map((item, index) => ({
      id: `${DEMO_ROSTER_PREFIX}${row.slug}:work:${index}`,
      mediaType: item.mediaType,
      title: item.title,
      description: item.description,
      brandName: item.brandName,
      campaignType: item.campaignType,
      url: item.url,
    })),
    ratePackages: [],
  };
}

export async function listPublishedCreatorPages() {
  return demoRosterListings();
}

export async function getPublishedCreatorBySlug(slug: string) {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) return null;
  return demoRosterProfile(normalized);
}
