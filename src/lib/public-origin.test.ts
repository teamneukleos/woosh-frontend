import { afterEach, describe, expect, it, vi } from "vitest";
import { publicOrigin } from "./public-origin";

afterEach(() => vi.unstubAllEnvs());

const internal = (headers: Record<string, string> = {}) =>
  new Request("http://localhost:3000/verify-email?token=abc", { headers });

describe("publicOrigin", () => {
  it("uses AUTH_URL instead of the container address", () => {
    vi.stubEnv("AUTH_URL", "https://joinwoosh.co/");
    expect(publicOrigin(internal())).toBe("https://joinwoosh.co");
  });

  it("falls back to the forwarded host", () => {
    vi.stubEnv("AUTH_URL", "");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    expect(
      publicOrigin(internal({ "x-forwarded-host": "joinwoosh.co", "x-forwarded-proto": "https" })),
    ).toBe("https://joinwoosh.co");
  });

  it("uses the request URL when nothing else is known", () => {
    vi.stubEnv("AUTH_URL", "");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    expect(publicOrigin(internal())).toBe("http://localhost:3000");
  });
});
