import { epochOf, fromMinor, openingState, toMinor, type WeeklyHours } from "glowyx-ui";

export type FoodWay = "delivery" | "collection";

/** A dish as it was put in on the menu. */
export interface FoodLine {
  id: string;
  name: string;
  /** What was chosen or changed, in words. */
  changes?: string;
  quantity: number;
  /** Of one, with what was chosen. */
  price: string;
}

export interface FoodFee {
  id: string;
  name: string;
  amount: string;
  /** Why it is there, for the guest to read. */
  reason: string;
  /** Only for food that is brought, or only for food that is collected. Default: both. */
  way?: FoodWay;
  /** From this sum of the dishes on it costs nothing. */
  freeFrom?: string;
}

export interface FoodPlace {
  id: string;
  /** What the guest calls it: "Home". */
  name?: string;
  street: string;
  floor?: string;
  town: string;
  bell?: string;
}

/** Per cent of the dishes, or a sum of the guest's own. */
export type FoodTip = { percent: number } | { amount: string };
export const noTip: FoodTip = { percent: 0 };

export interface FoodSums {
  count: number;
  dishes: string;
  fees: readonly (FoodFee & { isFree: boolean })[];
  tip: string;
  total: string;
  /** What is missing until somebody brings it, or `null`. */
  short: string | null;
}

/** So many per cent of the dishes, to the cent. The fees aren't counted. */
export const tipOf = (dishes: string, percent: number, currency: string) =>
  fromMinor(Math.round((toMinor(dishes, currency) * percent) / 100), currency);

/** What the order comes to, exact to the cent. Your server has to work it out again. */
export function sumsOf(
  lines: readonly FoodLine[],
  {
    way,
    fees,
    tip,
    least,
    currency,
  }: {
    way: FoodWay;
    fees: readonly FoodFee[];
    tip: FoodTip;
    least?: string | undefined;
    currency: string;
  },
): FoodSums {
  const cents = (amount: string) => toMinor(amount, currency);
  const text = (amount: number) => fromMinor(amount, currency);
  const dishes = lines.reduce((sum, { price, quantity }) => sum + cents(price) * quantity, 0);
  const due = fees
    .filter((fee) => lines.length > 0 && (fee.way ?? way) === way)
    .map((fee) => ({
      ...fee,
      isFree: fee.freeFrom !== undefined && dishes >= cents(fee.freeFrom),
    }));
  // Nobody rides for food that is collected.
  let thanks = 0;
  if (way === "delivery") {
    const own = "percent" in tip ? tipOf(text(dishes), tip.percent, currency) : tip.amount;
    // A sum below nothing, typed by mistake, takes nothing off.
    thanks = Math.max(0, cents(own));
  }
  const missing = way === "delivery" && least !== undefined ? cents(least) - dishes : 0;
  return {
    count: lines.reduce((sum, { quantity }) => sum + quantity, 0),
    dishes: text(dishes),
    fees: due,
    tip: text(thanks),
    total: text(
      dishes + thanks + due.reduce((sum, fee) => sum + (fee.isFree ? 0 : cents(fee.amount)), 0),
    ),
    short: missing > 0 ? text(missing) : null,
  };
}

/** The sums that people hand over for this one, by the notes that there are. Without the sum itself. */
export function notesFor(total: string, notes: readonly number[], currency: string): string[] {
  const sum = toMinor(total, currency);
  const over = notes.map((note) => {
    const size = toMinor(note, currency);
    return Math.ceil(sum / size) * size;
  });
  return [...new Set(over)]
    .filter((amount) => amount > sum)
    .sort((one, other) => one - other)
    .slice(0, 3)
    .map((amount) => fromMinor(amount, currency));
}

const MINUTE = 60_000;
const QUARTER = 15 * MINUTE;
/** Up to the next five minutes: no kitchen keeps a promise to the minute. */
const inFives = (moment: number) => Math.ceil(moment / (5 * MINUTE)) * 5 * MINUTE;

export interface FoodTimes {
  isOpen: boolean;
  /** When the kitchen begins again, while it is closed. */
  opensAt: number | null;
  /** When it closes, if that is soon. */
  closesAt: number | null;
  /** When the food is there if somebody waits for nothing. `null` if nobody knows when it cooks again. */
  first: number | null;
  /** Every quarter of an hour after that, as long as the kitchen cooks. */
  later: readonly string[];
}

/** When the food can be there, for a kitchen that takes `minutes` for it. */
export function timesFor(hours: WeeklyHours, minutes: number, now: number): FoodTimes {
  const state = openingState(hours, now);
  const opensAt = state.open || !state.changesAt ? null : epochOf(state.changesAt);
  const from = state.open ? now : opensAt;
  if (from === null) return { isOpen: false, opensAt, closesAt: null, first: null, later: [] };
  const end = openingState(hours, from).changesAt;
  const first = inFives(from + minutes * MINUTE);
  // What is ordered in the last minute is still cooked, and comes after that. Some kitchens never close.
  const last = end === null ? first + 12 * 60 * MINUTE : epochOf(end) + minutes * MINUTE;
  const later: string[] = [];
  for (let time = (Math.floor(first / QUARTER) + 1) * QUARTER; time <= last; time += QUARTER) {
    later.push(new Date(time).toISOString());
  }
  return {
    isOpen: state.open,
    opensAt,
    closesAt: state.closesSoon && end !== null ? epochOf(end) : null,
    first,
    later,
  };
}
