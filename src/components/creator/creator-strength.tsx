import { Panel } from "@/components/ui/panel";
import { formatCompact } from "@/lib/discovery-stats";

type Part = { score: number; points: number };

/** Mirrors StrengthBreakdown in woosh-backend src/creator/strength-score.ts. */
export type CreatorStrength =
  | {
      version: 1;
      status: "ok";
      score: number | null;
      strongerThan: number;
      qualifyingPosts: number;
      followers: number;
      tier: string;
      typicalViews: number | null;
      typicalLikes: number;
      reach: Part & { basis: "views" | "engagements"; raw: number };
      response: Part & { ratePct: number };
      intent: Part & { basis: "views" | "likes"; raw: number };
      reliability: Part & { consistency: number; postsPer90Days: number };
    }
  | {
      version: 1;
      status: "not_enough_data";
      score: number | null;
      reason: "no_followers" | "too_few_posts";
      qualifyingPosts: number;
    };

const PARTS = [
  { key: "reach", label: "Reach", color: "#5b4fc4" },
  { key: "response", label: "Response", color: "#1e9e74" },
  { key: "intent", label: "Intent", color: "#e0613a" },
  { key: "reliability", label: "Reliability", color: "#c27a1a" },
] as const;

const TIER_LABEL: Record<string, string> = {
  under_10k: "under-10k",
  "10k_50k": "10k–50k",
  "50k_250k": "50k–250k",
  "250k_1m": "250k–1M",
  "1m_plus": "1M+",
};

function postingRate(postsPer90Days: number) {
  const perWeek = postsPer90Days / (90 / 7);
  if (perWeek >= 1) return `posts ${Math.round(perWeek)}x a week`;
  const perMonth = postsPer90Days / 3;
  if (perMonth >= 1) return `posts ${Math.round(perMonth)}x a month`;
  return "posts rarely";
}

function consistencyLabel(consistency: number) {
  if (consistency >= 0.7) return "Consistent";
  if (consistency >= 0.45) return "Fairly consistent";
  return "Hit and miss";
}

function describe(
  strength: Extract<CreatorStrength, { status: "ok" }>,
  key: (typeof PARTS)[number]["key"],
) {
  switch (key) {
    case "reach":
      return strength.reach.basis === "views"
        ? `~${formatCompact(strength.reach.raw)} views per reel`
        : `~${formatCompact(strength.reach.raw)} likes + comments per post`;
    case "response": {
      const tier = TIER_LABEL[strength.tier] ?? strength.tier;
      const rate = `${strength.response.ratePct.toFixed(1)}% engagement`;
      return strength.response.score >= 50
        ? `${rate} · top ${Math.max(1, Math.round(100 - strength.response.score))}% of ${tier} accounts`
        : `${rate} · below most ${tier} accounts`;
    }
    case "intent":
      return `${strength.intent.raw.toFixed(1)} comments per 1k ${
        strength.intent.basis === "views" ? "views" : "likes"
      }`;
    case "reliability":
      return `${consistencyLabel(strength.reliability.consistency)} · ${postingRate(
        strength.reliability.postsPer90Days,
      )}`;
  }
}

export function CreatorStrengthPanel({
  strength,
}: {
  strength: CreatorStrength | null | undefined;
}) {
  if (!strength) return null;

  if (strength.status !== "ok" || strength.score == null) {
    const reason =
      strength.status === "not_enough_data" &&
      strength.reason === "no_followers"
        ? "We don't have a follower count or recent posts for this account yet."
        : "Needs at least 3 posts from the last 90 days with visible likes.";
    return (
      <Panel>
        <p className="text-xs text-[var(--woosh-dull)]/65">Creator strength</p>
        <p className="mt-1 text-lg font-semibold text-[var(--woosh-navy)]">
          Not enough data
        </p>
        <p className="mt-1 text-sm text-[var(--text-muted)]">{reason}</p>
      </Panel>
    );
  }

  return (
    <Panel>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs text-[var(--woosh-dull)]/65">
            Creator strength
          </p>
          <p className="mt-1 text-[var(--woosh-navy)]">
            <span className="text-4xl font-semibold tabular-nums">
              {strength.score}
            </span>
            <span className="ml-1 text-sm text-[var(--text-muted)]">/ 100</span>
          </p>
        </div>
        <div className="text-right">
          <span className="inline-block rounded-full bg-[#e8f3e4] px-3 py-1 text-xs font-medium text-[#2f5a24]">
            Stronger than {strength.strongerThan}% of Woosh creators
          </span>
          <p className="mt-1.5 text-xs text-[var(--text-muted)]">
            Estimated from {strength.qualifyingPosts} public posts · Not
            verified
          </p>
        </div>
      </div>

      <div
        className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-[var(--woosh-mist)]"
        role="img"
        aria-label={PARTS.map(
          (p) => `${p.label} ${strength[p.key].points} points`,
        ).join(", ")}
      >
        {PARTS.map((p) => (
          <span
            key={p.key}
            style={{
              width: `${strength[p.key].points}%`,
              backgroundColor: p.color,
            }}
          />
        ))}
      </div>
      <p className="mt-1.5 text-xs text-[var(--text-muted)]">
        Each colour shows how many points that part adds to the total
      </p>

      <ul className="mt-3 divide-y divide-[var(--woosh-border)]">
        {PARTS.map((p) => {
          const part = strength[p.key];
          return (
            <li
              key={p.key}
              className="grid grid-cols-[minmax(0,1fr)_2.5rem_4rem] items-center gap-x-3 gap-y-1.5 py-2.5 text-sm sm:grid-cols-[7rem_minmax(0,1fr)_2.5rem_4.5rem]"
            >
              <span className="col-start-1 row-start-1 flex items-center gap-2 text-[var(--woosh-navy)]">
                <span
                  className="size-2.5 rounded-sm"
                  style={{ backgroundColor: p.color }}
                  aria-hidden
                />
                {p.label}
              </span>
              <span className="col-span-3 row-start-2 min-w-0 sm:col-span-1 sm:col-start-2 sm:row-start-1">
                <span className="block h-1.5 overflow-hidden rounded-full bg-[var(--woosh-mist)]">
                  <span
                    className="block h-full rounded-full"
                    style={{
                      width: `${part.score}%`,
                      backgroundColor: p.color,
                    }}
                  />
                </span>
                <span className="mt-1 block text-xs leading-snug text-[var(--text-muted)]">
                  {describe(strength, p.key)}
                </span>
              </span>
              <span className="col-start-2 row-start-1 text-right font-semibold tabular-nums sm:col-start-3 text-[var(--woosh-navy)]">
                {Math.round(part.score)}
              </span>
              <span className="col-start-3 row-start-1 text-right text-xs tabular-nums sm:col-start-4 text-[var(--text-muted)]">
                +{part.points.toFixed(1)} pts
              </span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
