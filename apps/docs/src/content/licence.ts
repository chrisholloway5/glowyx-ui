import { GITHUB_URL } from "./site.ts";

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
];

/**
 * The one whole template that stays free. The others move to Pro with `since`, which comes with every
 * licence for commercial use.
 */
export const proTemplates = { free: "software-site", since: "1.1.0" } as const;

/** Where somebody asks for a licence, or for more developers than a plan has. */
export const ASK_FOR_LICENCE = `${GITHUB_URL}/discussions/new?category=q-a&title=Commercial%20licence`;
