"use client";

import { useState } from "react";
import Link from "next/link";
import { VerifiedCheck } from "@/components/ui/verified-check";
import { formatCompactCount } from "@/lib/compact-count";
import { cn } from "@/lib/cn";
import type { HireCreator } from "@/domains/creator/public-hire";
import { CREATOR_CATEGORIES } from "@/lib/taxonomy";

export type { HireCreator };

function CreatorCard({
  creator,
  featured = false,
}: {
  creator: HireCreator;
  featured?: boolean;
}) {
  const cover = creator.coverUrl;

  return (
    <Link
      href={creator.href}
      className="group relative block overflow-hidden rounded-[1.5rem]"
    >
      <div
        className={
          featured
            ? "relative aspect-[4/5] min-h-[20rem] sm:aspect-[16/11] sm:min-h-[24rem] md:aspect-[2.2/1] md:min-h-[32rem]"
            : "relative aspect-[3/4]"
        }
      >
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cover}
            alt=""
            className="absolute inset-0 h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.045]"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#091b68] to-[#003af4]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
        <div
          className={`absolute inset-x-0 bottom-0 ${featured ? "p-6 md:p-10" : "p-5"}`}
        >
          <p className="text-[0.7rem] uppercase leading-5 tracking-[0.16em] text-white/55">
            {creator.locationCity}
            {creator.reach ? ` · ${formatCompactCount(creator.reach)}` : ""}
          </p>
          <div className="mt-2 flex min-w-0 flex-wrap items-start gap-2">
            <h2
              className={`font-display min-w-0 break-words leading-[0.95] tracking-[-0.045em] text-white ${
                featured
                  ? "text-[clamp(1.85rem,10vw,4rem)]"
                  : "text-[1.45rem] sm:text-[1.7rem]"
              }`}
            >
              {creator.displayName}
            </h2>
            {creator.verified ? (
              <VerifiedCheck size={featured ? "lg" : "md"} />
            ) : null}
          </div>
          {featured && creator.bio ? (
            <p className="mt-3 line-clamp-3 max-w-lg text-sm leading-6 text-white/72 md:line-clamp-none md:text-[0.95rem]">
              {creator.bio}
            </p>
          ) : null}
          <p
            className={`mt-3 text-sm font-medium ${
              featured ? "text-[#0de3af]" : "text-white/65"
            }`}
          >
            {creator.categories.slice(0, 2).join(" · ")}
          </p>
          <p
            className={`mt-4 text-sm font-medium text-[#0de3af] transition duration-300 ${
              featured
                ? "opacity-90 group-hover:opacity-100"
                : "opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-visible:opacity-100"
            }`}
          >
            View profile →
          </p>
        </div>
      </div>
    </Link>
  );
}

const lanes = ["All", ...CREATOR_CATEGORIES];

export function PublicCreatorDirectory({
  creators,
}: {
  creators: HireCreator[];
}) {
  const [active, setActive] = useState("All");
  const [visible, setVisible] = useState(creators);
  const [loading, setLoading] = useState(false);
  const featured = visible[0] ?? null;
  const rest = featured ? visible.slice(1) : visible;

  async function selectLane(category: string) {
    setActive(category);
    setLoading(true);
    const params = new URLSearchParams();
    if (category !== "All") params.set("category", category);
    try {
      const response = await fetch(`/api/public/creators?${params.toString()}`);
      const body = (await response.json()) as { items?: HireCreator[] };
      setVisible(response.ok && body.items ? body.items : []);
    } catch {
      setVisible([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-5 pb-28 md:px-8">
      <div
        role="tablist"
        aria-label="Creator categories"
        className="-mx-5 mb-6 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:mb-8 md:flex-wrap md:overflow-visible md:px-0"
      >
        {lanes.map((category) => {
          const selected = category === active;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={selected}
              disabled={loading}
              onClick={() => {
                if (category !== active) void selectLane(category);
              }}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-1.5 text-[0.8125rem] transition-colors",
                selected
                  ? "bg-[var(--mkt-electric)] text-white"
                  : "bg-mkt-ghost text-mkt-muted hover:bg-mkt-ghost-hover hover:text-mkt-fg",
              )}
            >
              {category}
            </button>
          );
        })}
      </div>

      {loading ? (
        <p className="text-sm text-mkt-muted">Loading creators…</p>
      ) : visible.length ? (
        <>
          {featured ? <CreatorCard creator={featured} featured /> : null}
          {rest.length ? (
            <ul className={featured ? "mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"}>
              {rest.map((creator) => (
                <li key={creator.id}>
                  <CreatorCard creator={creator} />
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : (
        <p className="text-sm text-mkt-muted">No public creators in this lane yet.</p>
      )}
    </div>
  );
}
