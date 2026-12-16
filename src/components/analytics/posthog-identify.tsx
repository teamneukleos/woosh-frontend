"use client";

import { useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import posthog from "posthog-js";

/**
 * Ties browser activity to the signed-in Woosh user. The distinct id is the
 * Nest User.id, the same id woosh-backend uses for server events, so both
 * sides land on one PostHog person. Resets on sign-out so the next person
 * on a shared device starts fresh.
 */
export function PosthogIdentify() {
  const { data: session, status } = useSession();
  const identifiedAs = useRef<string | null>(null);

  useEffect(() => {
    if (!posthog.__loaded) return;
    const user = session?.user;

    if (status === "authenticated" && user?.id) {
      if (identifiedAs.current === user.id) return;
      posthog.identify(user.id, {
        email: user.email ?? undefined,
        name: user.name ?? undefined,
      });
      identifiedAs.current = user.id;
      return;
    }

    if (status === "unauthenticated" && identifiedAs.current) {
      posthog.reset();
      identifiedAs.current = null;
    }
  }, [session?.user, status]);

  return null;
}
