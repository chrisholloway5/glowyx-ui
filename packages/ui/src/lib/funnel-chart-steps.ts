import { fillTemplate } from "./chart-summary.js";
import { round } from "./chart-utils.js";

// What a funnel draws and says of each step.

/** One list for each series, with a value for each step. `null` is a missing one. */
type Values = readonly (readonly (number | null)[])[];

/** From where to where one series goes in a step, in percent across the funnel. */
export interface FunnelSpan {
  at: number;
  size: number;
}

/** The sum of a step, or null when nothing is known of it. */
export const totalOf = (values: Values, row: number) =>
  values.reduce<number | null>((sum, list) => {
    const each = list[row] ?? null;
    return each === null ? sum : (sum ?? 0) + each;
  }, null);

/**
 * The spans of all steps, a list for each step with one for each series. They are measured from the widest step and not
 * from the first, because people may join on the way. `share` is how much of an entrance is done.
 */
export function funnelSpans(
  values: Values,
  count: number,
  align: "center" | "start",
  share = 1,
): FunnelSpan[][] {
  const sizes = Array.from({ length: count }, (_, row) =>
    values.map((list) => Math.max(0, list[row] ?? 0)),
  );
  const sums = sizes.map((step) => step.reduce((sum, each) => sum + each, 0));
  const widest = Math.max(0, ...sums) || 1;
  return sizes.map((step, row) => {
    const scale = (100 * share) / widest;
    let at = align === "start" ? 0 : (100 - (sums[row] as number) * scale) / 2;
    return step.map((each) => {
      const span = { at: round(at), size: round(each * scale) };
      at += each * scale;
      return span;
    });
  });
}

/** One series between two steps, in a box of 100 by 100 that the steps cross from top to bottom. */
export function jointPath(from: FunnelSpan, to: FunnelSpan, smooth: boolean): string {
  const [a, b, c, d] = [from.at, from.at + from.size, to.at, to.at + to.size].map(round);
  return smooth
    ? `M${a} 0H${b}C${b} 50 ${d} 50 ${d} 100H${c}C${c} 50 ${a} 50 ${a} 0Z`
    : `M${a} 0H${b}L${d} 100H${c}Z`;
}

/** Small shares keep two figures, and one just beside the whole has as many as it takes not to read as all of it. */
export function writeRate(rate: number, locale: Intl.LocalesArgument): string {
  const off = Math.abs(1 - rate) * 100;
  return new Intl.NumberFormat(locale, {
    style: "percent",
    ...(rate < 0.1
      ? { maximumSignificantDigits: 2 }
      : {
          maximumFractionDigits: off > 0 && off < 1 ? Math.min(20, Math.ceil(-Math.log10(off))) : 0,
        }),
  }).format(rate);
}

export interface FunnelWords {
  /** The names of the series, where they split the steps. */
  parts: readonly string[];
  noValueLabel: string;
  locale: Intl.LocalesArgument;
  /** Writes a number of people. */
  write: (count: number) => string;
  rate: "previous" | "first" | "both" | "none";
  highlightDrop: boolean;
  rateLabel: string;
  dropLabel: string;
  gainLabel: string;
  largestDropLabel: string;
}

/** A share as written, and the words that say what it is of. After a step of nobody it is a dash, without words. */
export interface FunnelRate {
  text: string;
  words?: string | undefined;
}

export interface FunnelStepText {
  name: string;
  total: number | null;
  /** The total as written. */
  written: string;
  /** The number of each series, where they split the step. */
  parts: string[];
  previous: FunnelRate | undefined;
  first: FunnelRate | undefined;
  /** How many were lost or joined. */
  change: string | undefined;
  /** Whether that is the loss to mark. */
  isLargest: boolean;
  /** All of it in words, for screen readers. */
  words: string;
}

/** What to write at each step. */
export function funnelTexts(
  names: readonly string[],
  values: Values,
  words: FunnelWords,
): FunnelStepText[] {
  const { locale, write, rate, rateLabel } = words;
  const ofPrevious = rate === "previous" || rate === "both";
  const ofFirst = rate === "first" || rate === "both";
  const textOf = (each: number | null) => (each === null ? words.noValueLabel : write(each));
  const totals = names.map((_, row) => totalOf(values, row));
  const lost = totals.map((total, row) => {
    const before = totals[row - 1] ?? null;
    return total === null || before === null ? 0 : before - total;
  });
  const most = Math.max(0, ...lost);
  const largest = words.highlightDrop && most > 0 ? lost.indexOf(most) : -1;

  return totals.map((total, row) => {
    const shareOf = (at: number): FunnelRate | undefined => {
      const whole = totals[at] ?? null;
      if (at >= row || total === null || whole === null) return undefined;
      // Nobody can be a share of nobody.
      if (!(whole > 0)) return { text: "–" };
      const text = writeRate(total / whole, locale);
      return { text, words: fillTemplate(rateLabel, { rate: text, name: names[at] as string }) };
    };
    const previous = ofPrevious ? shareOf(row - 1) : undefined;
    const isLargest = row === largest;
    const count = lost[row] as number;
    const label = isLargest
      ? words.largestDropLabel
      : count > 0
        ? words.dropLabel
        : words.gainLabel;
    // In the second step the one before is the first.
    const first = ofFirst && !(row === 1 && previous) ? shareOf(0) : undefined;
    const change =
      count !== 0 && (ofPrevious || isLargest)
        ? fillTemplate(label, { count: write(Math.abs(count)) })
        : undefined;
    const written = textOf(total);
    const parts = total === null ? [] : words.parts.map((_, s) => textOf(values[s]?.[row] ?? null));
    return {
      name: names[row] as string,
      total,
      written,
      parts,
      previous,
      first,
      change,
      isLargest,
      words: [
        written,
        ...parts.map((part, s) => `${words.parts[s]} ${part}`),
        previous?.words,
        first?.words,
        change,
      ]
        .filter(Boolean)
        .join(", "),
    };
  });
}
