/** People who began at the same time, and how many of them were left in each period after it. */
export interface CohortRow {
  /** Names the cohort: "January". */
  label: string;
  /** How many began. Each share is one of these. */
  size: number;
  /**
   * How many were left in period 0, 1, 2 and so on, or what they spent. What isn't over yet is left off at the end, or
   * `null`; a `null` with a number after it is one that is missing.
   */
  values: readonly (number | null)[];
  /** Tells two cohorts with the same label apart. Default the label. */
  id?: string | undefined;
}

export interface CohortCell {
  /** A share of the size, or the count itself. */
  value: number | null;
  /** "none" is a share of a cohort in which nobody began. "future" hasn't happened yet. */
  kind: "value" | "missing" | "none" | "future";
  /** Whether the period still runs, so that the number will grow. */
  running: boolean;
}

export interface CohortView {
  /** A row for each cohort and a cell for each period. */
  cells: readonly (readonly CohortCell[])[];
  /** One for each period: the average of the cohorts that have finished it. */
  average: readonly (number | null)[];
  /** Whether the first row is the oldest cohort. */
  oldestFirst: boolean;
}

export interface CohortOptions {
  /** Shares of each cohort's size, or the numbers as they are. Default "percent". */
  show?: "percent" | "count" | undefined;
  /** Says that the last number of each cohort is one of a period that still runs. Default false. */
  partialLast?: boolean | undefined;
}

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

/** The place of the last number, or -1. */
export function lastNumber(values: readonly (number | null)[]): number {
  let last = values.length - 1;
  while (last >= 0 && !isNumber(values[last])) last--;
  return last;
}

/**
 * What each cell of the triangle holds. The average weighs each cohort by its size and counts only those that have finished
 * the period: a mean of percentages would give ten people the weight of ten thousand.
 */
export function readCohorts(
  data: readonly CohortRow[],
  { show = "percent", partialLast = false }: CohortOptions = {},
): CohortView {
  const ends = data.map(({ values }) => lastNumber(values));
  const periods = Math.max(0, ...ends.map((end) => end + 1));
  const known = ends.filter((end) => end >= 0);
  const oldestFirst = (known[0] ?? 0) >= (known.at(-1) ?? 0);
  // In a table that stops at twelve periods, many cohorts have a last one. It still runs for the newest of them alone.
  const longest = oldestFirst ? ends.lastIndexOf(periods - 1) : ends.indexOf(periods - 1);

  const cells = data.map(({ size, values }, row) => {
    const end = ends[row] as number;
    return Array.from({ length: periods }, (_, period): CohortCell => {
      const value = values[period];
      if (period > end) return { value: null, kind: "future", running: false };
      if (!isNumber(value)) return { value: null, kind: "missing", running: false };
      const running = partialLast && period === end && (end < periods - 1 || row === longest);
      if (show === "count") return { value, kind: "value", running };
      return size > 0
        ? { value: value / size, kind: "value", running }
        : { value: null, kind: "none", running };
    });
  });

  const average = Array.from({ length: periods }, (_, period) => {
    let sum = 0;
    let weight = 0;
    cells.forEach((row, i) => {
      const { kind, running } = row[period] as CohortCell;
      if (kind !== "value" || running) return;
      const { size, values } = data[i] as CohortRow;
      sum += values[period] as number;
      weight += show === "count" ? 1 : size;
    });
    return weight > 0 ? sum / weight : null;
  });
  return { cells, average, oldestFirst };
}

/** One period of `cohortSeries`: a number for each line. */
export interface CohortCurve {
  period: number;
  [line: string]: number | null;
}

export interface CohortSeriesOptions extends CohortOptions {
  /** How many of the newest cohorts have a line of their own beside the average. Default 3. */
  newest?: number | undefined;
  /** Default "Average". */
  averageLabel?: string | undefined;
}

/**
 * The same cohorts as curves: the average and the newest ones, for a Line Chart.
 * `<LineChart {...cohortSeries(data)} label="Retention" format={{ style: "percent" }} />`. The future is a gap, and so is
 * a period that still runs.
 */
export function cohortSeries(
  data: readonly CohortRow[],
  { newest = 3, averageLabel = "Average", ...options }: CohortSeriesOptions = {},
): { data: CohortCurve[]; index: "period"; series: { key: string; label: string }[] } {
  const { cells, average, oldestFirst } = readCohorts(data, options);
  const rows = data.map((_, row) => row);
  if (oldestFirst) rows.reverse();
  const shown = rows.slice(0, Math.max(0, newest));
  return {
    data: average.map((mean, period) => {
      const curve: CohortCurve = { period, average: mean };
      for (const row of shown) {
        const cell = cells[row]?.[period];
        curve[`cohort-${row}`] = !cell || cell.running ? null : cell.value;
      }
      return curve;
    }),
    index: "period",
    series: [
      { key: "average", label: averageLabel },
      ...shown.map((row) => ({ key: `cohort-${row}`, label: (data[row] as CohortRow).label })),
    ],
  };
}
