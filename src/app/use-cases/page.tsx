import Image from "next/image";
import Link from "next/link";
import { MarketingChrome } from "@/components/marketing/marketing-chrome";
import { AudienceHero } from "@/components/marketing/audience/audience-hero";
import { AudienceFaq } from "@/components/marketing/audience/audience-faq";
import { AudienceClose } from "@/components/marketing/audience/audience-close";
import { marketingPhotos } from "@/components/marketing/cast";
import {
  DiscoveryMock,
  ProductFrame,
  ThreadMock,
  WorkspaceMock,
} from "@/components/marketing/product-frame";
import { HashScroll } from "@/components/marketing/hash-scroll";
import { JsonLd } from "@/components/seo/json-ld";
import { useCaseFaqs } from "@/lib/audience-faq";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbSchema, faqSchemaFrom } from "@/lib/seo-schema";
import { useCases } from "@/lib/use-cases";

export const metadata = pageMetadata({
  title: "UGC, influencer campaigns, and performance partnerships",
  description:
    "Three ways to ship with claimed creators in Nigeria: UGC for paid social, influencer campaigns at scale, and performance-based partnerships. Funded briefs. One thread. 0%.",
  path: "/use-cases",
});

const scenes = [
  {
    id: "ugc-for-ads",
    image: marketingPhotos.ugcKitchen,
    alt: "Nigerian creator filming a cooking tutorial on a phone gimbal",
    position: "object-[center_35%]",
    frameTitle: "woosh.app / campaign thread",
    mock: <ThreadMock />,
  },
  {
    id: "influencer-marketing",
    image: marketingPhotos.whoBrands,
    alt: "Brand operators reviewing an influencer campaign board",
    position: "object-[center_28%]",
    frameTitle: "woosh.app / shortlist",
    mock: <DiscoveryMock heading="Claimed supply" sub="Open brief · funded" />,
  },
  {
    id: "affiliate-marketing",
    image: marketingPhotos.affiliateLagosPair,
    alt: "Lagos creators reviewing a partnership on a phone",
    position: "object-[center_30%]",
    frameTitle: "woosh.app / payout",
    mock: <WorkspaceMock />,
  },
] as const;

const jumpCards = [
  {
    id: "ugc-for-ads",
    image: marketingPhotos.ugcForAds,
    alt: "Nigerian creator filming a makeup tutorial you can run as an ad",
    position: "object-[center_25%]",
  },
  {
    id: "influencer-marketing",
    image: marketingPhotos.whoBrands,
    alt: "Night-time city board for a Nigeria brand campaign",
    position: "object-center",
  },
  {
    id: "affiliate-marketing",
    image: marketingPhotos.affiliateLagos,
    alt: "Lagos pair sharing a product on a phone for a performance partnership",
    position: "object-[center_30%]",
  },
] as const;

export default function UseCasesPage() {
  return (
    <MarketingChrome>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Use cases", path: "/use-cases" },
        ])}
      />
      <JsonLd data={faqSchemaFrom(useCaseFaqs)} />
      <HashScroll />

      <AudienceHero
        kicker="{Use cases}"
        title="Three ways to ship with claimed creators."
        lede="UGC you can run as ads. Influencer campaigns without a new group chat. Performance-shaped partnerships — pay when the work is live. Same wallet. Same thread. We take 0%."
        primaryHref="/register?type=brand"
        primaryLabel="Sign up"
        secondaryHref="/creators"
        secondaryLabel="Hire creators"
        layout="stacked"
      >
        <div className="grid gap-4 md:grid-cols-3">
          {useCases.map((item, index) => {
            const card = jumpCards[index];
            if (!card) return null;
            return (
              <Link
                key={item.id}
                href={`#${item.id}`}
                className="mkt-lift group flex flex-col overflow-hidden rounded-[1.1rem] bg-mkt-inset"
              >
                <Image
                  src={card.image}
                  alt={card.alt}
                  width={1200}
                  height={675}
                  quality={95}
                  sizes="(min-width: 768px) 33vw, 100vw"
                  className={`h-40 w-full object-cover md:h-44 ${card.position}`}
                />
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-[0.65rem] uppercase tracking-wider text-mkt-faint">
                    {String(index + 1).padStart(2, "0")}
                  </p>
                  <p className="mt-2 text-[1.0625rem] font-medium text-mkt-fg group-hover:text-[var(--mkt-teal)]">
                    {item.navLabel}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-mkt-subtle">
                    {item.navDescription}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </AudienceHero>

      {useCases.map((item, index) => {
        const scene = scenes[index];
        if (!scene) return null;
        const reverse = index % 2 === 1;
        return (
          <section
            key={item.id}
            id={item.id}
            className="scroll-mt-[calc(5.5rem+env(safe-area-inset-top))] border-t border-mkt-border py-20 md:py-28"
          >
            <div
              className={`mx-auto grid max-w-6xl items-center gap-10 px-5 md:px-8 lg:grid-cols-2 lg:gap-14 ${
                reverse ? "lg:[&>*:first-child]:order-2" : ""
              }`}
            >
              <div>
                <p className="mkt-kicker">{item.kicker}</p>
                <h2 className="font-display mt-4 text-[clamp(1.85rem,4vw,3rem)] leading-[1.1] text-mkt-fg">
                  {item.title}
                </h2>
                <p className="mt-4 text-sm leading-6 text-mkt-muted">{item.lede}</p>
                <p className="mt-3 text-sm leading-6 text-mkt-subtle">{item.body}</p>
                <ul className="mt-8 grid gap-4">
                  {item.bullets.map((bullet) => (
                    <li key={bullet.title}>
                      <p className="text-sm font-medium text-mkt-fg">{bullet.title}</p>
                      <p className="mt-1 text-sm leading-6 text-mkt-subtle">
                        {bullet.body}
                      </p>
                    </li>
                  ))}
                </ul>
                <div className="mt-8">
                  <Link href={item.ctaHref} className="mkt-cta mkt-cta-primary">
                    {item.ctaLabel}
                  </Link>
                </div>
              </div>
              <div className="relative min-w-0 pb-24 sm:pb-16">
                <div className="relative aspect-[4/5] overflow-hidden rounded-[1.1rem] sm:aspect-[5/4]">
                  <Image
                    src={scene.image}
                    alt={scene.alt}
                    fill
                    quality={95}
                    sizes="(min-width: 1024px) 28rem, 100vw"
                    className={`object-cover ${scene.position}`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#07080c] via-transparent to-transparent" />
                </div>
                <div
                  className={`absolute bottom-4 w-[min(100%,18.5rem)] sm:w-72 ${
                    reverse ? "left-3 sm:-left-2" : "right-3 sm:-right-2"
                  }`}
                >
                  <ProductFrame title={scene.frameTitle}>{scene.mock}</ProductFrame>
                </div>
              </div>
            </div>
          </section>
        );
      })}

      <section className="border-t border-mkt-border bg-[var(--mkt-electric)] py-14 md:py-16">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
          <p className="text-[0.8125rem] font-medium tracking-[0.01em] text-white/75">
            {"{Same loop}"}
          </p>
          <h2 className="font-display mt-3 max-w-2xl text-[clamp(1.85rem,4vw,3rem)] leading-[1.1] text-white">
            Claimed supply. Funded brief. One thread.
          </h2>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-white/80">
            UGC, influencer, or a performance-shaped partnership — the money,
            the people, and the work do not leave the campaign. We take 0%.
          </p>
          <dl className="mt-8 grid max-w-xl gap-3 sm:grid-cols-3">
            {[
              { label: "Supply", value: "Claimed" },
              { label: "Select", value: "After fund" },
              { label: "Fee", value: "0%" },
            ].map((row) => (
              <div key={row.label} className="rounded-xl bg-black/20 px-4 py-3">
                <dt className="text-xs text-white/55">{row.label}</dt>
                <dd className="mt-1 text-sm font-medium text-white">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <AudienceFaq
        heading="Before you pick a motion."
        items={useCaseFaqs}
      />
      <AudienceClose
        title="Fund the brief."
        lede="Hire claimed creators. Keep the work in one thread. Settle when it is live. We take 0%."
        primaryHref="/register?type=brand"
        primaryLabel="Sign up"
        secondaryHref="/for-brands"
        secondaryLabel="For brands"
      />
    </MarketingChrome>
  );
}
