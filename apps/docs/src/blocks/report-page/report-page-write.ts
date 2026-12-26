import type { Amount, Pair } from "./report-page-data";

/** How the words for "4% more than" are called. */
export interface Compared {
  more: (percent: string) => string;
  less: (percent: string) => string;
  same: string;
}

/** Whole money, as a report rounds it. */
export const wholeMoney = (currency: string) =>
  ({ style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 0 }) as const;
export const percent = { style: "percent", maximumFractionDigits: 1 } as const;

/** By how much it has changed, as a fraction. Nothing when there was nothing before. */
export const changeOf = ({ now, before }: Pair): number | null =>
  before === 0 ? null : (now - before) / Math.abs(before);

export function totalOf(amounts: readonly Amount[]): Pair {
  return amounts.reduce(
    (sum, { now, before }) => ({ now: sum.now + now, before: sum.before + before }),
    { now: 0, before: 0 },
  );
}

/** Writes figures and days in one language. */
export function writer(locale: string, currency: string) {
  const plain = new Intl.NumberFormat(locale);
  const money = new Intl.NumberFormat(locale, wholeMoney(currency));
  const difference = new Intl.NumberFormat(locale, {
    ...wholeMoney(currency),
    signDisplay: "exceptZero",
  });
  const share = new Intl.NumberFormat(locale, percent);
  const long = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" });
  const short = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  // A day has no time zone, so none may move it.
  const at = (day: string) => new Date(`${day}T00:00:00Z`);
  return {
    number: (value: number) => plain.format(value),
    money: (value: number) => money.format(value),
    difference: (value: number) => difference.format(value),
    day: (day: string) => long.format(at(day)),
    shortDay: (day: string) => short.format(at(day)),
    /** "4% more than", or nothing when there is nothing to compare with. */
    compared(pair: Pair, words: Compared): string | undefined {
      const change = changeOf(pair);
      if (change === null) return undefined;
      // What is written as 0% is the same.
      if (Math.round(Math.abs(change) * 1000) === 0) return words.same;
      return words[change > 0 ? "more" : "less"](share.format(Math.abs(change)));
    },
  };
}
export type Writer = ReturnType<typeof writer>;
