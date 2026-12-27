import { parseDecimal } from "./decimal-text.js";

/** What people measure in. */
export type SizeGuideUnit = "cm" | "in";

/** A measure of one size: a number, or from and to. */
export type SizeGuideRange = number | readonly [from: number, to: number];

export interface SizeGuideSize {
  /** What your shop knows it by. */
  id: string;
  /** What it is called in each system: `{ EU: "38", UK: "10" }`. */
  labels: Readonly<Record<string, string>>;
  /** Its measures by their ids. One that is left out reads "not given". */
  measures: Readonly<Record<string, SizeGuideRange | null | undefined>>;
}

/** From and to in centimetres, the smaller first. `null` where nothing is given. */
export function endsOf(
  size: SizeGuideSize,
  measure: string,
  unit: "cm" | "mm" = "cm",
): readonly [number, number] | null {
  const given = size.measures[measure];
  const [from, to] = typeof given === "number" ? [given, given] : (given ?? []);
  if (from === undefined || to === undefined || !Number.isFinite(from + to)) return null;
  const ends = unit === "mm" ? [from / 10, to / 10] : [from, to];
  return [Math.min(...ends), Math.max(...ends)];
}

const INCH = 2.54;

/** Centimetres in another unit, and back. */
export const fromCm = (cm: number, unit: SizeGuideUnit) => (unit === "in" ? cm / INCH : cm);
export const toCm = (amount: number, unit: SizeGuideUnit) =>
  unit === "in" ? amount * INCH : amount;

const eighths = ["", "⅛", "¼", "⅜", "½", "⅝", "¾", "⅞"];

/** An amount of inches in whole ones and eighths, as a tape has them. */
export function splitInches(inches: number): { whole: number; eighths: number } {
  const all = Math.round(inches * 8);
  return { whole: Math.floor(all / 8), eighths: all % 8 };
}

/** "37½" */
export function writeInches(inches: number, locale?: Intl.LocalesArgument): string {
  const { whole, eighths: rest } = splitInches(inches);
  const sign = eighths[rest] ?? "";
  return whole === 0 && sign ? sign : `${new Intl.NumberFormat(locale).format(whole)}${sign}`;
}

/**
 * One measure of all sizes in inches, from and to. They are rounded to halves, and to finer steps only
 * where two sizes would come out the same. Ranges that follow each other in whole centimetres, 88 to
 * 91 and 92 to 95, share an end, so that no length lies in none of them.
 */
export function inchesOf(
  sizes: readonly SizeGuideSize[],
  measure: string,
  unit: "cm" | "mm" = "cm",
): (readonly [number, number] | null)[] {
  const metric = sizes.map((size) => endsOf(size, measure, unit));
  const exact = metric.map((ends) => ends && ([...ends] as [number, number]));
  for (const [index, ends] of exact.entries()) {
    const next = exact[index + 1];
    if (!ends || !next || ends[0] === ends[1] || next[0] === next[1]) continue;
    const gap = next[0] - ends[1];
    if (gap <= 0 || gap > 1) continue;
    const middle = (ends[1] + next[0]) / 2;
    ends[1] = middle;
    next[0] = middle;
  }
  let rounded: (readonly [number, number] | null)[] = [];
  for (const step of [2, 4, 8]) {
    rounded = exact.map(
      (ends) =>
        ends && [
          Math.round((ends[0] / INCH) * step) / step,
          Math.round((ends[1] / INCH) * step) / step,
        ],
    );
    const isClear = rounded.every((ends, index) => {
      const [own, before] = [metric[index], metric[index - 1]];
      const last = rounded[index - 1];
      if (!ends || !own) return true;
      if (own[0] !== own[1] && ends[0] === ends[1]) return false;
      if (!last || !before) return true;
      const isOther = own[0] !== before[0] || own[1] !== before[1];
      return !isOther || ends[0] !== last[0] || ends[1] !== last[1];
    });
    if (isClear) break;
  }
  return rounded;
}

/** Reads what somebody typed: "95", "37,5", "37½" and "37 1/2". `null` when it is no length. */
export function readLength(text: string, locale?: Intl.LocalesArgument): number | null {
  const typed = text.trim();
  const found = /(?:([⅛¼⅜½⅝¾⅞])|(?:^|[\s-])(\d{1,2})\s*[/⁄]\s*(\d{1,2}))$/u.exec(typed);
  const [, sign = "", over = "", under = ""] = found ?? [];
  const before = typed.slice(0, found?.index).trimEnd();
  const part = sign ? eighths.indexOf(sign) / 8 : Number(over) / Number(under);
  const isPart = sign !== "" || (over !== "" && part < 1);
  const whole = isPart && before === "" ? "0" : parseDecimal(isPart ? before : text, locale);
  const length = whole === null ? 0 : Number(whole) + (isPart ? part : 0);
  return length > 0 ? length : null;
}

/** Where one measure lies in the table. */
export interface SizeGuideMatch {
  /** The id of the measure. */
  measure: string;
  /** The ids of the sizes it fits, or lies between. None when it is outside of the table. */
  sizes: readonly string[];
  /** Whether it lies between two sizes. */
  between: boolean;
  /** Whether it is smaller than the smallest size, or larger than the largest. */
  outside: "below" | "above" | null;
}

/** How the finder came to a size. It has no measure of the body in it. */
export interface SizeGuideAnswer {
  /**
   * `"fits"`: all measures agree. `"between"`: they lie between two sizes. `"differs"`: they point to
   * different ones. `"outside"`: one isn't in the table. `"unclear"`: they are the same in all sizes.
   */
  reason: "fits" | "between" | "differs" | "outside" | "unclear";
  /** The id of the size to take, or `null` when there is none. */
  size: string | null;
  /** The smaller and the larger of two, unless all agree. */
  between: readonly [smaller: string, larger: string] | null;
  /** Where each measure lies. */
  matches: readonly SizeGuideMatch[];
}

interface Place {
  /** The first and the last size that it may be. */
  low: number;
  high: number;
  between: boolean;
  outside: "below" | "above" | null;
}

/** Where a length lies among the sizes that have this measure. */
function placeOf(cm: number, all: readonly (readonly [number, number] | null)[]): Place | null {
  const rows = all
    .flatMap((ends, index) => (ends ? [{ index, from: ends[0], to: ends[1] }] : []))
    .sort((a, b) => a.from - b.from || a.to - b.to);
  const [first, last] = [rows[0], rows[rows.length - 1]];
  if (!first || !last) return null;
  const at = (found: readonly { index: number }[], between: boolean): Place => {
    const places = found.map(({ index }) => index);
    return { low: Math.min(...places), high: Math.max(...places), between, outside: null };
  };
  const within = rows.filter(({ from, to }) => from <= cm && cm <= to);
  if (within.length > 0) {
    const isEnd = within.length === 2 && within[0]?.to === within[1]?.from;
    return at(within, isEnd && within[0]?.from !== within[1]?.from);
  }
  // Single numbers stand for the middle of a size, which then reaches half of the way to the next.
  const isSingle = rows.every(({ from, to }) => from === to);
  const reach = (a?: { from: number }, b?: { from: number }) =>
    isSingle && a && b ? (b.from - a.from) / 2 : 0;
  if (cm < first.from) {
    if (cm >= first.from - reach(first, rows[1])) return at([first], false);
    return { ...at([first], false), outside: "below" };
  }
  if (cm > last.to) {
    if (cm <= last.to + reach(rows[rows.length - 2], last)) return at([last], false);
    return { ...at([last], false), outside: "above" };
  }
  const above = rows.findIndex(({ from }) => from > cm);
  const [lower, upper] = [rows[above - 1], rows[above]];
  if (!lower || !upper) return null;
  const share = (cm - lower.to) / (upper.from - lower.to);
  // Near to one of them it is that one.
  if (isSingle && share <= 0.25) return at([lower], false);
  if (isSingle && share >= 0.75) return at([upper], false);
  return at([lower, upper], true);
}

/**
 * The size for some lengths in centimetres. Where they leave two, a close fit takes the smaller and
 * the others the larger. A loose fit takes one more where they leave no doubt.
 */
export function findSize(
  sizes: readonly SizeGuideSize[],
  lengths: Readonly<Record<string, number | null | undefined>>,
  fit: "close" | "regular" | "loose" = "regular",
  unit: "cm" | "mm" = "cm",
): SizeGuideAnswer | null {
  const places = Object.entries(lengths).flatMap(([measure, cm]) => {
    const all = sizes.map((size) => endsOf(size, measure, unit));
    const place = cm ? placeOf(cm, all) : null;
    return place ? [{ measure, ...place }] : [];
  });
  if (places.length === 0) return null;
  const idOf = (index: number) => sizes[index]?.id as string;
  const matches = places.map(({ measure, low, high, between, outside }): SizeGuideMatch => {
    const found = between ? [low, high] : sizes.map((_, at) => at).slice(low, high + 1);
    return { measure, sizes: outside ? [] : found.map(idOf), between, outside };
  });
  const none = { size: null, between: null, matches };
  if (places.some(({ outside }) => outside)) return { ...none, reason: "outside" };

  // What is the same in several sizes, such as a sleeve, only narrows down what the others say.
  const telling = places.filter(({ low, high, between }) => between || low === high);
  if (telling.length === 0) {
    const low = Math.max(...places.map((place) => place.low));
    const high = Math.min(...places.map((place) => place.high));
    if (low !== high) return { ...none, reason: "unclear" };
    return { size: idOf(low), between: null, matches, reason: "fits" };
  }
  const low = Math.min(...telling.map((place) => place.low));
  const high = Math.max(...telling.map((place) => place.high));
  if (low === high) {
    const taken = fit === "loose" ? Math.min(high + 1, sizes.length - 1) : high;
    return { size: idOf(taken), between: null, matches, reason: "fits" };
  }
  const isBetween = telling.every((place) => place.between && place.low === low);
  return {
    size: idOf(fit === "close" ? low : high),
    between: [idOf(low), idOf(high)],
    matches,
    reason: isBetween ? "between" : "differs",
  };
}
