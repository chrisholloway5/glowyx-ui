import {
  type AddOnPickerValue,
  addDays,
  availableSpans,
  fromMinor,
  type InstantLike,
  toMinor,
} from "glowyx-ui";
import { type Allergen, type Dish, dishes, hours, kitchen, money } from "@/content/house";
import { dayOf } from "./moments";

/** A dish with what was chosen for it, and how many of it. */
export interface Line {
  id: string;
  dish: string;
  choices: AddOnPickerValue;
  quantity: number;
}

/** They fetch it, or we bring it. */
export type Way = "fetch" | "bring";

const cents = (amount: number | string) => toMinor(amount, money.currency);
const text = (amount: number) => fromMinor(amount, money.currency);

export const dishOf = ({ dish }: Pick<Line, "dish">): Dish | undefined =>
  dishes.find(({ id, home }) => id === dish && home);

/** What was chosen, with its amounts, in the order of the card. */
export function chosenOf(line: Pick<Line, "dish" | "choices">) {
  return (dishOf(line)?.home ?? []).flatMap((choice) =>
    choice.options.flatMap((option) => {
      const count = line.choices[choice.id]?.[option.id] ?? 0;
      return count > 0 ? [{ choice, option, count }] : [];
    }),
  );
}

/** One of it, with what was chosen. */
export function priceOfLine(line: Pick<Line, "dish" | "choices">): string {
  const extra = chosenOf(line).reduce(
    (sum, { option, count }) => sum + cents(option.price ?? 0) * count,
    0,
  );
  return text(cents(dishOf(line)?.price ?? 0) + extra);
}

/** What is in it, the choices included. */
export function containsOf(line: Pick<Line, "dish" | "choices">): Allergen[] {
  const all = [
    ...(dishOf(line)?.contains ?? []),
    ...chosenOf(line).flatMap(({ option }) => option.contains ?? []),
  ];
  return [...new Set(all)];
}

export interface Sums {
  /** All dishes. */
  dishes: string;
  delivery: string;
  tip: string;
  total: string;
  /** What is missing until we drive, or "0.00". */
  missing: string;
}

/** What an order costs, exact to the penny. The tip is counted on the dishes, and not on the way. */
export function sumsOf(lines: readonly Line[], way: Way, tip: number): Sums {
  const all = lines.reduce((sum, line) => sum + cents(priceOfLine(line)) * line.quantity, 0);
  const { price, freeFrom, least } = kitchen.delivery;
  const delivery = way === "bring" && all > 0 && all < cents(freeFrom) ? cents(price) : 0;
  const thanks = Math.round((all * tip) / 100);
  return {
    dishes: text(all),
    delivery: text(delivery),
    tip: text(thanks),
    total: text(all + delivery + thanks),
    missing: text(way === "bring" ? Math.max(0, cents(least) - all) : 0),
  };
}

const MINUTE = 60_000;

/** How many minutes it takes from now on. */
export const minutesFor = (way: Way) => kitchen.cooking + (way === "bring" ? kitchen.driving : 0);

/**
 * When it can be ready, or at a door: the very first minute, and then the times to choose from in the next days
 * on which the house is open. The first one holds: an order that comes in now is ready then, and a time at which
 * the house is closed isn't in it.
 */
export function timesFor(way: Way, now: InstantLike): { first: string | null; later: string[] } {
  const today = dayOf(now);
  const notice = minutesFor(way);
  const range = { start: today, end: addDays(today, 7) };
  const { every } = kitchen;
  const minute = Math.ceil(new Date(now).getTime() / MINUTE) * MINUTE + notice * MINUTE;
  // Whether it is still open by then: the free time, in one piece each.
  const open = availableSpans(hours, { start: addDays(today, -1), end: range.end });
  const span = open.find(({ end }) => new Date(end).getTime() >= minute);
  const first = span && Math.max(minute, new Date(span.start).getTime());
  return {
    first: first === undefined ? null : new Date(first).toISOString(),
    later: availableSpans(hours, range, { duration: every, step: every, now, notice }).map(
      ({ start }) => start,
    ),
  };
}

/** Whether we drive to a postcode, however it is written. */
export const drivesTo = (postcode: string) => {
  const plain = postcode.toUpperCase().replace(/[^A-Z\d]/g, "");
  // The last three stand for the street.
  return kitchen.delivery.postcodes.includes(plain.slice(0, -3));
};
