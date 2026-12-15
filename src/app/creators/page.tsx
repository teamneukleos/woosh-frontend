import { connection } from "next/server";
import { PublicCreatorChrome } from "@/components/creator/public-creator-chrome";
import {
  PublicCreatorDirectory,
  type HireCreator,
} from "@/components/creator/public-creator-directory";
import { JsonLd } from "@/components/seo/json-ld";
import type { DiscoveryItem } from "@/domains/creator/prospects";
import { PUBLIC_HIRE_PAGE_SIZE, toHireCreator } from "@/domains/creator/public-hire";
import { publicApi, ApiError } from "@/lib/api";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbSchema } from "@/lib/seo-schema";

export const metadata = pageMetadata({
  title: "Hire creators in Nigeria",
  description:
    "Claimed Instagram, TikTok and YouTube. Bios, work, and a hire path into a funded brief on Woosh.",
  path: "/creators",
});

export default async function PublicCreatorsIndexPage() {
  // Published profiles must be read at request time, not during deployment.
  await connection();
  let directory: HireCreator[] = [];
  try {
    const page = await publicApi<{ items: Array<DiscoveryItem & { slug?: string }> }>(
      `/public/creators?limit=${PUBLIC_HIRE_PAGE_SIZE}`,
    );
    directory = page.items.slice(0, PUBLIC_HIRE_PAGE_SIZE).map(toHireCreator);
  } catch (error) {
    if (!(error instanceof ApiError) && !(error instanceof TypeError)) throw error;
  }

  return (
    <PublicCreatorChrome>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Hire", path: "/creators" },
        ])}
      />
      <section className="relative isolate overflow-hidden px-5 pb-10 pt-4 md:px-8 md:pb-12 md:pt-6">
        <div
          aria-hidden
          className="mkt-pattern pointer-events-none absolute inset-0 -z-10 opacity-80"
        />
        <div className="mx-auto max-w-6xl">
          <h1 className="font-display max-w-3xl text-[clamp(2.6rem,14vw,6rem)] leading-[0.9] tracking-[-0.06em] text-mkt-fg">
            Hire who is <span className="mkt-accent">real.</span>
          </h1>
          <p className="mt-6 max-w-xl text-[0.98rem] leading-7 text-mkt-muted">
            Claimed Instagram, TikTok and YouTube. The work is on the page. The
            brief, the thread and the money stay on Woosh.
          </p>
        </div>
      </section>

      {directory.length ? (
        <PublicCreatorDirectory creators={directory} />
      ) : (
        <p className="mx-auto max-w-6xl px-5 pb-24 text-sm text-mkt-muted md:px-8">
          No public creators yet.
        </p>
      )}
    </PublicCreatorChrome>
  );
}
