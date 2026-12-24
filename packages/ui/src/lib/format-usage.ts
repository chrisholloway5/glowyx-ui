import { type DurationUnit, formatDuration } from "./duration-format.js";
import { formatMoney, type MoneyAmount, minorDigits } from "./money.js";

/** What the numbers of a run or an answer have in common: they are read at a glance, or read aloud. */
export interface FormatUsageOptions {
  /** Default: the environment's own. Pass one for text that a server writes too. */
  locale?: Intl.LocalesArgument | undefined;
  /**
   * Writes the units as words, for a screen reader: "1 minute 12 seconds" for "1m 12s". Default
   * `false`.
   */
  long?: boolean | undefined;
  /** What stands for a number that isn't known: null, undefined, NaN. Default `"—"`. */
  unknown?: string | undefined;
}

export interface FormatLimitOptions extends FormatUsageOptions {
  /**
   * Writes what is above nothing and below the least that is shown, which it is given. Default
   * `<1s`, and `less than 1 second` with `long`.
   */
  lessThan?: ((least: string) => string) | undefined;
}

const dash = "—";
const isKnown = (value: number | null | undefined): value is number =>
  typeof value === "number" && Number.isFinite(value);

const under = ({ long, lessThan }: FormatLimitOptions, least: string) =>
  lessThan?.(least) ?? (long ? `less than ${least}` : `<${least}`);

const formatters = new Map<string, Intl.NumberFormat>();

/** Making a formatter is slow, and an answer that streams asks for one with every word. */
function compact(locale: Intl.LocalesArgument, long: boolean): Intl.NumberFormat {
  const key = `${String(locale)} ${long}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {
      notation: "compact",
      compactDisplay: long ? "long" : "short",
      maximumFractionDigits: 1,
    });
    // A server goes on for weeks, with all the languages of its visitors.
    if (formatters.size >= 100) formatters.clear();
    formatters.set(key, formatter);
  }
  return formatter;
}

/**
 * A number of tokens, short: "840", "12.8K", "1.3M". With `long` it is "12.8 thousand". Below zero it
 * is 0. The word "tokens" is yours to add.
 */
export function formatTokens(
  tokens: number | null | undefined,
  { locale, long = false, unknown = dash }: FormatUsageOptions = {},
): string {
  if (!isKnown(tokens)) return unknown;
  const text = compact(locale, long).format(Math.max(0, Math.round(tokens)));
  // Versions of the locale data differ in which narrow space they write, and hydration would notice.
  return text.replace(/\u202f/g, "\u00a0");
}

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** The two parts that say enough about a length of so many seconds. */
function partsOf(seconds: number): DurationUnit[] {
  if (seconds >= DAY) return ["day", "hour"];
  if (seconds >= HOUR) return ["hour", "minute"];
  return ["minute", "second"];
}

/**
 * How long something has taken, from milliseconds: "4s", "1m 12s", "2h 5m", "1d 3h". It is rounded
 * down, and what is under a second is "<1s". Below zero, as from two clocks that differ, it is "0s".
 */
export function formatElapsed(
  ms: number | null | undefined,
  options: FormatLimitOptions = {},
): string {
  const { locale, long = false, unknown = dash } = options;
  if (!isKnown(ms)) return unknown;
  const style = long ? "long" : "narrow";
  if (ms > 0 && ms < 1000) return under(options, formatDuration(1, { locale, style }));
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return formatDuration(seconds, { units: partsOf(seconds), locale, style });
}

/** Below this a cost is only said to be less. */
const LEAST = 0.000001;

/**
 * An amount of money with as many digits as it needs: "$1.30", "$0.25", "$0.0042". A small one keeps
 * two digits that say something, and none above zero is written as zero: under a millionth it is
 * "<$0.000001". With `long` the currency is a word. A credit, below zero, has its sign.
 */
export function formatCost(
  amount: MoneyAmount | null | undefined,
  currency: string,
  options: FormatLimitOptions = {},
): string {
  const { locale, long = false, unknown = dash } = options;
  // Number("") is 0, and a cost that is missing isn't nothing.
  const value = typeof amount === "string" && amount.trim() ? Number(amount) : amount;
  if (typeof value !== "number" || !isKnown(value)) return unknown;
  const currencyDisplay = long ? "name" : "symbol";
  const size = Math.abs(value);
  if (size > 0 && size < LEAST) {
    const least = Math.sign(value) * LEAST;
    return under(options, formatMoney(least, { currency, locale, currencyDisplay, digits: 6 }));
  }
  const usual = minorDigits(currency);
  // 0.0042 is 4.2e-3: two digits that count end at the fourth place.
  const place = size === 0 ? 0 : 1 - Number(size.toExponential().split("e")[1]);
  const needed = size.toFixed(Math.max(usual, place)).split(".")[1]?.replace(/0+$/, "").length ?? 0;
  const digits = Math.max(usual, needed);
  // A decimal text stays exact. One such as "4.2e-5", as databases write small amounts, is no such text.
  const exact = typeof amount === "string" && /^[\s\d.-]+$/.test(amount) ? amount : value;
  return formatMoney(exact, { currency, locale, currencyDisplay, digits });
}
