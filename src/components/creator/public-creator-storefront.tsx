import { Avatar } from "@/components/ui/avatar";
import { ChannelMark } from "@/components/ui/social-icon";
import { VerifiedCheck } from "@/components/ui/verified-check";
import { formatCompactCount } from "@/lib/compact-count";
import { formatHandle } from "@/lib/handle";
import { socialProfileUrl } from "@/lib/creator-slug";

type PublicCreator = {
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  avatarStatus: string;
  coverUrl: string | null;
  coverStatus: string;
  verifiedAt: Date | null;
  locationCountry: string | null;
  locationState: string | null;
  locationCity: string | null;
  categories: string[];
  languages: string[];
  availabilityNotes: string | null;
  websiteUrl: string | null;
  socialAccounts: Array<{
    id: string;
    channel: string;
    handle: string;
    snapshots: Array<{ followers: number | null }>;
  }>;
  portfolioItems: Array<{
    id: string;
    mediaType: string;
    title: string;
    description: string | null;
    brandName: string | null;
    campaignType: string | null;
    url: string;
  }>;
};

function locationLine(profile: PublicCreator) {
  const parts = [
    profile.locationCity,
    profile.locationState && profile.locationState !== profile.locationCity
      ? profile.locationState
      : null,
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : null;
}

function photoSrc(profile: PublicCreator) {
  return profile.avatarStatus === "APPROVED" ? profile.avatarUrl : null;
}

function coverSrc(profile: PublicCreator) {
  return profile.coverStatus === "APPROVED" ? profile.coverUrl : null;
}

export function PublicCreatorStorefront({
  profile,
  hire,
}: {
  profile: PublicCreator;
  hire?: React.ReactNode;
}) {
  const photo = photoSrc(profile);
  const cover = coverSrc(profile);
  const place = locationLine(profile);
  const reach = profile.socialAccounts.reduce(
    (sum, account) => sum + (account.snapshots[0]?.followers ?? 0),
    0,
  );
  const firstName = profile.displayName.split(" ")[0];

  return (
    <div>
      <section className="relative isolate min-h-[28rem] overflow-hidden md:min-h-[44rem]">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cover}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#091b68] to-[#003af4]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/20 to-transparent" />
        <div className="relative mx-auto flex min-h-[28rem] max-w-6xl flex-col justify-end px-5 pb-16 pt-28 md:min-h-[44rem] md:px-8 md:pb-20 md:pt-32">
          <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:gap-6">
            <Avatar
              name={profile.displayName}
              src={photo}
              size="lg"
              className="size-20 border-2 border-white/85 shadow-[0_12px_40px_rgb(0_0_0_/_0.45)] ring-0 sm:size-24 md:size-28"
            />
            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 items-start gap-2.5">
                <h1 className="font-display min-w-0 break-words text-[clamp(2.15rem,11vw,5.25rem)] leading-[0.92] tracking-[-0.055em] text-white">
                  {profile.displayName}
                </h1>
                {profile.verifiedAt ? (
                  <VerifiedCheck size="lg" className="mt-1 shrink-0" />
                ) : null}
              </div>
              <p className="mt-3 max-w-xl text-pretty text-sm leading-6 text-white/72 md:mt-4 md:text-[0.95rem]">
                {[place, profile.categories.join(" · ")]
                  .filter(Boolean)
                  .join(" · ")}
                {reach
                  ? ` · ${formatCompactCount(reach)} across claimed apps`
                  : ""}
              </p>
            </div>
            {hire ? <div className="hidden pb-1 md:block">{hire}</div> : null}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 py-12 pb-32 md:px-8 md:py-24 md:pb-36">
        <p className="max-w-3xl text-pretty text-[1.1rem] leading-8 text-mkt-muted md:text-[1.45rem] md:leading-10">
          {profile.bio}
        </p>
        {profile.languages.length ? (
          <ul className="mt-6 flex flex-wrap gap-2">
            {profile.languages.map((language) => (
              <li
                key={language}
                className="rounded-full border border-mkt-border bg-mkt-inset px-3 py-1 text-xs tracking-wide text-mkt-muted"
              >
                {language}
              </li>
            ))}
          </ul>
        ) : null}

        {profile.socialAccounts.length ? (
          <ul className="mt-14 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {profile.socialAccounts.map((account) => {
              const href = socialProfileUrl(account.channel, account.handle);
              const followers = account.snapshots[0]?.followers;
              return (
                <li key={account.id}>
                  <a
                    href={href ?? undefined}
                    target={href ? "_blank" : undefined}
                    rel={href ? "noreferrer" : undefined}
                    className="block rounded-3xl border border-mkt-border bg-mkt-inset p-6 transition duration-300 hover:bg-mkt-ghost"
                  >
                    <ChannelMark
                      channel={account.channel}
                      className="text-xs font-medium text-mkt-muted"
                    />
                    <p className="mt-5 font-display text-4xl tracking-[-0.05em] text-mkt-fg">
                      {followers != null ? formatCompactCount(followers) : "—"}
                    </p>
                    <p className="mt-1 text-sm text-mkt-faint">
                      {formatHandle(account.handle)}
                    </p>
                  </a>
                </li>
              );
            })}
          </ul>
        ) : null}

        {profile.portfolioItems.length ? (
          <section className="mt-16 md:mt-24">
            <div className="flex items-end justify-between gap-4">
              <h2 className="font-display text-[2rem] tracking-[-0.05em] text-mkt-fg sm:text-4xl md:text-5xl">
                Work
              </h2>
              <p className="hidden text-sm text-mkt-faint sm:block">
                Hire {firstName} to make the next one.
              </p>
            </div>
            <div className="mt-10 grid gap-4 md:grid-cols-12 md:gap-5">
              {profile.portfolioItems.map((item, index) => (
                <article
                  key={item.id}
                  className={`group relative overflow-hidden rounded-[1.4rem] ${
                    index === 0 ? "md:col-span-7 md:row-span-2" : "md:col-span-5"
                  }`}
                >
                  <div
                    className={
                      index === 0 ? "aspect-[4/5]" : "aspect-[16/10] md:aspect-[16/11]"
                    }
                  >
                    {item.mediaType === "IMAGE" ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.url}
                        alt={item.title}
                        className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
                      />
                    ) : item.mediaType === "VIDEO" ? (
                      <video
                        src={item.url}
                        controls
                        preload="metadata"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex h-full items-center justify-center bg-mkt-inset p-5 text-center font-medium text-[var(--mkt-teal)]"
                      >
                        Open the piece ↗
                      </a>
                    )}
                  </div>
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/25 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 md:p-6">
                    <h3 className="text-base font-medium leading-snug text-white sm:text-lg md:text-xl">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs uppercase tracking-[0.14em] text-white/50">
                      {[item.brandName, item.campaignType]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {item.description ? (
                      <p className="mt-3 max-w-md text-sm leading-6 text-white/70">
                        {item.description}
                      </p>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {profile.availabilityNotes ? (
          <p className="mt-16 max-w-xl text-sm leading-6 text-mkt-faint">
            {profile.availabilityNotes}
          </p>
        ) : null}
      </div>
    </div>
  );
}
