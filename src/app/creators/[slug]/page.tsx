import { notFound } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { getWorkspaceContext } from "@/lib/workspace";
import { JsonLd } from "@/components/seo/json-ld";
import {
  PublicCreatorChrome,
  PublicHireBar,
} from "@/components/creator/public-creator-chrome";
import { PublicCreatorStorefront } from "@/components/creator/public-creator-storefront";
import { ApiError, publicApi } from "@/lib/api";
import { creatorHirePath, socialProfileUrl } from "@/lib/creator-slug";
import { absoluteUrl, pageMetadata } from "@/lib/seo";
import {
  breadcrumbSchema,
  creatorPersonSchema,
  creatorProfilePageSchema,
} from "@/lib/seo-schema";

type PublicCreator = {
  slug: string;
  id: string;
  type: "claimed" | "prospect";
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  website: string | null;
  locationCountry: string | null;
  locationCity: string | null;
  categories: string[];
  languages: string[];
  verified: boolean;
  socialAccounts: Array<{
    id: string;
    channel: string;
    handle: string;
    followers: number | null;
  }>;
  posts: Array<{
    id: string;
    mediaType: string | null;
    imageUrl: string | null;
    permalink: string | null;
    title: string | null;
    description: string | null;
    brandName: string | null;
  }>;
};

type PageProps = { params: Promise<{ slug: string }> };

async function loadCreator(slug: string) {
  try {
    return await publicApi<PublicCreator>(
      `/public/creators/${encodeURIComponent(slug)}`,
    );
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
      return null;
    }
    if (error instanceof TypeError) return null;
    throw error;
  }
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const profile = await loadCreator(slug);
  if (!profile) return {};
  const city = [profile.locationCity, profile.locationCountry]
    .filter(Boolean)
    .join(", ");
  const categories = profile.categories.slice(0, 3).join(", ");
  const title = `Hire ${profile.displayName}`;
  const description =
    profile.bio?.trim() ||
    `Hire ${profile.displayName}${categories ? `, ${categories} creator` : ""}${
      city ? ` in ${city}` : ""
    } on Woosh.`;
  return pageMetadata({
    title,
    description,
    path: `/creators/${profile.slug}`,
    image: profile.avatarUrl ?? undefined,
  });
}

export default async function PublicCreatorPage({ params }: PageProps) {
  const { slug } = await params;
  const profile = await loadCreator(slug);
  if (!profile) notFound();

  const session = await auth();
  const signedIn = Boolean(session?.user?.id && session.error !== "RefreshFailed");
  const ctx =
    signedIn && session?.user?.id
      ? await getWorkspaceContext(session.user.id).catch(() => null)
      : null;
  const workspacePath = creatorHirePath(profile.id, profile.type);
  const isOwner = ctx?.creatorProfile?.id === profile.id;
  const canHireInApp = Boolean(ctx) && ctx?.kind !== "creator" && !isOwner;
  const hireHref = isOwner
    ? "/app/profile"
    : canHireInApp
      ? workspacePath
      : `/register?type=brand&callbackUrl=${encodeURIComponent(workspacePath)}`;
  const hireLabel = isOwner
    ? "Edit profile"
    : canHireInApp
      ? "Hire in Woosh"
      : `Hire ${profile.displayName.split(" ")[0]}`;

  const sameAs = [
    profile.website,
    ...profile.socialAccounts.map((account) =>
      socialProfileUrl(account.channel, account.handle),
    ),
  ].filter((url): url is string => Boolean(url));

  const storefront = {
    displayName: profile.displayName,
    bio: profile.bio,
    avatarUrl: profile.avatarUrl,
    avatarStatus: profile.avatarUrl ? "APPROVED" : "PENDING",
    coverUrl: profile.avatarUrl,
    coverStatus: profile.avatarUrl ? "APPROVED" : "PENDING",
    verifiedAt: profile.verified ? new Date() : null,
    locationCountry: profile.locationCountry,
    locationState: null,
    locationCity: profile.locationCity,
    categories: profile.categories,
    languages: profile.languages,
    availabilityNotes: null,
    websiteUrl: profile.website,
    socialAccounts: profile.socialAccounts.map((account) => ({
      id: account.id,
      channel: account.channel,
      handle: account.handle,
      snapshots: [{ followers: account.followers }],
    })),
    portfolioItems: profile.posts.flatMap((post) => {
      const image = post.imageUrl;
      const link = post.permalink;
      if (!image && !link) return [];
      return [
        {
          id: post.id,
          mediaType: image ? "IMAGE" : "EMBED",
          title: post.title || (post.mediaType === "VIDEO" ? "Video" : "Post"),
          description: post.description,
          brandName: post.brandName,
          campaignType: post.mediaType,
          url: image || link || "",
        },
      ];
    }),
  };

  const hireButton = (
    <Link href={hireHref} className="mkt-cta mkt-cta-primary">
      {hireLabel}
    </Link>
  );

  return (
    <PublicCreatorChrome flush footerPad>
      <JsonLd
        data={creatorPersonSchema({
          slug: profile.slug,
          displayName: profile.displayName,
          bio: profile.bio,
          image: profile.avatarUrl
            ? profile.avatarUrl.startsWith("http")
              ? profile.avatarUrl
              : absoluteUrl(profile.avatarUrl)
            : null,
          city: profile.locationCity,
          country: profile.locationCountry,
          categories: profile.categories,
          sameAs,
        })}
      />
      <JsonLd
        data={creatorProfilePageSchema({
          slug: profile.slug,
          displayName: profile.displayName,
        })}
      />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Hire", path: "/creators" },
          { name: profile.displayName, path: `/creators/${profile.slug}` },
        ])}
      />
      <PublicCreatorStorefront profile={storefront} hire={hireButton} />
      <PublicHireBar
        name={profile.displayName}
        href={hireHref}
        label={hireLabel}
        loginHref={
          signedIn
            ? undefined
            : `/login?callbackUrl=${encodeURIComponent(workspacePath)}`
        }
      />
    </PublicCreatorChrome>
  );
}
