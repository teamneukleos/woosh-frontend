import { describe, expect, it } from "vitest";
import {
  creatorHirePath,
  nextAvailableSlug,
  parsePublicSlug,
  slugifyCreatorName,
  socialProfileUrl,
} from "@/lib/creator-slug";

describe("slugifyCreatorName", () => {
  it("turns a display name into a hireable URL slug", () => {
    expect(slugifyCreatorName("Chioma Okeke")).toBe("chioma-okeke");
  });

  it("strips punctuation and accents", () => {
    expect(slugifyCreatorName("Amaka Eze!")).toBe("amaka-eze");
    expect(slugifyCreatorName("Séyi Skin")).toBe("seyi-skin");
  });

  it("falls back when the name has no letters", () => {
    expect(slugifyCreatorName("***")).toBe("creator");
  });
});

describe("creatorHirePath", () => {
  it("carries the creator type, so unclaimed creators open as prospects", () => {
    expect(creatorHirePath("abc", "prospect")).toBe(
      "/app/creators/abc?type=prospect",
    );
    expect(creatorHirePath("abc", "claimed")).toBe(
      "/app/creators/abc?type=claimed",
    );
  });
});

describe("nextAvailableSlug", () => {
  it("keeps the base slug when it is free", () => {
    expect(nextAvailableSlug("chioma-okeke", [])).toBe("chioma-okeke");
  });

  it("increments when the name is already taken", () => {
    expect(nextAvailableSlug("chioma-okeke", ["chioma-okeke"])).toBe(
      "chioma-okeke-2",
    );
  });

  it("avoids reserved directory paths", () => {
    expect(nextAvailableSlug("new", [])).toBe("new-creator");
  });
});

describe("parsePublicSlug", () => {
  it("accepts a clean slug", () => {
    expect(parsePublicSlug("Lola Moves")).toBe("lola-moves");
  });

  it("rejects reserved paths", () => {
    expect(() => parsePublicSlug("hire")).toThrow(/different public URL/);
  });
});

describe("socialProfileUrl", () => {
  it("builds claimed-channel URLs", () => {
    expect(socialProfileUrl("INSTAGRAM", "chioma.okeke")).toBe(
      "https://www.instagram.com/chioma.okeke",
    );
    expect(socialProfileUrl("TIKTOK", "@chioma")).toBe(
      "https://www.tiktok.com/@chioma",
    );
  });
});
