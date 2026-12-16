"use client";

import { useEffect } from "react";
import posthog from "posthog-js";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
    posthog.captureException(error, { boundary: "app", digest: error.digest });
  }, [error]);

  return (
    <Panel title="Something went wrong">
      <p className="text-sm text-[var(--woosh-dull)]/75">
        {error.message || "An unexpected error occurred in the workspace."}
      </p>
      <Button type="button" className="mt-4" onClick={reset}>
        Try again
      </Button>
    </Panel>
  );
}
