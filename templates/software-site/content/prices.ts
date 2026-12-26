import type { PlanPriceOwnProps } from "glowyx-ui";
import { formatMoney, type MoneyAmount } from "glowyx-ui/money";
import { startWith } from "./site";

type Plan = PlanPriceOwnProps["plan"];

/** How prices are written. Another currency goes here, and nowhere else. */
export const locale = "en-US";
const currency = "USD";

export type Period = "month" | "year";

/** The name, the price and the way on. What a plan holds stands with the cards and the table. */
interface Price extends Pick<Plan, "id" | "name" | "currency" | "price" | "recommended"> {
  /** What a month costs, and what is charged for a whole year. Without them, `price` says "free" or "custom". */
  prices?: Partial<Record<Period, MoneyAmount>>;
  href: string;
}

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

/** A price in a sentence, by the rules of the cards: "free", "$48 a month", "$480 a year", "price on request". */
export function priceText(
  { price, prices: sums }: Pick<Price, "price" | "prices">,
  chosen: Period = "month",
): string {
  // A plan without a price for the period that somebody has chosen shows the one that it has.
  const order: Period[] = [chosen, "month", "year"];
  const period = order.find((each) => sums?.[each] !== undefined);
  const sum = period && sums?.[period];
  if (price === "free" || Number(sum) === 0) return "free";
  if (!sum) return "price on request";
  return `${formatMoney(sum, { currency, locale, trimZeros: true })} a ${period}`;
}
