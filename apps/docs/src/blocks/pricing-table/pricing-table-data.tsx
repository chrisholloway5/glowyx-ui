import type { PlanPriceLabels, PlanPriceOwnProps } from "glowyx-ui";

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

/** The language of these texts. Without it the prices would turn into each visitor's own as the page loads. */
export const locale = "en-US";

export const text = {
  title: "Every plan, line by line",
  description: "Nothing here is written smaller than the rest.",
  note: "Prices without sales tax. Change or leave at the end of any month.",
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

/** Two to four. */
export const plans: readonly TablePlan[] = [
  {
    id: "room",
    name: "Room",
    description: "",
    currency: "USD",
    price: "free",
    features: [],
    action: { label: "Start", href: "/start?plan=room" },
  },
  {
    id: "house",
    name: "House",
    description: "",
    currency: "USD",
    prices: { month: 48, year: 480 },
    recommended: true,
    features: [],
    action: { label: "Choose", href: "/start?plan=house" },
  },
  {
    id: "town",
    name: "Town",
    description: "",
    currency: "USD",
    prices: { month: 120, year: 1200 },
    features: [],
    action: { label: "Choose", href: "/start?plan=town" },
  },
];

export const groups: readonly TableGroup[] = [
  {
    name: "Events",
    lines: [
      { name: "Events a year", values: { room: "2", house: "No limit", town: "No limit" } },
      { name: "Houses", values: { room: "1", house: "1", town: "12" } },
      { name: "Board and checklists", values: { room: true, house: true, town: true } },
      {
        name: "Last year's plan as a start",
        about:
          "Copies the jobs, the order and the names. Dates move to the new evening by themselves.",
        values: { room: false, house: true, town: true },
      },
      { name: "Plans to print and hang up", values: { room: true, house: true, town: true } },
    ],
  },
  {
    name: "People",
    lines: [
      { name: "People", values: { room: "No limit", house: "No limit", town: "No limit" } },
      {
        name: "Shifts and swaps",
        about: "Everybody sees their shifts on the phone and can offer a swap. You say yes or no.",
        values: { room: false, house: true, town: true },
      },
      { name: "Roles and approvals", values: { room: false, house: false, town: true } },
    ],
  },
  {
    name: "Money",
    lines: [
      { name: "Hours and costs", values: { room: false, house: true, town: true } },
      {
        name: "One stock of chairs and lights",
        about:
          "Says which house has what on which evening, before two of them need the same ladder.",
        values: { room: false, house: false, town: true },
      },
      { name: "Reports for those who pay", values: { room: false, house: false, town: true } },
    ],
  },
  {
    name: "Help",
    lines: [
      { name: "Guides and films", values: { room: true, house: true, town: true } },
      {
        name: "Answers by email",
        values: { room: "In 3 days", house: "In 1 day", town: "In 2 hours" },
      },
      {
        name: "Somebody to call",
        about: "Every day, from eight in the morning until your last guest has gone.",
        values: { room: false, house: false, town: true },
      },
    ],
  },
];
