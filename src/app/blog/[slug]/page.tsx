import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MarketingChrome } from "@/components/marketing/marketing-chrome";
import { BlogCard } from "@/components/marketing/blog-card";
import { Surface } from "@/components/surface";
import { JsonLd } from "@/components/seo/json-ld";
import { blogPostingSchema, breadcrumbSchema } from "@/lib/seo-schema";
import { pageMetadata } from "@/lib/seo";
import {
  audienceCta,
  audienceLabel,
  formatPostDate,
  getPublishedPost,
  listPublishedPosts,
  relatedPosts,
} from "@/lib/blog";

type PageProps = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return listPublishedPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const post = getPublishedPost(slug);
  if (!post) return {};
  return pageMetadata({
    title: post.title,
    description: post.description,
    path: `/blog/${post.slug}`,
    type: "article",
    publishedTime: post.date,
    image: post.image,
  });
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = getPublishedPost(slug);
  if (!post) notFound();

  const others = relatedPosts(post.slug, post.audience);
  const cta = audienceCta(post.audience);

  return (
    <Surface name="marketing">
      <MarketingChrome>
        <JsonLd data={blogPostingSchema(post)} />
        <JsonLd
          data={breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Blog", path: "/blog" },
            { name: post.title, path: `/blog/${post.slug}` },
          ])}
        />
        <article className="relative isolate overflow-hidden">
          <div
            aria-hidden
            className="mkt-pattern pointer-events-none absolute inset-0 -z-10 opacity-80"
          />
          <header className="mx-auto max-w-6xl px-5 pt-8 md:px-8 md:pt-10">
            <p className="mkt-kicker">{audienceLabel(post.audience)}</p>
            <p className="mt-3 text-[0.75rem] text-mkt-faint">
              <Link href="/blog" className="mkt-link">
                All notes
              </Link>
              <span className="px-2">·</span>
              <time dateTime={post.date}>{formatPostDate(post.date)}</time>
            </p>
            <h1 className="font-display mt-4 max-w-4xl text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.08] tracking-[-0.03em] text-mkt-fg">
              {post.title}
            </h1>
            <p className="mt-6 max-w-2xl text-[0.9375rem] leading-7 text-mkt-muted md:text-base">
              {post.description}
            </p>
            <Image
              src={post.image}
              alt=""
              width={1600}
              height={900}
              quality={95}
              priority
              sizes="(min-width: 1152px) 1152px, 100vw"
              className="mt-10 h-auto max-h-[28rem] w-full rounded-[1.25rem] object-cover"
            />
          </header>

          <div className="mx-auto max-w-3xl px-5 pb-12 pt-10 md:px-8">
            <div
              className="mkt-prose"
              dangerouslySetInnerHTML={{ __html: post.html }}
            />
          </div>

          <div className="mx-auto max-w-6xl px-5 pb-24 md:px-8">
            <div className="flex flex-col gap-4 rounded-[1.25rem] border border-mkt-border bg-mkt-inset px-5 py-8 sm:flex-row sm:items-end sm:justify-between sm:px-8">
              <div className="max-w-lg">
                <p className="mkt-kicker">Next</p>
                <p className="mt-2 text-lg font-medium text-mkt-fg">
                  {cta.registerLabel}
                </p>
                <p className="mt-1 text-sm leading-6 text-mkt-subtle">
                  Same loop. Different seat.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href={cta.registerHref} className="mkt-cta mkt-cta-primary">
                  {cta.registerLabel}
                </Link>
                <Link href={cta.href} className="mkt-cta mkt-cta-ghost">
                  {cta.label}
                </Link>
              </div>
            </div>

            {others.length > 0 ? (
              <aside className="mt-16">
                <p className="mkt-kicker">Other notes</p>
                <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {others.map((item) => (
                    <li key={item.slug}>
                      <BlogCard post={item} />
                    </li>
                  ))}
                </ul>
              </aside>
            ) : null}
          </div>
        </article>
      </MarketingChrome>
    </Surface>
  );
}
