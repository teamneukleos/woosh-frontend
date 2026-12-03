/**
 * Public pricing copy. Woosh's commercial model is percentage-only:
 *
 * - Brands and agencies pay a platform fee on top of the compensation agreed with each
 *   creator. The fee is a percentage of that agreed compensation, not of the campaign
 *   budget. There is no subscription or brief-volume charge.
 * - Creators receive 100% of their agreed compensation and never pay Woosh.
 * - The rate is configured by Woosh (admin settings), so public copy never states a
 *   number. Brands see the current rate in the workspace when they create a brief, and the
 *   exact fee and total before they accept each creator.
 * - Paystack processing on wallet top-up and payout is separate.
 */

export const PRICING_STEPS = [
  {
    kicker: "01 / Agree",
    title: "Agree the creator’s compensation",
    body: "Publish a brief, invite or take applications, and agree a rate with each creator. Your campaign budget is a plan, not the fee basis.",
  },
  {
    kicker: "02 / Review",
    title: "See the platform fee before you accept",
    body: "Woosh’s platform fee is a percentage of the compensation you agreed. Before you accept, you see compensation, platform fee and the total, and confirm that exact amount.",
  },
  {
    kicker: "03 / Pay",
    title: "Creators are paid in full",
    body: "Accepting reserves the total from your brand wallet. After approval, the creator receives 100% of their agreed compensation. The platform fee is never taken from them.",
  },
] as const;

export const PRICING_FEATURES = [
  {
    kicker: "01 / Find",
    title: "Search who is actually claimed",
    body: "Instagram, TikTok, YouTube — live from the app. Prospects stay labelled until they connect. Nobody types a follower count.",
  },
  {
    kicker: "02 / Brief",
    title: "Publish. Invite. Or both.",
    body: "Publish open, invite-only or hybrid briefs. Creators apply to you, and you agree each creator’s rate in the same place.",
  },
  {
    kicker: "03 / Thread",
    title: "The group chat can rest",
    body: "Drafts, revisions, rights, deadlines — on the campaign. Finance sees the same number marketing just locked.",
  },
  {
    kicker: "04 / Pay",
    title: "Money first. Creators paid in full.",
    body: "Fund the active brand wallet before you pick anyone. Extra brand lines never share a ledger. The creator gets the rate you agree; Woosh’s platform fee is added on top and shown before you accept. Paystack processing is theirs.",
  },
] as const;

export const PRICING_FAQS = [
  {
    q: "How does Woosh charge brands?",
    a: "With one platform fee on each hire: a percentage of the compensation you agree with that creator, paid by the brand in addition to the compensation. There is no subscription and no charge for publishing briefs.",
  },
  {
    q: "Is the fee based on my campaign budget?",
    a: "No. The fee is worked out on the compensation you actually agree with each creator. Your budget only helps you plan.",
  },
  {
    q: "Where do I see the rate and the total?",
    a: "The current platform fee rate is shown in your workspace when you create a brief. Before you accept a creator, you see their compensation, the platform fee and the total, and you confirm that exact amount.",
  },
  {
    q: "Do creators pay?",
    a: "No. Creators never pay Woosh. They claim, apply, ship and collect, and receive 100% of the rate they agree. Paystack may still charge its own payout processing.",
  },
  {
    q: "Can the rate change?",
    a: "Woosh may update its platform fee rate. A change only applies to creators accepted afterwards; the fee on a hire is fixed when you accept it.",
  },
  {
    q: "What’s the difference between brands and agencies?",
    a: "A brand account is your organisation; extra brand lines each get their own wallet. An agency account runs client brands whose money must not mix. The platform fee works the same way for both.",
  },
] as const;
