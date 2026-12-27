import { currencyDigits } from "./currency-digits.js";
import { decimalParts, roundDecimal } from "./decimal-text.js";

/**
 * An amount in the currency's main unit: 19.99 or "19.99", with a point in every language. A text
 * stays exact, however long it is.
 */
export type MoneyAmount = number | string;

export interface FormatMoneyOptions {
  /** An ISO 4217 code such as "EUR". */
  currency: string;
  /** Without it, the language of the server or the browser: the two may differ. */
  locale?: Intl.LocalesArgument | undefined;
  /** How many digits stand after the point. Default: those of the currency, 2 for EUR and 0 for JPY. */
  digits?: number | undefined;
  /** Writes "€20" for 20.00, and still "€19.50". Default `false`. */
  trimZeros?: boolean | undefined;
  /** "symbol" (the default) writes "€", "code" writes "EUR", "name" writes "euros". */
  currencyDisplay?: Intl.NumberFormatOptions["currencyDisplay"] | undefined;
  signDisplay?: Intl.NumberFormatOptions["signDisplay"] | undefined;
}

/** The value is `units` divided by ten to the power of `digits`. */
interface Exact {
  units: bigint;
  digits: number;
}

const isCurrency = (code: unknown): code is string =>
  typeof code === "string" && /^[a-z]{3}$/i.test(code);

const tenTo = (digits: number) => BigInt(10) ** BigInt(digits);

/** The amount as decimal text, or "" when it isn't one. */
function textOf(amount: MoneyAmount): string {
  if (typeof amount === "number") {
    if (!Number.isFinite(amount)) return "";
    const text = String(amount);
    // Very large and very small numbers are written as 1e+21 and 1e-7.
    if (!text.includes("e")) return text;
    return Math.abs(amount) < 1 ? amount.toFixed(20) : String(BigInt(amount));
  }
  const text = typeof amount === "string" ? amount.trim() : "";
  return decimalParts(text) ? text : "";
}

function read(amount: MoneyAmount): Exact {
  const parts = decimalParts(textOf(amount));
  if (!parts) {
    const given = typeof amount === "string" ? JSON.stringify(amount) : String(amount);
    throw new TypeError(`${given} isn't an amount such as 19.99 or "19.99".`);
  }
  const units = BigInt(parts.integer + parts.fraction);
  return { units: parts.negative ? -units : units, digits: parts.fraction.length };
}

/** A whole number out of a fraction, a half rounded away from zero. `below` is more than 0. */
function divide(above: bigint, below: bigint): bigint {
  const half = above < 0 ? -below : below;
  return (above + above + half) / (below + below);
}

/** The amount in units of its `digits`-th place. */
const unitsOf = ({ units, digits: own }: Exact, digits: number) =>
  own <= digits ? units * tenTo(digits - own) : divide(units, tenTo(own - digits));

function write(units: bigint, digits: number): string {
  const text = String(units < 0 ? -units : units).padStart(digits + 1, "0");
  const point = text.length - digits;
  return `${units < 0 ? "-" : ""}${text.slice(0, point)}${digits ? `.${text.slice(point)}` : ""}`;
}

function places(currency: string, digits: number | undefined): number {
  const usual = minorDigits(currency);
  if (digits === undefined) return usual;
  if (!Number.isInteger(digits) || digits < 0 || digits > 20) {
    throw new RangeError(`Digits must be a whole number from 0 to 20, not ${digits}.`);
  }
  return digits;
}

/**
 * How many digits a currency has after the point by ISO 4217: 2 for EUR, 0 for JPY, 3 for KWD. It
 * throws for what isn't three letters.
 */
export function minorDigits(currency: string): number {
  if (!isCurrency(currency)) {
    throw new TypeError(`${JSON.stringify(currency)} isn't a currency such as "EUR".`);
  }
  return currencyDigits(currency);
}

/**
 * An amount in whole cents, as payment providers take it: 19.99 EUR is 1999, 500 JPY is 500. Give
 * `digits` where your provider counts otherwise than ISO 4217.
 */
export function toMinor(amount: MoneyAmount, currency: string, digits?: number): number {
  const minor = Number(unitsOf(read(amount), places(currency, digits)));
  if (!Number.isSafeInteger(minor)) {
    throw new RangeError(`${amount} ${currency} is too large to be an exact number of cents.`);
  }
  return minor;
}

/** The amount that a provider's whole cents stand for: 1999 in EUR is "19.99", 500 in JPY is "500". */
export function fromMinor(minor: number, currency: string, digits?: number): string {
  if (!Number.isSafeInteger(minor)) {
    throw new TypeError(`${minor} isn't a whole number of cents. For an amount, use toMinor.`);
  }
  return write(BigInt(minor), places(currency, digits));
}

/** The exact sum: 0.1 and 0.2 are "0.30". Rounded once, at the end. Nothing at all is "0.00". */
export function sumMoney(
  amounts: readonly MoneyAmount[],
  currency: string,
  digits?: number,
): string {
  const to = places(currency, digits);
  const all = amounts.map(read);
  const most = all.reduce((widest, { digits: own }) => Math.max(widest, own), to);
  const units = all.reduce((sum, amount) => sum + unitsOf(amount, most), BigInt(0));
  return write(unitsOf({ units, digits: most }, to), to);
}

/** `count` times the amount, where `count` may be a decimal: 0.335 kg at 19.90 is "6.67". */
export function multiplyMoney(
  amount: MoneyAmount,
  count: number | string,
  currency: string,
  digits?: number,
): string {
  const to = places(currency, digits);
  const [price, times] = [read(amount), read(count)];
  const product = { units: price.units * times.units, digits: price.digits + times.digits };
  return write(unitsOf(product, to), to);
}

/**
 * Splits an amount into equal parts, or by weights, without losing a cent: the parts always add up to
 * it. 100.00 by 3 is 33.34, 33.33 and 33.33. A cent left over goes where the most was cut off, and
 * among equals to the first.
 */
export function splitMoney(
  amount: MoneyAmount,
  parts: number | readonly (number | string)[],
  currency: string,
  digits?: number,
): string[] {
  const to = places(currency, digits);
  if (typeof parts === "number" && !(Number.isInteger(parts) && parts > 0)) {
    throw new RangeError(`An amount can be split into 1, 2, 3 or more parts, not ${parts}.`);
  }
  const given = typeof parts === "number" ? Array<number>(parts).fill(1) : parts;
  const exactly = given.map(read);
  const most = Math.max(0, ...exactly.map((weight) => weight.digits));
  const weights = exactly.map((weight) => unitsOf(weight, most));
  const whole = weights.reduce((sum, weight) => sum + weight, BigInt(0));
  if (whole <= 0 || weights.some((weight) => weight < 0)) {
    throw new RangeError("The weights must be 0 or more, and one of them more than 0.");
  }

  const units = unitsOf(read(amount), to);
  // Without the sign, so that a refund is split as the payment was.
  const total = units < 0 ? -units : units;
  const shares = weights.map((weight) => (total * weight) / whole);
  const left = Number(total - shares.reduce((sum, share) => sum + share, BigInt(0)));
  const cutOff = weights
    .map((weight, index) => ({ index, rest: (total * weight) % whole }))
    .sort((a, b) => (a.rest === b.rest ? a.index - b.index : a.rest > b.rest ? -1 : 1));
  for (const { index } of cutOff.slice(0, left))
    shares[index] = (shares[index] ?? BigInt(0)) + BigInt(1);
  return shares.map((share) => write(units < 0 ? -share : share, to));
}

/**
 * How many per cent `now` is below `was`, rounded down: 19.9% is 19, never 20. `null` when there is
 * no saving, or one of less than 1%.
 */
export function percentOff(now: MoneyAmount, was: MoneyAmount): number | null {
  const [low, high] = [read(now), read(was)];
  const digits = Math.max(low.digits, high.digits);
  const [after, before] = [unitsOf(low, digits), unitsOf(high, digits)];
  if (after < 0 || before <= after) return null;
  return Number(((before - after) * BigInt(100)) / before) || null;
}

/** The tax inside a price that includes it. `rate` is in per cent: 19 of 119.00 is "19.00". */
export function taxIn(
  gross: MoneyAmount,
  rate: number | string,
  currency: string,
  digits?: number,
): string {
  const to = places(currency, digits);
  const [price, percent] = [read(gross), read(rate)];
  if (percent.units < 0) throw new RangeError(`A tax rate is 0 or more, not ${rate}.`);
  // One digit more than the result has would be rounded twice, so all of it is one fraction.
  const above = price.units * percent.units * tenTo(to);
  const below = (tenTo(percent.digits + 2) + percent.units) * tenTo(price.digits);
  return write(divide(above, below), to);
}

const formatters = new Map<string, Intl.NumberFormat>();

/** Making a formatter is slow, and a page with prices asks for hundreds. */
function formatterOf(options: FormatMoneyOptions, digits: number): Intl.NumberFormat {
  const { locale, currency, currencyDisplay = "symbol", signDisplay = "auto" } = options;
  const key = [String(locale), currency, digits, currencyDisplay, signDisplay].join(" ");
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      currencyDisplay,
      signDisplay,
      // Always given: a browser has its own idea of the digits of HUF and IDR.
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
    // A server goes on for weeks, with all the languages of its visitors.
    const oldest = formatters.size < 100 ? undefined : formatters.keys().next().value;
    if (oldest !== undefined) formatters.delete(oldest);
    formatters.set(key, formatter);
  }
  return formatter;
}

/** Versions of the locale data differ in which narrow spaces they write, and hydration would notice. */
const plainSpaces = (text: string) => text.replace(/\u202f/g, "\u00a0").replace(/\u2009/g, " ");

const isWhole = (text: string) => !/\.\d*[1-9]/.test(text);

/** The amounts, rounded to the digits that all of them are shown with, or `null` when one is wrong. */
function prepare(amounts: readonly MoneyAmount[], options: FormatMoneyOptions) {
  const texts = amounts.map(textOf);
  if (!isCurrency(options.currency) || texts.includes("")) return null;
  const digits = places(options.currency, options.digits);
  // Rounded here, or Intl would write "-0.00" for a small negative amount.
  const rounded = texts.map((text) => roundDecimal(text, digits));
  const shown = options.trimZeros && rounded.every(isWhole) ? 0 : digits;
  // Intl reads a text exactly. The types know numbers only.
  const exact = rounded.map((text) => roundDecimal(text, shown)) as unknown as number[];
  return { exact, formatter: formatterOf(options, shown) };
}

/**
 * Writes an amount the way a locale does: "€19.99", "19,99 €". "" when the amount isn't a number or
 * the currency isn't three letters.
 */
export function formatMoney(amount: MoneyAmount, options: FormatMoneyOptions): string {
  const ready = prepare([amount], options);
  return ready ? plainSpaces(ready.formatter.format(ready.exact[0] as number)) : "";
}

/** Writes "€20.00 – €35.00", or one price when both ends look the same. "" when one end is wrong. */
export function formatMoneyRange(
  low: MoneyAmount,
  high: MoneyAmount,
  options: FormatMoneyOptions,
): string {
  const ready = prepare([low, high], options);
  if (!ready) return "";
  const [start, end] = ready.exact as [number, number];
  const formatter = ready.formatter as Intl.NumberFormat & {
    formatRange?: ((start: number, end: number) => string) | undefined;
  };
  const [from, to] = [formatter.format(start), formatter.format(end)];
  // Intl alone would write "~€20.00" for two equal ends.
  if (from === to) return plainSpaces(from);
  return plainSpaces(formatter.formatRange?.(start, end) ?? `${from} – ${to}`);
}
