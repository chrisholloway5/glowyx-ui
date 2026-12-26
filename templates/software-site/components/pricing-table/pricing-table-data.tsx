import type { PlanPriceLabels, PlanPriceOwnProps } from "glowyx-ui";
import { priceNote, prices, priceText } from "@/content/prices";

/** What is in each plan stands beside the prices. */
export { contents as groups, locale } from "@/content/prices";

/** A plan has `prices` by the month and by the year, or `price: "free"` or `price: "custom"` in their place. */
export type TablePlan = PlanPriceOwnProps["plan"];

export interface TableLine {
  name: string;
  /** A sentence more, for a line that needs it. */
  about?: string;
  /** By the plan's id: whether it is in it, or how much of it. A plan that is left out hasn't got it. */
  values: Readonly<Record<string, boolean | string>>;
}

export interface TableGroup {
  name: string;
  lines: readonly TableLine[];
}

/** The words of the controls, those around a price, and those for screen readers. */
export interface PricingTableLabels extends Partial<PlanPriceLabels> {
  /** The table's name for screen readers. */
  caption: string;
  /** Above the first column, for screen readers. */
  feature: string;
  onlyDifferences: string;
  /** Above the plan with `recommended`. */
  recommended: string;
  /** What a check and a dash mean, for screen readers. */
  included: string;
  notIncluded: string;
  /** The button beside a line with a sentence more. */
  about: (line: string) => string;
  /** The two lists on a phone, which choose what is compared. */
  choose: (place: 1 | 2) => string;
  /** The choice between paying by the month and by the year: its name, its two sides and what a year saves. */
  period: string;
  month: string;
  year: string;
  saving: (percent: string, upTo: boolean) => string;
  /** What a screen reader hears when the prices have changed. */
  changed: (period: "month" | "year") => string;
}

export const text = {
  title: "Every plan, line by line",
  description: "Nothing here is written smaller than the rest.",
  note: priceNote,
};

export const labels: PricingTableLabels = {
  caption: "What each plan holds",
  feature: "Feature",
  onlyDifferences: "Only what differs",
  recommended: "Recommended",
  included: "Included",
  notIncluded: "Not included",
  about: (line) => `About ${line.charAt(0).toLowerCase()}${line.slice(1)}`,
  choose: (place) => (place === 1 ? "First plan" : "Second plan"),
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

/** Two to four. Their prices stand in content/prices.ts. */
export const plans: readonly TablePlan[] = Object.values(prices).map((price) => ({
  ...price,
  description: "",
  features: [],
  action: { label: priceText(price) === "free" ? "Start" : "Choose", href: price.href },
}));
