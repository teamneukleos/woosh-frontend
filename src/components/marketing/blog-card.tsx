import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";
import {
  audienceLabel,
  formatPostDate,
  type BlogPost,
} from "@/lib/blog";

type CardPost = Pick<
  BlogPost,
  "slug" | "title" | "description" | "date" | "image" | "audience"
>;

export function BlogCard({
  post,
  featured = false,
}: {
  post: CardPost;
  featured?: boolean;
}) {
  const seat = audienceLabel(post.audience);

  if (featured) {
    return (
      <Link
        href={`/blog/${post.slug}`}
        className="mkt-lift group grid overflow-hidden rounded-[1.25rem] bg-mkt-raised transition hover:bg-mkt-inset md:grid-cols-2"
      >
        <Image
          src={post.image}
          alt=""
          width={1600}
          height={900}
          quality={95}
          priority
          sizes="(min-width: 768px) 50vw, 100vw"
          className="h-56 w-full object-cover sm:h-72 md:h-full"
        />
        <div className="flex flex-col justify-center px-6 py-8 md:px-8 md:py-10">
          <p className="text-[0.75rem] text-mkt-faint">
            <span className="mkt-accent">{seat}</span>
            <span className="px-2">·</span>
            <time dateTime={post.date}>{formatPostDate(post.date)}</time>
          </p>
          <h2 className="font-display mt-3 text-[clamp(1.5rem,3vw,2.15rem)] leading-[1.15] text-mkt-fg group-hover:text-[var(--mkt-teal)]">
            {post.title}
          </h2>
          <p className="mt-3 max-w-md text-sm leading-6 text-mkt-muted">
            {post.description}
          </p>
          <span className="mkt-accent mt-6 inline-block text-[0.8125rem]">
            Read note
          </span>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={`/blog/${post.slug}`}
      className={cn(
        "mkt-lift group block overflow-hidden rounded-[1.1rem] bg-mkt-raised transition hover:bg-mkt-inset",
      )}
    >
      <Image
        src={post.image}
        alt=""
        width={1200}
        height={675}
        quality={95}
        sizes="(min-width: 640px) 50vw, 100vw"
        className="h-44 w-full object-cover sm:h-52"
      />
      <div className="px-5 py-6">
        <p className="text-[0.75rem] text-mkt-faint">
          <span className="mkt-accent">{seat}</span>
          <span className="px-2">·</span>
          <time dateTime={post.date}>{formatPostDate(post.date)}</time>
        </p>
        <h2 className="font-display mt-2 text-xl text-mkt-fg group-hover:text-[var(--mkt-teal)]">
          {post.title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-mkt-muted">{post.description}</p>
        <span className="mkt-accent mt-4 inline-block text-[0.8125rem]">
          Read note
        </span>
      </div>
    </Link>
  );
}
