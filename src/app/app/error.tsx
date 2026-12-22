"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";

export default function AppError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Panel title="Something went wrong">
      <p className="text-sm text-[var(--woosh-dull)]/75">
        This page failed to load. Try again, or pick another page from the menu.
      </p>
      {error.digest ? (
        <p className="mt-2 text-xs text-[var(--text-muted)]">
          Error reference: {error.digest}
        </p>
      ) : null}
      <Button type="button" className="mt-4" onClick={() => retry()}>
        Try again
      </Button>
    </Panel>
  );
}
