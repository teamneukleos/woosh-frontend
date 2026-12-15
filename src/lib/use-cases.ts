export type UseCase = {
  id: string;
  href: string;
  navLabel: string;
  navDescription: string;
  kicker: string;
  title: string;
  lede: string;
  body: string;
  bullets: { title: string; body: string }[];
  ctaHref: string;
  ctaLabel: string;
};

export const useCases: UseCase[] = [
  {
    id: "ugc-for-ads",
    href: "/use-cases#ugc-for-ads",
    navLabel: "UGC for Ads",
    navDescription: "Creator content for paid social",
    kicker: "{UGC for Ads}",
    title: "Creator content you can actually run as ads.",
    lede: "Hire claimed creators to make the clip. You run it on Meta, TikTok, YouTube.",
    body: "Usage lives on the brief — not in a WhatsApp thread. The work lands in one campaign. You pay when it is approved. We take 0%.",
    bullets: [
      {
        title: "Claimed supply",
        body: "Instagram, TikTok, YouTube connected to the profile. You are not buying a typed follower count.",
      },
      {
        title: "Rights on the brief",
        body: "Whitelisting, usage window, and the cut you need — agreed before anyone shoots.",
      },
      {
        title: "One thread",
        body: "Drafts, revisions, and the live file stay on the campaign. The group chat can rest.",
      },
    ],
    ctaHref: "/register?type=brand",
    ctaLabel: "Fund a UGC brief",
  },
  {
    id: "influencer-marketing",
    href: "/use-cases#influencer-marketing",
    navLabel: "Influencer Marketing",
    navDescription: "Run campaigns at scale",
    kicker: "{Influencer Marketing}",
    title: "Run the roster without a new group chat.",
    lede: "Open the street. Invite the room. Or both. Same wallet. Same rules.",
    body: "Shortlist from live reach. Scale the campaign without a spreadsheet of handles and a new WhatsApp per creator.",
    bullets: [
      {
        title: "Open, invite, hybrid",
        body: "Publish to discovery, invite claimed profiles, or keep a core roster and still take applications.",
      },
      {
        title: "Fund, then select",
        body: "Draft empty-handed. Accept only when the money is in the wallet. Finance sees the same number.",
      },
      {
        title: "Metrics after go-live",
        body: "The campaign holds the work and the numbers. Not a slide deck assembled a week later.",
      },
    ],
    ctaHref: "/creators",
    ctaLabel: "Hire creators",
  },
  {
    id: "affiliate-marketing",
    href: "/use-cases#affiliate-marketing",
    navLabel: "Affiliate Marketing",
    navDescription: "Performance-based partnerships",
    kicker: "{Affiliate Marketing}",
    title: "Pay for the post that went live.",
    lede: "Performance-shaped partnerships — not a handshake, not a CPA pixel.",
    body: "Woosh is not an affiliate network. You fund the brief, pick claimed creators, and settle when the work is approved. Money moves on delivery. Campaign metrics sit on the campaign.",
    bullets: [
      {
        title: "Funded, not promised",
        body: "There is no “we will pay after they post”. The rate leaves the wallet when you accept.",
      },
      {
        title: "People you can find again",
        body: "Claimed handles, live reach, work in the thread. Not a one-off DM that disappears.",
      },
      {
        title: "0% platform fee",
        body: "The rate on the brief is the rate that settles. Naira. Fast payout to a verified NUBAN.",
      },
    ],
    ctaHref: "/pricing",
    ctaLabel: "See pricing",
  },
];
