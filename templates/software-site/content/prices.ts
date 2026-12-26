import type { PlanPriceOwnProps } from "glowyx-ui";
import { formatMoney, type MoneyAmount } from "glowyx-ui/money";
import { features } from "./features";
import { site, startWith } from "./site";

type Plan = PlanPriceOwnProps["plan"];

/** How prices are written. Another currency goes here, and nowhere else. */
export const locale = "en-US";
const currency = "USD";
/** Stands below the prices. */
export const priceNote = "Prices without sales tax.";

export type PlanId = "room" | "house" | "town";
export type Period = "month" | "year";

/** The name, the price and the way on. */
interface Price extends Pick<Plan, "id" | "name" | "currency" | "price" | "recommended"> {
  /** What a month costs, and what is charged for a whole year. Without them, `price` says "free" or "custom". */
  prices?: Partial<Record<Period, MoneyAmount>>;
  href: string;
}

/** Every price of the site, once, the cheapest plan first. Each holds all that is in the one before it. */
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
} satisfies { [Id in PlanId]: Price & { id: Id } };

/**
 * How many events a year the free plan holds. The first page and others promise it: without a free plan,
 * delete it, and TypeScript shows you each of their sentences.
 */
export const freeEvents = 2;

/** "2 events a year", or "1 event a year". */
export const eventsAYear = (count: number) => `${count} ${count === 1 ? "event" : "events"} a year`;

export interface PlanLine {
  name: string;
  /** A sentence more, for a line that needs it. */
  about?: string;
  /** Whether a plan has it, or how much of it. */
  values: Readonly<Record<PlanId, boolean | string>>;
}

/** What is in each plan, once. The table shows every line, and a card those that its plan has more of. */
export const contents: readonly { name: string; lines: readonly PlanLine[] }[] = [
  {
    name: "Events",
    lines: [
      {
        name: "Events a year",
        values: { room: String(freeEvents), house: "No limit", town: "No limit" },
      },
      { name: "Houses", values: { room: "1", house: "1", town: "12" } },
      {
        name: `${features.board.name} and ${features.checklists.name}`,
        values: { room: true, house: true, town: true },
      },
      {
        name: "Last year's plan as a start",
        about:
          "Copies the jobs, the order and the names. Dates move to the new evening by themselves.",
        values: { room: false, house: true, town: true },
      },
      { name: "Plans to print and hang up", values: { room: true, house: true, town: true } },
      {
        name: "Works without a connection",
        about: "The list of the day is kept on each phone, and catches up later.",
        values: { room: false, house: true, town: true },
      },
    ],
  },
  {
    name: "People",
    lines: [
      { name: "People", values: { room: "No limit", house: "No limit", town: "No limit" } },
      { name: "Reminders by mail", values: { room: true, house: true, town: true } },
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
        name: "Answers by mail",
        about: site.reply,
        values: { room: true, house: true, town: "In 2 hours" },
      },
      {
        name: "Somebody to call",
        about: "Every day, from eight in the morning until your last guest has gone.",
        values: { room: false, house: false, town: true },
      },
    ],
  },
];

type Cost = Pick<Price, "price" | "prices">;

/** The period whose price a plan shows: the chosen one if it has a price for it, or else the one that it has. */
const shownPeriod = ({ prices: sums }: Cost, chosen: Period) =>
  ([chosen, "month", "year"] as const).find((period) => sums?.[period] !== undefined);

/** Whether a plan costs nothing. Ask this and not for the word "free", which you may write in another way. */
export function isFree(plan: Cost, chosen: Period = "month"): boolean {
  const period = shownPeriod(plan, chosen);
  return plan.price === "free" || (!!period && Number(plan.prices?.[period]) === 0);
}

/** A price in a sentence, by the rules of the cards: "free", "$48 a month", "$480 a year", "price on request". */
export function priceText(plan: Cost, chosen: Period = "month"): string {
  if (isFree(plan, chosen)) return "free";
  const period = shownPeriod(plan, chosen);
  const sum = period && plan.prices?.[period];
  if (!sum) return "price on request";
  return `${formatMoney(sum, { currency, locale, trimZeros: true })} a ${period}`;
}
