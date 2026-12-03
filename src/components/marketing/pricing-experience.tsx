import Link from "next/link";
import { AudienceFaq } from "@/components/marketing/audience/audience-faq";
import { AudienceClose } from "@/components/marketing/audience/audience-close";
import { PRICING_FAQS, PRICING_FEATURES, PRICING_STEPS } from "@/lib/pricing";

/**
 * Percentage-only pricing: one platform fee on each hire, paid by the brand on top of the
 * agreed creator compensation. The rate is configured by Woosh, so it is never printed here.
 */
export function PricingExperience() {
  return (
    <>
      <section className="relative isolate overflow-hidden bg-mkt-bg text-mkt-fg">
        <div aria-hidden className="mkt-pattern absolute inset-0 -z-10 opacity-80" />
        <div className="mx-auto max-w-6xl px-5 pb-6 pt-6 md:px-8 md:pb-8 md:pt-10">
          <p className="mkt-kicker">{"{Pricing}"}</p>
          <h1 className="font-display mt-4 max-w-3xl text-[clamp(1.85rem,8vw,3.75rem)] leading-[1.08] tracking-[-0.03em] text-pretty">
            One platform fee per hire.{" "}
            <span className="text-[#0de3af]">Creators paid in full.</span>
          </h1>
          <p className="mt-4 max-w-xl text-[0.9375rem] leading-6 text-mkt-muted md:mt-5 md:leading-7 md:text-base">
            No subscription. No charge to publish briefs. Brands and agencies
            pay a platform fee on top of the compensation they agree with each
            creator, and see it before they accept.
          </p>
          <div className="mt-6 flex w-full flex-col gap-3 sm:mt-8 sm:w-auto sm:flex-row sm:flex-wrap">
            <Link href="/register?type=brand" className="mkt-cta mkt-cta-primary w-full sm:w-auto">
              Sign up as a brand
            </Link>
            <Link href="/register?type=agency" className="mkt-cta mkt-cta-ghost w-full sm:w-auto">
              Sign up as an agency
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-mkt-bg pb-16 md:pb-24">
        <div className="mx-auto grid max-w-6xl gap-3 px-5 md:grid-cols-3 md:gap-4 md:px-8">
          {PRICING_STEPS.map((step) => (
            <article
              key={step.kicker}
              className="flex min-w-0 flex-col rounded-[1.25rem] border border-mkt-border bg-mkt-inset p-4 sm:p-5"
            >
              <p className="text-[0.75rem] text-mkt-faint">{step.kicker}</p>
              <h2 className="mt-2 font-display text-2xl text-mkt-fg">{step.title}</h2>
              <p className="mt-3 text-sm leading-6 text-mkt-muted">{step.body}</p>
            </article>
          ))}
        </div>
        <div className="mx-auto mt-4 max-w-6xl px-5 md:px-8">
          <div className="rounded-[1.25rem] border border-mkt-border bg-mkt-raised p-4 text-sm leading-6 text-mkt-muted sm:p-5">
            <p className="font-medium text-mkt-fg">What a hire costs</p>
            <p className="mt-1">
              Creator compensation + platform fee (a percentage of that
              compensation) = what your wallet reserves. The creator receives
              the full compensation. The current rate is shown in your
              workspace, and the exact amounts before you accept.
            </p>
          </div>
        </div>
      </section>

      <section className="border-t border-mkt-border bg-mkt-bg py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
          <p className="mkt-kicker">{"{The loop}"}</p>
          <h2 className="font-display mt-4 max-w-2xl text-[clamp(1.65rem,7vw,3rem)] leading-[1.1] text-mkt-fg text-pretty">
            Everything is included.
          </h2>
          <div className="mt-12 grid gap-8 md:grid-cols-2">
            {PRICING_FEATURES.map((item) => (
              <article key={item.kicker} className="border-t border-mkt-border pt-6">
                <p className="text-[0.75rem] text-mkt-faint">{item.kicker}</p>
                <h3 className="mt-2 text-xl font-medium tracking-[-0.02em] text-mkt-fg">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-6 text-mkt-muted">{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <AudienceFaq heading="Pricing questions." items={PRICING_FAQS} />
      <AudienceClose
        title="Creators never see this page."
        lede="They claim the handle, apply, ship, collect. We take 0% of theirs. Brands and agencies pay one platform fee on each hire."
        primaryHref="/register"
        primaryLabel="Sign up"
        secondaryHref="/for-creators"
        secondaryLabel="For creators"
      />
    </>
  );
}
