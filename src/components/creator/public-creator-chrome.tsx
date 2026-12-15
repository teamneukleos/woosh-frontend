import { BrandFooter } from "@/components/marketing/brand-footer";
import { BrandNav } from "@/components/marketing/brand-nav";
import { Surface } from "@/components/surface";
import Link from "next/link";

export function PublicCreatorChrome({
  children,
  flush = false,
  footerPad = false,
}: {
  children: React.ReactNode;
  flush?: boolean;
  footerPad?: boolean;
}) {
  return (
    <Surface name="marketing">
      <div className="min-h-screen bg-mkt-bg text-mkt-fg">
        <BrandNav overMedia={flush} />
        <main
          className={
            flush ? undefined : "pt-[calc(5.5rem+env(safe-area-inset-top))]"
          }
        >
          {children}
        </main>
        <div className={footerPad ? "pb-[calc(5.75rem+env(safe-area-inset-bottom))] md:pb-24" : undefined}>
          <BrandFooter />
        </div>
      </div>
    </Surface>
  );
}

export function PublicHireBar({
  name,
  href,
  loginHref,
  label,
}: {
  name: string;
  href: string;
  loginHref?: string;
  label: string;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-mkt-border bg-mkt-nav px-5 py-3 backdrop-blur-2xl pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-8 md:py-3.5">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <p className="hidden min-w-0 flex-1 text-sm text-mkt-muted sm:block">
          Book {name} on a funded brief. Fast payment. 0% on the rate.
        </p>
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <Link
            href={href}
            className="mkt-cta mkt-cta-primary min-w-0 flex-1 sm:flex-none"
          >
            {label}
          </Link>
          {loginHref ? (
            <Link href={loginHref} className="mkt-cta mkt-cta-ghost shrink-0">
              Sign in
            </Link>
          ) : null}
          <Link
            href="/creators"
            className="shrink-0 text-sm font-medium text-mkt-muted transition hover:text-mkt-fg"
          >
            All creators
          </Link>
        </div>
      </div>
    </div>
  );
}
