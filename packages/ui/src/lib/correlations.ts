/** A measure of a table of rows: the field that holds its numbers, or that field with the name people read. */
export type CorrelationKey<K extends string = string> = K | { key: K; label: string };

/** The keys of `T` that may hold a number: what a correlation can be worked out from. */
type MeasureKey<T> = {
  [K in keyof T]-?: number extends T[K] ? K : NonNullable<T[K]> extends number ? K : never;
}[keyof T] &
  string;

export interface CorrelationsOptions {
  /**
   * "pearson" asks how near the pairs lie to a straight line. "spearman" compares ranks, for what grows together but not in
   * a line, and for values with outliers. Default "pearson".
   */
  method?: "pearson" | "spearman" | undefined;
  /** Works out as well which pairs are more than chance, at the usual 5%, as `significant`. Default false. */
  test?: boolean | undefined;
}

/** What a Correlation Matrix takes, to be spread into it. */
export interface Correlations {
  names: string[];
  /** From -1 to 1, or null where the rows don't tell. */
  matrix: (number | null)[][];
  /** How many rows have both values. */
  counts: number[][];
  /** Only with `test`: false where the pair may be chance. */
  significant?: (boolean | null)[][] | undefined;
}

/** The place of each value among all, from 1. Equal values share the middle of their places. */
function ranks(values: readonly number[]): number[] {
  const order = values
    .map((_, i) => i)
    .sort((a, b) => (values[a] as number) - (values[b] as number));
  const ranked = new Array<number>(values.length);
  for (let from = 0; from < order.length; ) {
    let to = from;
    while (
      to + 1 < order.length &&
      values[order[to + 1] as number] === values[order[from] as number]
    )
      to++;
    for (let i = from; i <= to; i++) ranked[order[i] as number] = (from + to) / 2 + 1;
    from = to + 1;
  }
  return ranked;
}

/** The distance of each value from the mean, as a share of the largest, so that no square is too large. Null if all are equal. */
function deviations(values: readonly number[]): number[] | null {
  if (values.every((value) => value === values[0])) return null;
  let mean = 0;
  values.forEach((value, i) => {
    mean += value / (i + 1) - mean / (i + 1);
  });
  const away = values.map((value) => value - mean);
  const most = away.reduce((largest, value) => Math.max(largest, Math.abs(value)), 0);
  return most > 0 ? away.map((value) => value / most) : null;
}

function pearson(first: readonly number[], second: readonly number[]): number | null {
  const [a, b] = [deviations(first), deviations(second)];
  if (!a || !b) return null;
  let [both, one, two] = [0, 0, 0];
  a.forEach((x, i) => {
    const y = b[i] as number;
    both += x * y;
    one += x * x;
    two += y * y;
  });
  // Float noise must not take a perfect line past its end.
  return Math.min(1, Math.max(-1, both / Math.sqrt(one * two)));
}

/** By Fisher's transformation: the correlation is this many standard errors away from none. */
const isMoreThanChance = (value: number, count: number) =>
  Math.abs(Math.atanh(value)) * Math.sqrt(Math.max(0, count - 3)) > 1.96;

/**
 * How strongly each pair of measures moves together, from rows of data. A pair counts the rows that have both values and
 * needs three of them. A measure that never changes moves with nothing: it gets null, where a plain sum would give NaN.
 */
export function correlations<T extends object>(
  rows: readonly T[],
  keys: readonly CorrelationKey<MeasureKey<T>>[],
  { method = "pearson", test = false }: CorrelationsOptions = {},
): Correlations {
  const measures = keys.map((each) =>
    typeof each === "string" ? { key: each as string, label: each as string } : each,
  );
  const columns = measures.map(({ key }) =>
    rows.map((row) => {
      const value = (row as Record<string, unknown>)[key];
      return typeof value === "number" && Number.isFinite(value) ? value : null;
    }),
  );
  const empty = <V>(value: V) => columns.map(() => columns.map(() => value));
  const matrix = empty<number | null>(null);
  const counts = empty(0);
  const significant = empty<boolean | null>(null);
  const put = <V>(table: V[][], i: number, j: number, value: V) => {
    (table[i] as V[])[j] = value;
    (table[j] as V[])[i] = value;
  };

  columns.forEach((one, i) => {
    for (let j = i; j < columns.length; j++) {
      const [first, second]: [number[], number[]] = [[], []];
      one.forEach((a, row) => {
        const b = (columns[j] as (number | null)[])[row] ?? null;
        if (a === null || b === null) return;
        first.push(a);
        second.push(b);
      });
      put(counts, i, j, first.length);
      if (first.length < 3) continue;
      const value =
        method === "spearman" ? pearson(ranks(first), ranks(second)) : pearson(first, second);
      if (value === null) continue;
      put(matrix, i, j, value);
      put(significant, i, j, isMoreThanChance(value, first.length));
    }
  });
  return {
    names: measures.map(({ label }) => label),
    matrix,
    counts,
    ...(test ? { significant } : {}),
  };
}

/**
 * An order that puts related measures side by side, as places in the matrix: the strongest pair first, then always the
 * measure with the strongest tie to either end of the row so far. Whether it goes along or against doesn't matter. Of
 * equal ones the earlier in the data wins, so the same numbers always give the same order.
 */
export function strengthOrder(count: number, valueAt: (i: number, j: number) => number | null) {
  const tie = (i: number, j: number) => Math.abs(valueAt(i, j) ?? 0);
  const left = new Set(Array.from({ length: count }, (_, i) => i));
  let pair: readonly [number, number] = [0, 1];
  let most = 0;
  for (let i = 0; i < count; i++) {
    for (let j = i + 1; j < count; j++) {
      if (tie(i, j) > most) {
        most = tie(i, j);
        pair = [i, j];
      }
    }
  }
  if (most === 0) return [...left];
  const order: number[] = [...pair];
  for (const each of pair) left.delete(each);
  while (left.size > 0) {
    let best = { measure: -1, tie: -1, first: false };
    for (const measure of left) {
      for (const first of [false, true]) {
        const strength = tie(order[first ? 0 : order.length - 1] as number, measure);
        if (strength > best.tie) best = { measure, tie: strength, first };
      }
    }
    left.delete(best.measure);
    if (best.first) order.unshift(best.measure);
    else order.push(best.measure);
  }
  return order;
}
