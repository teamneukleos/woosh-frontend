import { useCases } from "@/lib/use-cases";

export type MarketingNavLeaf = {
  href: string;
  label: string;
  description?: string;
};

export type MarketingNavGroup = {
  kind: "group";
  id: string;
  label: string;
  href?: string;
  items: readonly MarketingNavLeaf[];
};

export type MarketingNavLink = {
  kind: "link";
  href: string;
  label: string;
};

export type MarketingNavItem = MarketingNavGroup | MarketingNavLink;

export const marketingNav: readonly MarketingNavItem[] = [
  {
    kind: "group",
    id: "use-cases",
    label: "Use cases",
    href: "/use-cases",
    items: [
      {
        href: "/use-cases",
        label: "Overview",
        description: "UGC, influencer, and performance-shaped partnerships.",
      },
      ...useCases.map((item) => ({
        href: item.href,
        label: item.navLabel,
        description: item.navDescription,
      })),
    ],
  },
  {
    kind: "group",
    id: "for-you",
    label: "For you",
    items: [
      {
        href: "/for-brands",
        label: "Brands",
        description: "Fund a brief. Hire claimed creators.",
      },
      {
        href: "/for-creators",
        label: "Creators",
        description: "Claim the handle. Get paid. We take 0%.",
      },
      {
        href: "/for-agencies",
        label: "Agencies",
        description: "Every client. Their own wallet.",
      },
    ],
  },
  { kind: "link", href: "/creators", label: "Hire" },
  { kind: "link", href: "/pricing", label: "Pricing" },
  { kind: "link", href: "/blog", label: "Blog" },
];

export const marketingFooterProduct: readonly MarketingNavLeaf[] = [
  { href: "/use-cases", label: "Use cases" },
  { href: "/#how", label: "How it works" },
  { href: "/for-brands", label: "For brands" },
  { href: "/for-creators", label: "For creators" },
  { href: "/creators", label: "Hire" },
  { href: "/for-agencies", label: "For agencies" },
  { href: "/pricing", label: "Pricing" },
  { href: "/blog", label: "Blog" },
];

export function navPath(href: string) {
  return href.split("#")[0] ?? href;
}

export function isMarketingNavCurrent(pathname: string, href: string) {
  if (href.startsWith("/#")) return false;
  const path = navPath(href);
  if (!path || path === "/") return false;
  return pathname === path || pathname.startsWith(`${path}/`);
}

export function isMarketingGroupCurrent(
  pathname: string,
  group: MarketingNavGroup,
) {
  if (group.href && isMarketingNavCurrent(pathname, group.href)) return true;
  return group.items.some((item) => isMarketingNavCurrent(pathname, item.href));
}
