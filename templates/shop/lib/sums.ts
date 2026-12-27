import { fromMinor, splitMoney, taxIn, toMinor } from "glowyx-ui";

/**
 * What an order comes to. The basket, the till, the slip in the corner and the stand-in for the server all ask this
 * one file, so they can't differ. Take it to your server as it is: what is charged has to be worked out there, from
 * your own prices, and never from what a browser sends.
 *
 * It counts in whole cents, or in whole yen where there are none.
 */

export interface SumLine {
  /** Of one, with its tax in it. */
  price: string;
  quantity: number;
  /** In per cent. */
  taxRate: number;
}

/** What a code does: a part of the goods, an amount, or a parcel that costs nothing. */
export type Saving =
  | { code: string; percent: number }
  | { code: string; amount: string }
  | { code: string; freeDelivery: true };

/**
 * Which of several codes count together: one for the goods and one for the parcel, the first of each. Ask it on your
 * server too. A page that lets nobody type a second one isn't enough, for one that has waited for a larger sum counts
 * by itself as soon as there is one.
 */
export const countingOf = <T extends Saving>(savings: readonly T[]): T[] => {
  const isForParcel = (saving: Saving) => "freeDelivery" in saving;
  return savings.filter(
    (one, at) => savings.findIndex((other) => isForParcel(other) === isForParcel(one)) === at,
  );
};

export interface Sums {
  /** All goods, before any code. */
  goods: string;
  /** What each code takes off, as numbers above 0. One that sends the parcel for nothing has "0.00". */
  savings: { code: string; saving: string }[];
  /** `null` while nobody has said where to. */
  delivery: string | null;
  total: string;
  /** What is in the total, by rate: `gross` is the part of the total that it is taken from. */
  taxes: { rate: number; gross: string; tax: string }[];
  tax: string;
  /** What is missing until the parcel costs nothing. `null` when it doesn't, or never will. */
  untilFree: string | null;
}

export interface Parcel {
  price: string;
  /** From this sum of goods on, after the codes, it costs nothing. */
  freeFrom?: string | undefined;
}

export function sumsOf(
  lines: readonly SumLine[],
  {
    parcel,
    savings = [],
    currency,
  }: { parcel: Parcel | null; savings?: readonly Saving[]; currency: string },
): Sums {
  const cents = (amount: string) => toMinor(amount, currency);
  const text = (amount: number) => fromMinor(amount, currency);
  const counted = lines.filter(({ quantity }) => quantity > 0);
  const costs = counted.map(({ price, quantity }) => cents(price) * quantity);
  const goods = costs.reduce((sum, cost) => sum + cost, 0);

  let left = goods;
  const taken = savings.map((saving) => {
    let off = 0;
    if ("percent" in saving) {
      const share = Math.min(100, Math.max(0, saving.percent));
      // By shares, so that nothing is lost: 10 % of 0.15 are 0.02, and 0.13 stay.
      off =
        goods > 0 ? cents(splitMoney(text(goods), [share, 100 - share], currency)[0] ?? "0") : 0;
    } else if ("amount" in saving) {
      off = cents(saving.amount);
    }
    // Two codes can't take off more than there is.
    off = Math.min(off, left);
    left -= off;
    return { code: saving.code, saving: text(off) };
  });

  const isFree =
    goods === 0 ||
    savings.some((saving) => "freeDelivery" in saving) ||
    (parcel?.freeFrom !== undefined && left >= cents(parcel.freeFrom));
  const delivery = parcel && (isFree ? 0 : cents(parcel.price));
  const total = left + (delivery ?? 0);

  // A code and a parcel belong to all goods: each rate has its share in them by what its goods cost.
  const rates = [...new Set(counted.map(({ taxRate }) => taxRate))].sort((a, b) => b - a);
  const byRate = rates.map((rate) =>
    text(costs.reduce((sum, cost, at) => (counted[at]?.taxRate === rate ? sum + cost : sum), 0)),
  );
  const shares = goods > 0 ? splitMoney(text(total), byRate, currency) : [];
  const taxes = shares.map((gross, at) => {
    const rate = rates[at] ?? 0;
    return { rate, gross, tax: taxIn(gross, rate, currency) };
  });
  return {
    goods: text(goods),
    savings: taken,
    delivery: delivery === null ? null : text(delivery),
    total: text(total),
    taxes,
    tax: text(taxes.reduce((sum, { tax }) => sum + cents(tax), 0)),
    untilFree:
      parcel?.freeFrom === undefined || isFree ? null : text(cents(parcel.freeFrom) - left),
  };
}

/** What the last tenth of a thing's price is, when only some of a line come back: the share of its codes too. */
export const partOf = (amount: string, count: number, of: number, currency: string): string =>
  splitMoney(amount, [count, of - count], currency)[0] ?? amount;
