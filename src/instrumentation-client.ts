import posthog from "posthog-js";

/**
 * PostHog product analytics. Runs once before the app becomes interactive
 * (Next.js instrumentation-client convention).
 *
 * - Pageviews / pageleaves on every App Router navigation (engagement, retention)
 * - UTM + referrer stored as initial person properties (acquisition)
 * - Autocapture, heatmaps, rage/dead clicks, session replay (experience)
 * - Unhandled errors + Web Vitals (quality)
 *
 * Events go through the /ingest rewrite in next.config.ts so ad blockers
 * don't drop them. Disabled when NEXT_PUBLIC_POSTHOG_KEY is empty.
 */
const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;

if (key) {
  try {
    posthog.init(key, {
      api_host: "/ingest",
      ui_host:
        process.env.NEXT_PUBLIC_POSTHOG_UI_HOST || "https://us.posthog.com",
      defaults: "2026-08-30",
      person_profiles: "identified_only",
      capture_exceptions: true,
      capture_performance: { web_vitals: true },
      session_recording: {
        maskAllInputs: true,
        maskTextSelector: "[data-ph-mask]",
      },
      debug: process.env.NODE_ENV === "development",
    });
  } catch (error) {
    console.warn("PostHog failed to initialise", error);
  }
}
