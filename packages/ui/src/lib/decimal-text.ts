/** A decimal number in pieces, as text. */
export interface DecimalParts {
  /** False for a zero, also for "-0". */
  negative: boolean;
  /** The digits before the point, without zeros in front: "0" or more. */
  integer: string;
  /** The digits after the point as they were written, or "". */
  fraction: string;
}

export interface FormatDecimalOptions {
  locale?: Intl.LocalesArgument | undefined;
  /** An ISO 4217 code such as "EUR". Without it, a plain number is written. */
  currency?: string | undefined;
  /** "symbol" (the default) writes "€", "code" writes "EUR", "name" writes "euros". */
  currencyDisplay?: Intl.NumberFormatOptions["currencyDisplay"] | undefined;
  minimumFractionDigits?: number | undefined;
  /** Rounds to so many digits, half away from zero. Without it, nothing is rounded. */
  maximumFractionDigits?: number | undefined;
  useGrouping?: boolean | undefined;
  signDisplay?: Intl.NumberFormatOptions["signDisplay"] | undefined;
}

/** `text` with full-width characters and the digits of every script as ASCII: "１２" and "١٢" are "12". */
export function asciiDigits(text: string): string {
  return text
    .replace(/[\uff01-\uff5e]/g, (wide) => String.fromCharCode(wide.charCodeAt(0) - 0xfee0))
    .replace(/(?![0-9])\p{Nd}/gu, (digit) => {
      // Unicode keeps the ten digits of a script together, from zero up.
      const code = digit.codePointAt(0) as number;
      let below = 0;
      while (/\p{Nd}/u.test(String.fromCodePoint(code - below - 1))) below++;
      return String(below % 10);
    });
}

/** The pieces of "-1234.50", or null when `value` isn't a decimal number with a point. */
export function decimalParts(value: string): DecimalParts | null {
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(value);
  if (!match) return null;
  const [, sign, digits = "", fraction = ""] = match;
  // Not in the expression above, which would try every zero anew in a long text that doesn't fit.
  const integer = digits.replace(/^0+(?=\d)/, "");
  return { negative: sign === "-" && /[1-9]/.test(integer + fraction), integer, fraction };
}

function join({ negative, integer, fraction }: DecimalParts): string {
  return `${negative ? "-" : ""}${integer}${fraction && `.${fraction}`}`;
}

function partsOrThrow(value: string): DecimalParts {
  const parts = decimalParts(value);
  if (!parts) throw new TypeError(`${JSON.stringify(value)} isn't a decimal such as "1234.50".`);
  return parts;
}

/** The value in units of its `digits`-th place: "1.5" with 2 is 150. */
function scaled({ negative, integer, fraction }: DecimalParts, digits: number): bigint {
  const units = BigInt(integer + fraction.padEnd(digits, "0"));
  return negative ? -units : units;
}

/** -1 when `a` is less than `b`, 1 when it is more, 0 when they are worth the same ("1.5" and "1.50"). */
export function compareDecimals(a: string, b: string): -1 | 0 | 1 {
  const [first, second] = [partsOrThrow(a), partsOrThrow(b)];
  const digits = Math.max(first.fraction.length, second.fraction.length);
  const [left, right] = [scaled(first, digits), scaled(second, digits)];
  return left < right ? -1 : left > right ? 1 : 0;
}

/** `value` with exactly `digits` digits after the point, a half rounded away from zero: "2.345" is "2.35". */
export function roundDecimal(value: string, digits: number): string {
  if (!Number.isInteger(digits) || digits < 0) {
    throw new RangeError(`Digits must be a whole number from 0 up, not ${digits}.`);
  }
  const { negative, integer, fraction } = partsOrThrow(value);
  let units = BigInt(integer + fraction.slice(0, digits).padEnd(digits, "0"));
  if ((fraction[digits] ?? "0") >= "5") units += BigInt(1);
  const text = String(units).padStart(digits + 1, "0");
  const point = text.length - digits;
  return join({
    negative: negative && units > 0,
    integer: text.slice(0, point),
    fraction: text.slice(point),
  });
}

const formatters = new Map<string, Intl.NumberFormat>();

/** Making a formatter takes far longer than using it, and who copies a sheet asks for a million numbers. */
function formatterOf(locale: Intl.LocalesArgument | undefined, format: Intl.NumberFormatOptions) {
  const key = `${locale} ${JSON.stringify(format)}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, format);
    // A server goes on for weeks, with all the languages of its visitors.
    if (formatters.size > 99) formatters.clear();
    formatters.set(key, formatter);
  }
  return formatter;
}

/**
 * Writes a decimal such as "1234.50" the way a locale does, without going through a float. "" when
 * `value` isn't one. Without `maximumFractionDigits` all its digits are shown, up to the 100 after
 * the point that Intl takes, and a currency has at least its usual ones.
 */
export function formatDecimal(value: string, options: FormatDecimalOptions = {}): string {
  const parts = decimalParts(value);
  if (!parts) return "";
  const { locale, currency, currencyDisplay, useGrouping, signDisplay } = options;
  const { minimumFractionDigits, maximumFractionDigits } = options;
  const format: Intl.NumberFormatOptions = currency ? { style: "currency", currency } : {};
  if (currency && currencyDisplay) format.currencyDisplay = currencyDisplay;
  if (useGrouping !== undefined) format.useGrouping = useGrouping;
  if (signDisplay) format.signDisplay = signDisplay;

  const fraction = parts.fraction.slice(0, 100);
  let own = fraction.length;
  if (currency) {
    const usual = formatterOf("en", format).resolvedOptions().maximumFractionDigits ?? 2;
    const needed = fraction.replace(/0+$/, "").length;
    // Nobody writes one digit of money: 12.5 forints are 12.50.
    own = needed > usual ? Math.max(needed, 2) : usual;
  }
  const most = maximumFractionDigits ?? Math.max(own, minimumFractionDigits ?? 0);
  format.maximumFractionDigits = most;
  // Without a word about the least, a most of 2 makes "1.5" of "1.5" but "€1.50" of money.
  format.minimumFractionDigits = Math.min(
    most,
    minimumFractionDigits ?? (currency || maximumFractionDigits === undefined ? own : 0),
  );
  // Rounded here, or Intl would write "-0.00" for a small negative amount.
  const exact = roundDecimal(value, most) as `${number}`;
  return formatterOf(locale, format).format(exact as unknown as number);
}

// The Arabic decimal sign is what a point is on another keyboard.
const pointOf = (locale: Intl.LocalesArgument | undefined) =>
  formatterOf(locale, {})
    .formatToParts(1.5)
    .find(({ type }) => type === "decimal")
    ?.value.replace("٫", ".") ?? ".";

const marks = /[\u061c\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;
const bare = (word: string) => word.replace(marks, "").replace(/\s|\.$/g, "");

const currencies = () =>
  typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("currency") : [];

const symbols = new Map<string, Set<string>>();

/**
 * What the locale writes for each currency, in full and narrow: "kr", "zł", "S/", "Ft". Narrow signs
 * that mean something else beside a number are left out: K, L, KM. The R of the rand stays.
 */
function symbolsOf(locale: Intl.LocalesArgument | undefined): Set<string> {
  const key = String(locale);
  let known = symbols.get(key);
  if (!known) {
    known = new Set(
      (["symbol", "narrowSymbol"] as const).flatMap((currencyDisplay) =>
        currencies()
          .map((currency) =>
            bare(
              new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay })
                .formatToParts(1)
                .find(({ type }) => type === "currency")?.value ?? currency,
            ),
          )
          .filter((sign) => currencyDisplay === "symbol" || !/^(?:[A-QS-Z]|KM)$/.test(sign)),
      ),
    );
    symbols.set(key, known);
  }
  return known;
}

/**
 * Whether a word beside a number names a currency. Other words are refused and not skipped: "5k",
 * "5 M$" and "5 Mio" aren't five.
 */
function isCurrency(word: string, locale: Intl.LocalesArgument | undefined): boolean {
  const name = bare(word);
  if (/^(?:[ACRS]|(?!MM)[A-Z]{2})?\p{Sc}$/u.test(name) || /^(?:kr|fr|rs)$/i.test(name)) return true;
  // Typed every day, though Intl writes ￥, ¥, ₩, ₫ and ₺.
  if (/^(?:[円元圆圓원đ]|TL)$/.test(name)) return true;
  if (/^[a-z]{3}$/i.test(name)) {
    const codes = currencies();
    if (codes.length === 0 ? /^[A-Z]+$/.test(name) : codes.includes(name.toUpperCase())) {
      return true;
    }
  }
  return symbolsOf(locale).has(name);
}

/** Digits in groups of three, or as in India: two and at last three. */
const grouped = /^[1-9]\d{0,2}(?:,\d{3})+$|^[1-9]\d?(?:,\d{2})+,\d{3}$/;

/**
 * Reads a number that a person typed or pasted, as an exact decimal such as "-1234.50", or null when
 * it isn't one. "1.234" is a thousand and more in German and one and a bit in English; "1.23" can
 * only be the latter. Takes spaces, apostrophes, a currency, brackets or a minus on either side.
 */
export function parseDecimal(text: string, locale?: Intl.LocalesArgument): string | null {
  const plain = asciiDigits(text.replace(marks, ""))
    .replace(/[\u2010-\u2015\u2212\ufe63]/g, "-")
    .replace(/،/g, ",")
    .replace(/\s/g, " ")
    .replace(/[\u02bc\u2018\u2019`´]/g, "'")
    .trim();
  const match = /^(\D*)(\d(?:.*\d)?)(\D*)$/.exec(plain);
  if (!match) return null;
  let [, before = "", body = "", after = ""] = match;

  // ".5" and "5.", but not the point of "Fr.5". The dash of "5,-" stands for no cents.
  const abbreviated = /[\p{L}/]\.$/u.test(before) && !/\p{L}{3}\.$/u.test(before);
  if (/[.,٫]$/.test(before) && !(abbreviated && isCurrency(before, locale))) {
    body = `0.${body}`;
    // Nothing else can be a decimal sign now.
    if (!/^0\.\d+$/.test(body)) return null;
    before = before.slice(0, -1);
  }
  const end = /^[.,٫](?:--?(?!-))?/.exec(after)?.[0];
  if (end) {
    body += end[0];
    after = after.slice(end.length);
  }

  let negative = false;
  if (before.includes("(") || after.includes(")")) {
    if (!before.includes("(") || !after.includes(")")) return null;
    negative = true;
    before = before.replace("(", "");
    after = after.replace(")", "");
  }
  const signs = before.replace(/[^-+]/g, "") + after.replace(/[^-+]/g, "");
  if (signs.length > (negative ? 0 : 1) || after.includes("+")) return null;
  negative ||= signs === "-";
  for (const side of [before, after]) {
    const word = side
      .trim()
      .replace(/^[-+]|[-+]$/g, "")
      .trim();
    if (word && !isCurrency(word, locale)) return null;
  }

  const read = readBody(body, locale);
  return (
    read && join({ ...read, negative: negative && /[1-9]/.test(read.integer + read.fraction) })
  );
}

/** Digits with separators, without a sign. */
function readBody(
  body: string,
  locale: Intl.LocalesArgument | undefined,
): Pick<DecimalParts, "integer" | "fraction"> | null {
  if (/[^\d.,٫٬' ]/.test(body)) return null;
  const used = [...new Set(body.replace(/\d/g, ""))];
  const last = body.replace(/\d/g, "").at(-1);
  let point = -1;
  if (last === "٫") {
    point = body.indexOf(last);
  } else if (last === "." || last === ",") {
    const at = body.indexOf(last);
    const once = at === body.lastIndexOf(last);
    // Beside another separator the last is the decimal sign. Alone it is one too when it can't be
    // grouping: "1,5", "1234,567", "0,125". What is left, such as "1,234", only the locale can tell.
    if (
      once &&
      (used.length > 1 || !grouped.test(body.replace(last, ",")) || last === pointOf(locale))
    ) {
      point = at;
    }
  }
  const whole = point < 0 ? body : body.slice(0, point);
  const fraction = point < 0 ? "" : body.slice(point + 1);
  if (/\D/.test(fraction)) return null;
  const separators = new Set(whole.replace(/\d/g, ""));
  if (separators.size > 1) return null;
  if (separators.size === 1 && !grouped.test(whole.replace(/\D/g, ","))) return null;
  return { integer: whole.replace(/\D/g, "").replace(/^0+(?=\d)/, ""), fraction };
}
