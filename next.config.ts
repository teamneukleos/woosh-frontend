import type { NextConfig } from "next";
import path from "node:path";

// PostHog reverse proxy: the browser sends to /ingest on our own origin, so
// ad blockers don't drop analytics. Region host: us.i.posthog.com or eu.i.posthog.com.
const posthogHost = (
  process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com"
).replace(/\/$/, "");
const posthogAssetsHost = posthogHost.replace(".i.posthog.com", "-assets.i.posthog.com");

const nextConfig: NextConfig = {
  // PostHog API paths end in a slash; don't let Next redirect them.
  skipTrailingSlashRedirect: true,
  images: {
    qualities: [75, 95, 100],
  },
  turbopack: {
    root: path.join(__dirname),
  },
  async redirects() {
    return [
      {
        source: "/api/auth/verify-email",
        destination: "/verify-email",
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/ingest/static/:path*",
        destination: `${posthogAssetsHost}/static/:path*`,
      },
      {
        source: "/ingest/array/:path*",
        destination: `${posthogAssetsHost}/array/:path*`,
      },
      {
        source: "/ingest/:path*",
        destination: `${posthogHost}/:path*`,
      },
    ];
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "110mb",
    },
  },
};

export default nextConfig;
