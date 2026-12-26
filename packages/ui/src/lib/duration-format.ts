import { normalizeDigits } from "./date-format.js";
import { formatClock, isoDuration, parseClock } from "./media-time.js";

/**
 * Lengths of time as people write them, and back. A day is 24 hours here. Months and years aren't
 * lengths, as they differ.
 */

/** A part of a length of time. */
export type DurationUnit = "day" | "hour" | "minute" | "second";

export interface FormatDurationOptions {
  /** What `value` counts. Default "second". */
  unit?: DurationUnit | undefined;
  /** The parts that may be written. The rest goes into the smallest one. Default: all down to `unit`. */
  units?: readonly DurationUnit[] | undefined;
  /**
   * "long": 1 hour 30 minutes. "short": 1 hr 30 min. "narrow": 1h 30m. "clock": 1:30:00, or 1:30
   * when `units` end with the minute. "iso": PT1H30M, for the `dateTime` of a `time` element.
   * Default "long", which is also what a screen reader should get beside the others.
   */
  style?: "long" | "short" | "narrow" | "clock" | "iso" | undefined;
  /** Default: the environment's own. A clock has the digits 0 to 9 in every language. */
  locale?: Intl.LocalesArgument | undefined;
  /** "down" for time that has passed. "up" for what is left, so that it isn't 0 before the end. Default "down". */
  round?: "down" | "up" | undefined;
  /** Your own words for some units: `{ minute: (count) => count + " mins" }`. */
  labels?: { [Unit in DurationUnit]?: ((count: number) => string) | undefined } | undefined;
}

export interface ParseDurationOptions {
  /** What the answer counts. Default "second". */
  unit?: DurationUnit | undefined;
  /**
   * The parts that are asked for. The smallest is what a number without a unit counts, and says
   * whether "1:30" is hours and minutes, or minutes and seconds. Default: `unit`.
   */
  units?: readonly DurationUnit[] | undefined;
  /** Default: the environment's own. English words and ISO texts are read in every language. */
  locale?: Intl.LocalesArgument | undefined;
}

export type ParsedDuration =
  | { value: number; error?: undefined }
  | { value?: undefined; error: "empty" | "unknown" | "negative" };

const SECONDS = { day: 86_400, hour: 3600, minute: 60, second: 1 } as const;
const UNITS = ["day", "hour", "minute", "second"] as const satisfies DurationUnit[];

/** The units in their order, the largest first, or `fallback` when none is given. */
function ordered(units: readonly DurationUnit[] | undefined, fallback: readonly DurationUnit[]) {
  const wanted = UNITS.filter((unit) => units?.includes(unit));
  return wanted.length > 0 ? wanted : fallback;
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warn(message: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  console.warn(`Glowyx UI: ${message}`);
}

const numbers = new Map<string, Intl.NumberFormat>();

/** Kept by locale: a list of a hundred lengths would make three hundred of them. */
function numberFormat(
  locale: Intl.LocalesArgument,
  unit: DurationUnit,
  unitDisplay: "long" | "short" | "narrow",
): Intl.NumberFormat {
  const key = `${String(locale)} ${unit} ${unitDisplay}`;
  const kept = numbers.get(key);
  if (kept) return kept;
  const made = new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay });
  numbers.set(key, made);
  return made;
}

const twoPlaces = (value: number) => String(value).padStart(2, "0");

/** The time as a clock. It has minutes always, and hours or seconds when they are among the units. */
function clock(seconds: number, units: readonly DurationUnit[]): string {
  const minutes = Math.floor(seconds / 60);
  if (units.includes("second") && (units.includes("hour") || minutes < 60)) {
    return formatClock(seconds);
  }
  if (units.includes("second")) return `${minutes}:${twoPlaces(seconds % 60)}`;
  return `${Math.floor(minutes / 60)}:${twoPlaces(minutes % 60)}`;
}

/**
 * Writes a length of time: `formatDuration(5400)` is "1 hour 30 minutes". Zero is written with the
 * smallest unit, "0 seconds". A number that is no length (NaN, Infinity, below 0) gives an empty text.
 */
export function formatDuration(value: number, options: FormatDurationOptions = {}): string {
  const { unit = "second", style = "long", locale, round = "down", labels } = options;
  if (!Number.isFinite(value) || value < 0) {
    warn(`${value} is not a length of time, so formatDuration wrote nothing.`);
    return "";
  }
  const isClock = style === "clock";
  const upTo = isClock || !Number.isInteger(value) ? UNITS.length : UNITS.indexOf(unit) + 1;
  const units = ordered(options.units, UNITS.slice(isClock ? 1 : 0, upTo));
  // To the millisecond first: 4.35 minutes are 260.99999999999994 seconds to a computer.
  const exact = Math.round(value * SECONDS[unit] * 1000) / 1000;
  const smallest = SECONDS[units.at(-1) ?? "second"];
  // A clock shows minutes, also when hours alone are asked for.
  const step = isClock ? Math.min(smallest, 60) : smallest;
  let rest = Math[round === "up" ? "ceil" : "floor"](exact / step) * step;
  if (style === "iso") return isoDuration(rest) ?? "";

  const write = (part: DurationUnit, count: number, display: "long" | "short" | "narrow") =>
    labels?.[part]?.(count) ?? numberFormat(locale, part, display).format(count);

  if (isClock) {
    const days = units.includes("day") ? Math.floor(rest / SECONDS.day) : 0;
    if (days === 0) return clock(rest, units);
    rest -= days * SECONDS.day;
    // The hour has two places behind the days, and stays when it is 0.
    const time = [Math.floor(rest / 3600), Math.floor(rest / 60) % 60];
    if (units.includes("second")) time.push(rest % 60);
    return `${write("day", days, "short")} ${time.map(twoPlaces).join(":")}`;
  }

  const parts: string[] = [];
  for (const part of units) {
    const count = Math.floor(rest / SECONDS[part]);
    rest -= count * SECONDS[part];
    if (count > 0) parts.push(write(part, count, style));
  }
  if (parts.length === 0) return write(units.at(-1) ?? unit, 0, style);
  return new Intl.ListFormat(locale, { type: "unit", style: "narrow" }).format(parts);
}

/** What `Intl` writes and what people type, made alike: no accents, no capitals, plain digits. */
const fold = (text: string) =>
  normalizeDigits(
    text
      .normalize("NFKD")
      .replace(/[\u0300-\u036f\u061c\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "")
      .toLowerCase(),
  ).trim();

/** Looks from the first point of a row only: from each of them, a long row would take too long. */
const bare = (word: string) => word.replace(/(?<!\.)\.+$/, "");

interface Words {
  /** Every name of a unit. `alone` is its number where the language says it in the word: "ساعتان" is 2 hours. */
  units: Map<string, { unit: DurationUnit; alone?: number }>;
  /** The words between two parts, such as "and". */
  joins: Set<string>;
  decimal: string;
}

const english = {
  day: "d day days",
  hour: "h hr hrs hour hours",
  minute: "m min mins minute minutes",
  second: "s sec secs second seconds",
};

const vocabularies = new Map<string, Words>();

/** The names of the units in a language, taken from what Intl writes for numbers of each kind. */
function wordsOf(locale: Intl.LocalesArgument): Words {
  const key = String(locale);
  const kept = vocabularies.get(key);
  if (kept) return kept;
  const units: Words["units"] = new Map();
  for (const unit of UNITS) {
    for (const display of ["long", "short", "narrow"] as const) {
      const format = numberFormat(locale, unit, display);
      // One for each plural form that a language can have.
      for (const count of [1, 2, 3, 5, 11, 20, 100, 1.5]) {
        const parts = format.formatToParts(count);
        const name = parts.find(({ type }) => type === "unit")?.value;
        if (!name) continue;
        const word = bare(fold(name));
        const alone = parts.some(({ type }) => type === "integer") ? undefined : count;
        const known = units.get(word);
        if (!known) units.set(word, { unit, ...(alone ? { alone } : {}) });
        else if (alone && known.unit === unit) known.alone ??= alone;
      }
    }
  }
  for (const unit of UNITS) {
    // The language's own come first: "t" is an hour in Danish, and "s" one in Turkish.
    for (const word of english[unit].split(" ")) if (!units.has(word)) units.set(word, { unit });
  }
  const joins = new Set(["and", "&", "+"]);
  for (const type of ["unit", "conjunction"] as const) {
    const list = new Intl.ListFormat(locale, { type, style: type === "unit" ? "narrow" : "long" });
    for (const part of [...list.formatToParts(["1", "2"]), ...list.formatToParts(["1", "2", "3"])])
      if (part.type === "literal") joins.add(fold(part.value).replace(/^,\s*/, ""));
  }
  joins.delete("");
  const decimal = new Intl.NumberFormat(locale).formatToParts(1.5);
  const sign = decimal.find(({ type }) => type === "decimal")?.value;
  const words = { units, joins, decimal: sign === "," ? "," : "." };
  vocabularies.set(key, words);
  return words;
}

/** Digits with points and commas in them, and thousands apart by a space or an apostrophe. */
const numberPattern = /\d+(?:[.,]\d+|[\s'’]\d{3}(?!\d))*/;

/** "1.500" is one and a half where the point is the decimal sign, and fifteen hundred elsewhere. */
function readNumber(text: string, decimal: string): number {
  const plain = text.replace(/[\s'’]/g, "");
  const signs = plain.match(/[.,]/g) ?? [];
  const last = signs.at(-1);
  if (!last) return Number(plain);
  const only = new Set(signs).size === 1;
  const groups = /^[1-9]\d{0,2}([.,]\d{2,3})*[.,]\d{3}$/.test(plain);
  if (only && groups && (signs.length > 1 || last !== decimal)) {
    return Number(plain.replace(/[.,]/g, ""));
  }
  // The last sign is the decimal one, and there is one of it.
  if (signs.filter((sign) => sign === last).length > 1) return Number.NaN;
  const at = plain.lastIndexOf(last);
  return Number(`${plain.slice(0, at).replace(/[.,]/g, "")}.${plain.slice(at + 1)}`);
}

type Token = number | { unit: DurationUnit; alone?: number };

/** The numbers and names of units in a text, in their order. Undefined when it holds something else. */
function tokensOf(text: string, words: Words): Token[] | undefined {
  const tokens: Token[] = [];
  const find = (word: string) => words.units.get(bare(word));
  // Arabic writes its "and" and the next word as one.
  const afterJoin = (word: string) => {
    for (const join of words.joins) {
      const unit = word.startsWith(join) ? find(word.slice(join.length)) : undefined;
      if (unit) return unit;
    }
    return undefined;
  };
  for (const piece of text.split(new RegExp(`(${numberPattern.source})`))) {
    const chunk = piece.trim();
    if (!chunk) continue;
    if (/^\d/.test(chunk)) {
      tokens.push(readNumber(chunk, words.decimal));
      continue;
    }
    const whole = find(chunk);
    if (whole) {
      tokens.push(whole);
      continue;
    }
    const list = chunk.split(/[\s,;،、]+/).filter(Boolean);
    for (let i = 0; i < list.length; i++) {
      const word = list[i] ?? "";
      // Hebrew says "two minutes" in two words, and no digit.
      const pair = find(`${word} ${list[i + 1]}`);
      if (pair) i++;
      else if (words.joins.has(word)) continue;
      const unit = pair ?? find(word) ?? afterJoin(word);
      if (!unit) return undefined;
      tokens.push(unit);
    }
  }
  return tokens;
}

/** Seconds from numbers with units: "1 h 30 min", "1h30", "2 days". */
function readWords(text: string, smallest: DurationUnit, words: Words): number | undefined {
  const tokens = tokensOf(text, words);
  const first = tokens?.[0];
  if (!tokens || first === undefined) return undefined;
  // Swahili puts the unit before its number: "saa 1".
  if (typeof first === "object" && !first.alone) tokens.reverse();
  const found = new Map<DurationUnit, number>();
  let waiting: number | undefined;
  const add = (unit: DurationUnit, count: number) => {
    if (found.has(unit) || Number.isNaN(count)) return false;
    found.set(unit, count);
    waiting = undefined;
    return true;
  };
  for (const token of tokens) {
    if (typeof token === "number") {
      if (waiting !== undefined) return undefined;
      waiting = token;
    } else {
      const count = waiting ?? token.alone;
      if (count === undefined || !add(token.unit, count)) return undefined;
    }
  }
  if (waiting !== undefined) {
    // "1h30": what stands last without a unit counts the next smaller one.
    const before = [...found.keys()].at(-1);
    const unit = before ? UNITS[UNITS.indexOf(before) + 1] : smallest;
    if (!unit || !add(unit, waiting)) return undefined;
  }
  return [...found].reduce((sum, [unit, count]) => sum + count * SECONDS[unit], 0);
}

const isoPattern =
  /^p(?=[\dt])(?:([\d.,]+)w)?(?:([\d.,]+)d)?(?:t(?=\d)(?:([\d.,]+)h)?(?:([\d.,]+)m)?(?:([\d.,]+)s)?)?$/;

function readIso(text: string): number | undefined {
  const found = isoPattern.exec(text);
  if (!found) return undefined;
  const sizes = [7 * SECONDS.day, ...UNITS.map((unit) => SECONDS[unit])];
  const sum = sizes.reduce(
    (total, size, i) => total + Number((found[i + 1] ?? "0").replace(",", ".")) * size,
    0,
  );
  return Number.isNaN(sum) ? undefined : sum;
}

/** Seconds from "1:30", "1:04:07", and with days before it. */
function readClock(text: string, smallest: DurationUnit, words: Words): number | undefined {
  // The end is cut off first: to look for it from each place in a long text takes too long.
  const end = text.split(/[^\d:.,]/).at(-1) ?? "";
  const [, time = ""] = /(?<!\d)(\d+:.+)$/.exec(end) ?? [];
  const days = time ? text.slice(0, -time.length) : undefined;
  // Rows pasted together are no days with a time.
  if (days && /[\n\r\u2028\u2029]/.test(days)) return undefined;
  const seconds = parseClock(time);
  if (seconds === undefined) return undefined;
  const isHours = smallest !== "second" && time.split(":").length === 2;
  if (isHours && !Number.isInteger(seconds)) return undefined;
  const before = days?.trim() ? readWords(days, "day", words) : 0;
  if (before === undefined || before % SECONDS.day !== 0) return undefined;
  return before + seconds * (isHours ? 60 : 1);
}

/**
 * Reads a length of time as people type it: "1h 30m", "90 min", "1:30", "1.5h", "1,5 h", "1h30",
 * "PT1H30M", and all that formatDuration writes in the same language. The answer counts `unit` and
 * may have a fraction. Months and years are "unknown".
 */
export function parseDuration(text: string, options: ParseDurationOptions = {}): ParsedDuration {
  const { unit = "second", locale } = options;
  const words = wordsOf(locale);
  const typed = fold(text)
    .replace(/٬/g, "")
    .replace(/٫/g, words.decimal)
    // "½" has become "1⁄2" by now, and ".5" is a half.
    .replace(/(^|\s)([.,])(?=\d)/g, "$10$2");
  if (!typed) return { error: "empty" };
  const negative = /^[-−–]\s*(?=[\dp])/.exec(typed);
  const length = negative ? typed.slice(negative[0].length) : typed;
  const smallest = ordered(options.units, [unit]).at(-1) ?? unit;
  const seconds =
    readIso(length) ??
    (length.includes(":")
      ? readClock(length, smallest, words)
      : readWords(length, smallest, words));
  if (seconds === undefined || !Number.isFinite(seconds)) return { error: "unknown" };
  if (negative) return { error: "negative" };
  return { value: Math.round(seconds * 1000) / 1000 / SECONDS[unit] };
}
