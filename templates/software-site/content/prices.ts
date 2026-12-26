import type { PlanPriceOwnProps } from "glowyx-ui";
import { startWith } from "./site";

type Plan = PlanPriceOwnProps["plan"];

/** How prices are written. Another currency goes here, and nowhere else. */
export const locale = "en-US";
const currency = "USD";

/** The name, the price and the way on. What a plan holds stands with the cards and the table. */
type Price = Pick<Plan, "id" | "name" | "currency" | "price" | "prices" | "recommended"> & {
  href: string;
};

/** Every price of the site, once, the cheapest plan first. */
export const prices = {
  room: { id: "room", name: "Room", currency, price: "free", href: startWith("room") },
  house: {
    id: "house",
    name: "House",
    currency,
    prices: { month: 48, year: 480 },
    recommended: true,
    href: startWith("house"),
  },
  town: {
    id: "town",
    name: "Town",
    currency,
    prices: { month: 120, year: 1200 },
    href: startWith("town"),
  },
} satisfies Record<string, Price>;

export type PlanId = keyof typeof prices;

export type Period = "month" | "year";

/** A price in a sentence: "free", "$48 a month", or "$480 a year". */
export function priceText(id: PlanId, period: Period = "month"): string {
  const price: Price = prices[id];
  if (!price.prices) return "free";
  const sum = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  });
  return `${sum.format(price.prices[period])} a ${period}`;
}
