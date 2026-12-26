import type { PlanPriceLabels, PlanPriceOwnProps } from "glowyx-ui";
import { contents, type PlanId, priceNote, prices, priceText } from "@/content/prices";

export { locale } from "@/content/prices";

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

export const text = {
  title: "Pay for the house, not for each helper",
  description: "Take the smallest that fits. Change or leave at the end of any month.",
  note: priceNote,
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

/** Who each plan is for. */
const descriptions: Readonly<Record<PlanId, string>> = {
  room: "For a reading now and then, or the summer party.",
  house: "For a team that opens its doors every week.",
  town: "For several houses, or one night in all of them.",
};

/** What a plan has more of than the one before it. */
const added = (id: PlanId, before: PlanId | undefined) =>
  contents
    .flatMap(({ lines }) => lines)
    .filter(({ values }) => values[id] && values[id] !== (before && values[before]))
    .map(({ name, values: { [id]: value } }) =>
      typeof value === "string" ? { text: `${name}:`, value } : { text: name },
    );

/** One card for each plan in content/prices.ts, which has its price and what is in it. */
export const plans: readonly PricePlan[] = Object.values(prices).map((price, index, all) => {
  const before = all[index - 1];
  return {
    ...price,
    description: descriptions[price.id],
    includes: before?.name,
    features: added(price.id, before?.id),
    action: {
      label: priceText(price) === "free" ? "Start for nothing" : `Choose ${price.name}`,
      href: price.href,
    },
  };
});
