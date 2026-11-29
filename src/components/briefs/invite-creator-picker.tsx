"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Search, X } from "lucide-react";
import { inviteCreatorsToBriefAction } from "@/app/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, TextArea } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import {
  searchDiscoverySuggestions,
  type DiscoverySuggestion,
} from "@/domains/creator/discovery-suggestion";
import { channelLabel } from "@/domains/marketplace/brief-details";
import {
  MAX_BATCH_INVITES,
  createSubmitGuard,
  removeSelection,
  selectionAfterBatch,
  summariseBatch,
  targetKey,
  toggleSelection,
  type BatchInviteOutcome,
  type BatchInviteResult,
  type SelectedCreator,
} from "@/domains/marketplace/batch-invite";
import { formatCompact } from "@/lib/discovery-stats";

const SEARCH_DELAY_MS = 250;
const RESULT_LIMIT = 20;

type SearchState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; results: DiscoverySuggestion[] }
  | { status: "error" };

const OUTCOME_BADGE: Record<
  BatchInviteOutcome,
  { label: string; tone: "teal" | "navy" | "warn" | "danger" | "muted" }
> = {
  sent: { label: "Sent", tone: "teal" },
  outreach: { label: "Woosh outreach", tone: "navy" },
  email_failed: { label: "Email not sent", tone: "warn" },
  skipped: { label: "Already invited", tone: "muted" },
  failed: { label: "Failed", tone: "danger" },
};

function normaliseQuery(value: string) {
  return value.trim().replace(/^@+/, "").trim();
}

function followerLabel(creator: DiscoverySuggestion) {
  if (creator.followers == null || creator.followers <= 0) return null;
  const count = formatCompact(creator.followers);
  return creator.metricsVerified ? `${count} followers` : `~${count} followers (est.)`;
}

/**
 * Search the full creator database (claimed + unclaimed, discovery eligibility) and
 * invite several creators to a brief at once. Opening results or selecting never sends
 * anything; only "Send invitations" does, once per click.
 */
export function InviteCreatorPicker({
  briefId,
  invitedKeys,
}: {
  briefId: string;
  invitedKeys: string[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<SearchState>({ status: "idle" });
  const [selected, setSelected] = useState<SelectedCreator[]>([]);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [lastBatch, setLastBatch] = useState<
    Array<BatchInviteResult & { name: string }>
  >([]);
  // Invited during this visit, before the page refresh brings them in from the server.
  const [justInvited, setJustInvited] = useState<string[]>([]);
  const [hint, setHint] = useState<string | null>(null);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef<AbortController | null>(null);
  const guard = useRef(createSubmitGuard());

  const invited = useMemo(
    () => new Set([...invitedKeys, ...justInvited]),
    [invitedKeys, justInvited],
  );
  const selectedKeys = new Set(selected.map(targetKey));

  function runSearch(raw: string) {
    if (timer.current) clearTimeout(timer.current);
    inFlight.current?.abort();
    const q = normaliseQuery(raw);
    if (q.length < 2) {
      setSearch({ status: "idle" });
      return;
    }
    setSearch({ status: "loading" });
    timer.current = setTimeout(async () => {
      const controller = new AbortController();
      inFlight.current = controller;
      try {
        const results = await searchDiscoverySuggestions(q, {
          limit: RESULT_LIMIT,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setSearch({ status: "done", results });
      } catch {
        if (!controller.signal.aborted) setSearch({ status: "error" });
      }
    }, SEARCH_DELAY_MS);
  }

  function toggle(creator: DiscoverySuggestion) {
    const next = toggleSelection(
      selected,
      {
        kind: creator.type,
        id: creator.id,
        displayName: creator.displayName,
        handle: creator.handle,
      },
      { invitedKeys: invited },
    );
    setSelected(next.selected);
    setHint(
      next.outcome === "limit"
        ? `You can invite up to ${MAX_BATCH_INVITES} creators at a time.`
        : null,
    );
  }

  function send() {
    if (!selected.length || guard.current.running) return;
    const batch = selected;
    const names = new Map(batch.map((item) => [targetKey(item), item.displayName]));
    void guard.current.run(async () => {
      setSubmitting(true);
      try {
        const { results } = await inviteCreatorsToBriefAction({
          briefId,
          targets: batch.map(targetKey),
          message: note,
        });
        const summary = summariseBatch(results);
        toast({ title: summary.title, description: summary.description, tone: summary.tone });
        setLastBatch(results.map((r) => ({ ...r, name: names.get(r.key) ?? r.key })));
        setSelected(selectionAfterBatch(batch, results));
        setJustInvited((keys) => [
          ...keys,
          ...results.filter((r) => r.outcome !== "failed").map((r) => r.key),
        ]);
        if (!results.some((r) => r.outcome === "failed")) setNote("");
        router.refresh();
      } catch (error) {
        toast({
          title: "Couldn't send invitations",
          description:
            error instanceof Error ? error.message : "Nothing was sent. Try again.",
          tone: "error",
        });
      } finally {
        setSubmitting(false);
      }
    });
  }

  const listId = `invite-results-${briefId}`;

  return (
    <div className="grid gap-4">
      <Label>
        Find creators
        <div className="relative">
          <Search
            size={16}
            strokeWidth={1.5}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              runSearch(event.target.value);
            }}
            placeholder="Search by name or @handle"
            aria-controls={listId}
            aria-expanded={search.status !== "idle"}
            autoComplete="off"
            className="pl-9"
          />
        </div>
      </Label>

      {search.status !== "idle" ? (
        <div
          id={listId}
          role="listbox"
          aria-multiselectable="true"
          aria-label="Creators"
          aria-busy={search.status === "loading"}
          className="max-h-80 overflow-y-auto rounded-[var(--radius-md)] border border-[var(--woosh-border)]"
        >
          {search.status === "loading" ? (
            <p className="flex items-center gap-2 px-3 py-3 text-sm text-[var(--text-muted)]">
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
              Searching…
            </p>
          ) : search.status === "error" ? (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 text-sm">
              <span className="text-[var(--danger)]">Couldn&apos;t load creators.</span>
              <Button type="button" size="sm" variant="secondary" onClick={() => runSearch(query)}>
                Try again
              </Button>
            </div>
          ) : search.results.length === 0 ? (
            <p className="px-3 py-3 text-sm text-[var(--text-muted)]">
              No creators match “{normaliseQuery(query)}”.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--woosh-border)]">
              {search.results.map((creator) => {
                const key = targetKey({ kind: creator.type, id: creator.id });
                const isInvited = invited.has(key);
                const isSelected = selectedKeys.has(key);
                const followers = followerLabel(creator);
                const meta = [
                  creator.handle ? `@${creator.handle.replace(/^@/, "")}` : null,
                  creator.channel ? channelLabel(creator.channel) : null,
                  followers,
                ].filter(Boolean);
                return (
                  <li key={key}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      aria-disabled={isInvited}
                      disabled={isInvited || submitting}
                      onClick={() => toggle(creator)}
                      className={`flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors disabled:cursor-not-allowed ${
                        isSelected
                          ? "bg-[var(--accent-soft)]"
                          : isInvited
                            ? "opacity-60"
                            : "hover:bg-[var(--surface-sunken)]"
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-[var(--woosh-navy)]">
                          {creator.displayName}
                        </span>
                        {meta.length ? (
                          <span className="block truncate text-xs text-[var(--text-muted)]">
                            {meta.join(" · ")}
                          </span>
                        ) : null}
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <Badge tone={creator.type === "claimed" ? "teal" : "muted"}>
                          {creator.type === "claimed" ? "Claimed" : "Unclaimed"}
                        </Badge>
                        {isInvited ? (
                          <span className="text-xs text-[var(--text-muted)]">Invited</span>
                        ) : (
                          <span
                            aria-hidden="true"
                            className={`flex size-5 items-center justify-center rounded border ${
                              isSelected
                                ? "border-[var(--woosh-blue)] bg-[var(--woosh-blue)] text-white"
                                : "border-[var(--woosh-border)]"
                            }`}
                          >
                            {isSelected ? <Check size={13} strokeWidth={2} /> : null}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : (
        <p className="text-xs text-[var(--text-muted)]">
          Type at least 2 characters. Searches claimed creators and unclaimed handles.
        </p>
      )}

      {selected.length ? (
        <div className="grid gap-2">
          <p className="text-xs font-medium text-[var(--text-muted)]">
            Selected ({selected.length}/{MAX_BATCH_INVITES})
          </p>
          <ul className="flex flex-wrap gap-2" aria-label="Selected creators">
            {selected.map((item) => {
              const key = targetKey(item);
              return (
                <li
                  key={key}
                  className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[var(--woosh-border)] bg-[var(--surface-sunken)] py-1 pl-3 pr-1 text-sm"
                >
                  <span className="truncate text-[var(--woosh-navy)]">
                    {item.displayName}
                    {item.kind === "prospect" ? (
                      <span className="text-[var(--text-muted)]"> · unclaimed</span>
                    ) : null}
                  </span>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setSelected((current) => removeSelection(current, key))}
                    aria-label={`Remove ${item.displayName}`}
                    className="flex size-6 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-black/[0.06] disabled:opacity-50"
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
      {hint ? <p className="text-xs text-[var(--warning)]">{hint}</p> : null}

      <Label>
        Message
        <TextArea
          rows={2}
          value={note}
          maxLength={2000}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Optional note, sent with every invitation"
          disabled={submitting}
        />
      </Label>

      <Button
        type="button"
        className="w-fit"
        onClick={send}
        disabled={!selected.length || submitting}
        aria-busy={submitting}
      >
        {submitting
          ? "Sending…"
          : selected.length > 1
            ? `Send ${selected.length} invitations`
            : "Send invitation"}
      </Button>

      {lastBatch.length ? (
        <div className="grid gap-2" aria-live="polite">
          <p className="text-xs font-medium text-[var(--text-muted)]">Last send</p>
          <ul className="grid gap-1.5">
            {lastBatch.map((row) => {
              const badge = OUTCOME_BADGE[row.outcome];
              return (
                <li
                  key={row.key}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--woosh-border)] px-3 py-2 text-sm"
                >
                  <span className="min-w-0">
                    <span className="font-medium text-[var(--woosh-navy)]">{row.name}</span>
                    <span className="block text-xs text-[var(--text-muted)]">{row.message}</span>
                  </span>
                  <Badge tone={badge.tone}>{badge.label}</Badge>
                </li>
              );
            })}
          </ul>
          {lastBatch.some((row) => row.outcome === "failed") ? (
            <p className="text-xs text-[var(--text-muted)]">
              Failed creators are still selected so you can try again.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
