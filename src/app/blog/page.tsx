import { MarketingChrome } from "@/components/marketing/marketing-chrome";
import { BlogCard } from "@/components/marketing/blog-card";
import { Surface } from "@/components/surface";
import { JsonLd } from "@/components/seo/json-ld";
import { blogSchema, breadcrumbSchema } from "@/lib/seo-schema";
import { pageMetadata } from "@/lib/seo";
import { BLOG_PLACEHOLDER_IMAGE, listPublishedPosts } from "@/lib/blog";

export const metadata = pageMetadata({
  title: "Blog",
  description:
    "How Nigeria actually runs a brief: claimed socials, funded selection, payouts, brand vs agency, one thread.",
  path: "/blog",
  image: BLOG_PLACEHOLDER_IMAGE,
});

export default function BlogIndexPage() {
  const posts = listPublishedPosts();
  const [featured, ...rest] = posts;

  return (
    <Surface name="marketing">
      <MarketingChrome>
        <JsonLd data={blogSchema()} />
        <JsonLd
          data={breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Blog", path: "/blog" },
          ])}
        />
        <div className="mkt-pattern">
          <section className="mx-auto max-w-6xl px-5 pb-24 pt-8 md:px-8 md:pt-10">
            <p className="mkt-kicker">Notes</p>
            <h1 className="font-display mt-4 max-w-[18ch] text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.08] tracking-[-0.03em] text-mkt-fg">
              How the brief survives the street.
            </h1>
            <p className="mt-6 max-w-xl text-[0.9375rem] leading-7 text-mkt-muted md:text-base">
              Claimed supply. Funded selection. Payouts. The thread. Notes — not
              invented case studies.
            </p>

            {featured ? (
              <div className="mt-14">
                <BlogCard post={featured} featured />
              </div>
            ) : null}

            {rest.length > 0 ? (
              <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {rest.map((post) => (
                  <li key={post.slug}>
                    <BlogCard post={post} />
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        </div>
      </MarketingChrome>
    </Surface>
  );
}
