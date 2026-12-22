const RESERVED = new Set([
  "new",
  "search",
  "index",
  "all",
  "hire",
  "me",
  "profile",
]);

export function slugifyCreatorName(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return slug || "creator";
}

export function parsePublicSlug(value: string): string {
  const slug = slugifyCreatorName(value);
  if (RESERVED.has(slug) || slug.length < 2) {
    throw new Error("Choose a different public URL.");
  }
  return slug;
}

export function publicCreatorPath(slug: string) {
  return `/creators/${slug}`;
}

export function creatorHirePath(id: string, type: "claimed" | "prospect") {
  return `/app/creators/${id}?type=${type}`;
}

export function nextAvailableSlug(base: string, taken: Iterable<string>) {
  const used = new Set(taken);
  const first = RESERVED.has(base) ? `${base}-creator` : base;
  if (!used.has(first)) return first;
  for (let i = 2; i < 500; i += 1) {
    const candidate = `${base}-${i}`;
    if (!used.has(candidate)) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export function socialProfileUrl(channel: string, handle: string) {
  const clean = handle.replace(/^@+/, "");
  if (channel === "INSTAGRAM") return `https://www.instagram.com/${clean}`;
  if (channel === "TIKTOK") return `https://www.tiktok.com/@${clean}`;
  if (channel === "YOUTUBE") return `https://www.youtube.com/@${clean}`;
  return null;
}
