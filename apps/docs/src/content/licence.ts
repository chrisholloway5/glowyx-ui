/** What a licence for commercial use costs. */
export interface LicencePlan {
  id: string;
  title: string;
  /** In whole US dollars, paid once. */
  price: number;
  who: string;
  /** What the button says that leads to the checkout. */
  action: string;
  /**
   * The checkout's address at the payment service. Without one the page says how to ask for the licence
   * instead. Any service will do that has a link to its own page: nothing of it runs on ours.
   */
  buy?: string;
}

export const licencePlans: readonly LicencePlan[] = [
  {
    id: "one",
    title: "One developer",
    price: 49,
    who: "For one person who writes the code.",
    action: "Buy for one developer",
    buy: "https://buy.stripe.com/9B6aEXgxK8TE3CsfwEco000",
  },
  {
    id: "team",
    title: "Team",
    price: 149,
    who: "For up to 10 developers in one company.",
    action: "Buy for a team",
    buy: "https://buy.stripe.com/5kQ8wP3KYfi2gpebgoco001",
  },
  {
    id: "company",
    title: "Company",
    price: 499,
    who: "For any number of developers in one company.",
    action: "Buy for a company",
    buy: "https://buy.stripe.com/9B68wPbdqgm62yo5W4co002",
  },
];

/**
 * The one whole template that stays free. The others move to Pro with `since`, which comes with every
 * licence for commercial use.
 */
export const proTemplates = { free: "software-site", since: "1.1.0" } as const;

/** Who sells the licence, as Companies House has it: company 15400700. */
export const company = {
  name: "Progressive Robot Ltd",
  number: "15400700",
  office: "Egerton House, 55 Hoole Road, Chester, England, CH2 3NJ",
  email: "info@progressiverobot.com",
  contact: "https://www.progressiverobot.com/contact/",
  privacy: "https://www.progressiverobot.com/privacy-policy/",
  phone: "+44 1244 911212",
} as const;

/** Where buyers find their order, and get help with a payment. Stripe sells for us under this name. */
export const ONELINK_HELP = "https://support.onelink.com/topics/sold-through-onelink";

/** The days in which a buyer gets the money back without a reason. */
export const REFUND_DAYS = 14;

/** The day on which the terms, the refunds and the privacy page last changed. */
export const TERMS_DAY = "28 December 2026";
