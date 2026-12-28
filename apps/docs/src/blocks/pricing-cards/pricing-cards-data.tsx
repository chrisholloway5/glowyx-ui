import type { PlanPriceLabels, PlanPriceOwnProps } from "glowyx-ui";

/**
 * A plan has `prices` by the month and by the year, or in their place `price: "free"` or
 * `price: "custom"`. All sums that the page shows are worked out from them.
 */
export type PricePlan = PlanPriceOwnProps["plan"] & {
  /** The plan that is in it as well: "Everything in House, and" stands above its list. */
  includes?: string;
};

/** The words of the controls, and those around a price. */
export interface PricingCardsLabels extends Partial<PlanPriceLabels> {
  /** In the badge of the plan with `recommended`. */
  recommended: string;
  /** Above the list of a plan that holds another. */
  includes: (plan: string) => string;
  /** On a phone, on the button below the first five points. */
  more: (count: number) => string;
  /** The choice between paying by the month and by the year: its name, its two sides and what a year saves. */
  period: string;
  month: string;
  year: string;
  saving: (percent: string, upTo: boolean) => string;
  /** What a screen reader hears when the prices have changed. */
  changed: (period: "month" | "year") => string;
}

/** The language of these texts. Without it the prices would turn into each visitor's own as the page loads. */
export const locale = "en-US";

export const text = {
  title: "Pay for the house, not for each helper",
  description:
    "Every plan holds as many people as you have. Change or leave at the end of any month.",
  note: "Prices without sales tax. Pay by the year and get two months for nothing.",
};

export const labels: PricingCardsLabels = {
  recommended: "Recommended",
  includes: (plan) => `Everything in ${plan}, and`,
  more: (count) => (count === 1 ? "Show 1 more" : `Show ${count} more`),
  period: "Billing period",
  month: "Monthly",
  year: "Yearly",
  saving: (percent, upTo) => (upTo ? `Save up to ${percent}` : `Save ${percent}`),
  changed: (period) => `Prices for ${period === "year" ? "yearly" : "monthly"} billing shown`,
  free: "Free",
  freeCharge: "Nothing to pay",
  custom: "Let's talk",
  customCharge: "Price on request",
  perMonth: (unit) => (unit ? `per ${unit}, per month` : "per month"),
  monthly: "Billed monthly, cancel any time",
  yearly: (price, unit) => `Billed ${price}${unit ? ` per ${unit}` : ""} once a year`,
};

/** One to four, the cheapest first. The addresses get the chosen period: `/start?plan=house&period=year`. */
export const plans: readonly PricePlan[] = [
  {
    id: "room",
    name: "Room",
    description: "For a reading now and then, or the summer party.",
    currency: "USD",
    price: "free",
    features: [
      { text: "Two events a year" },
      { text: "Board and checklists" },
      { text: "Reminders by email" },
      { text: "Plans to print and hang up" },
    ],
    action: { label: "Start for nothing", href: "/start?plan=room" },
  },
  {
    id: "house",
    name: "House",
    description: "For a team that opens its doors every week.",
    currency: "USD",
    prices: { month: 48, year: 480 },
    recommended: true,
    includes: "Room",
    features: [
      { text: "Events without a limit" },
      { text: "Calendar with shifts and swaps" },
      { text: "Last year's plan as a start" },
      { text: "Hours and costs" },
      { text: "Works without a connection" },
      { text: "Answers within a working day" },
    ],
    action: { label: "Choose House", href: "/start?plan=house" },
  },
  {
    id: "town",
    name: "Town",
    description: "For several houses, or one night in all of them.",
    currency: "USD",
    prices: { month: 120, year: 1200 },
    includes: "House",
    features: [
      { text: "Up to twelve houses" },
      { text: "One stock of chairs and lights" },
      { text: "Roles and approvals" },
      { text: "Reports for those who pay" },
      { text: "Somebody to call, also at night" },
    ],
    action: { label: "Choose Town", href: "/start?plan=town" },
  },
];
