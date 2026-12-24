/**
 * The sentences of a summary, with named places in braces. A language orders the places its own way, and may leave some
 * out. An empty text leaves its sentence out.
 */
export interface ChartSummaryText {
  /**
   * Two values or more. Places: {series}, {first}, {firstAt}, {last}, {lastAt}, {highest}, {highestAt}, {lowest},
   * {lowestAt}, where "At" is the name of the row. Default "{series}: from {first} to {last}, highest {highest} at
   * {highestAt}, lowest {lowest} at {lowestAt}."
   */
  change: string;
  /** Two values or more, all equal. Places: {series}, {value}. Default "{series}: {value} throughout." */
  same: string;
  /** One value. Places: {series}, {value}, {label}. Default "{series}: {value} at {label}." */
  one: string;
  /** No value. Places: {series}. Default "{series}: no data." */
  none: string;
  /** After a series that has gaps. Places: {series}, {count}, {total}. Default "{count} of {total} values missing." */
  missing: string;
  /** At the end, when some series are left out. Places: {count}. Default "{count} more series." */
  more: string;
}

const english: ChartSummaryText = {
  change:
    "{series}: from {first} to {last}, highest {highest} at {highestAt}, lowest {lowest} at {lowestAt}.",
  same: "{series}: {value} throughout.",
  one: "{series}: {value} at {label}.",
  none: "{series}: no data.",
  missing: "{count} of {total} values missing.",
  more: "{count} more series.",
};

/** Up to this many series are all spoken of. */
const ALL = 4;
/** Of more, this many. */
const SOME = 3;

/** Writes `places` into the braces of `template`. A place it doesn't know stays as written, so the mistake shows. */
export function fillTemplate(
  template: string,
  places: Readonly<Record<string, string | number>>,
): string {
  // In one pass, so that a name with braces in it is never taken for a place.
  return template.replace(/\{(\w+)\}/g, (written, name: string) =>
    Object.hasOwn(places, name) ? String(places[name]) : written,
  );
}

/** The rows where a series starts, ends, is highest and is lowest, and how many values it has. */
function extremes(values: readonly (number | null)[] | undefined, count: number) {
  const value = (row: number) => values?.[row] as number;
  let present = 0;
  let first = -1;
  let last = -1;
  let high = -1;
  let low = -1;
  for (let row = 0; row < count; row++) {
    if (!Number.isFinite(value(row))) continue;
    present++;
    if (first < 0) {
      first = row;
      high = row;
      low = row;
    }
    last = row;
    if (value(row) > value(high)) high = row;
    if (value(row) < value(low)) low = row;
  }
  return { present, first, last, high, low };
}

export interface SummarizeOptions {
  /** Writes a value as the chart does. `series` is the place of its series, for a chart with two formats. */
  formatValue: (value: number, series: number) => string;
  text?: { readonly [K in keyof ChartSummaryText]?: string | undefined } | undefined;
  /**
   * For an axis with small values on top, such as places in a ranking: the smallest is then the highest, and of many
   * series it speaks about those with the smallest last value. Default false.
   */
  reverse?: boolean | undefined;
}

/**
 * What a listener gets instead of thirty numbers: where each series starts and ends, and where it is highest and lowest,
 * the first of equals. Facts only. `rows` are the names of the rows, and `values` holds a list for each series. Of more
 * than four series it speaks about the three with the highest last value, in the order given, and counts the others.
 */
export function summarizeSeries(
  rows: readonly string[],
  series: readonly { readonly label: string }[],
  values: readonly (readonly (number | null)[])[],
  { formatValue, text, reverse = false }: SummarizeOptions,
): string {
  const say = (sentence: keyof ChartSummaryText, places: Record<string, string | number>) =>
    fillTemplate(text?.[sentence] ?? english[sentence], places);
  const nameOf = (row: number) => rows[row] || String(row + 1);

  const all = series.map(({ label }, s) => ({
    label,
    s,
    // Plus 0, because Intl writes "-0".
    valueAt: (row: number) => formatValue((values[s]?.[row] as number) + 0, s),
    end: Number.NEGATIVE_INFINITY,
    ...extremes(values[s], rows.length),
  }));
  let told = all;
  if (all.length > ALL) {
    for (const item of all) {
      if (item.present > 0) item.end = values[item.s]?.[item.last] as number;
    }
    // Not a subtraction: two series without a value would give NaN.
    const byEnd = [...all].sort((a, b) => (a.end === b.end ? a.s - b.s : a.end < b.end ? 1 : -1));
    const first = reverse ? byEnd.filter(({ present }) => present > 0).reverse() : byEnd;
    told = first.slice(0, SOME).sort((a, b) => a.s - b.s);
  }

  const sentences = told.flatMap(({ label, present, first, last, s, valueAt, ...most }) => {
    const [high, low] = reverse ? [most.low, most.high] : [most.high, most.low];
    if (present === 0) return say("none", { series: label });
    const gaps = rows.length - present;
    const missing =
      gaps > 0 ? say("missing", { series: label, count: gaps, total: rows.length }) : "";
    if (present === 1) {
      return [say("one", { series: label, value: valueAt(first), label: nameOf(first) }), missing];
    }
    if (values[s]?.[high] === values[s]?.[low]) {
      return [say("same", { series: label, value: valueAt(first) }), missing];
    }
    return [
      say("change", {
        series: label,
        first: valueAt(first),
        firstAt: nameOf(first),
        last: valueAt(last),
        lastAt: nameOf(last),
        highest: valueAt(high),
        highestAt: nameOf(high),
        lowest: valueAt(low),
        lowestAt: nameOf(low),
      }),
      missing,
    ];
  });
  if (told.length < all.length) sentences.push(say("more", { count: all.length - told.length }));
  return sentences.filter(Boolean).join(" ");
}
