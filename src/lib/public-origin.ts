/**
 * Public origin of the app (e.g. https://joinwoosh.co).
 *
 * Behind a load balancer `request.url` carries the container's own address
 * (http://localhost:3000), so redirects built from it send users to
 * localhost. Prefer the configured app URL, then the proxy's forwarded host.
 */
export function publicOrigin(request: Request) {
  const configured = (
    process.env.AUTH_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    ""
  ).trim();
  if (configured) return new URL(configured).origin;

  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  if (forwardedHost) {
    const proto =
      request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
    return `${proto}://${forwardedHost}`;
  }
  return new URL(request.url).origin;
}
