/** The usual limits of a process: what lies between them is its ordinary up and down. */
export interface ControlLimits {
  center: number;
  low: number;
  high: number;
}

/**
 * What is out of the ordinary: a value beyond a limit, one of eight or more in a row on one side of the centre, or one of
 * six or more in a row that rise or fall.
 */
export type ControlSignal = "outside" | "run" | "trend";

export type ControlKind = "individual" | "mean" | "share";

type Values = readonly (number | null | undefined)[];

const RUN = 8;
const TREND = 6;
/** Fewer values say too little about what is usual. */
const LEAST = 10;

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

export interface ControlLimitsOptions {
  /** What a value is: one measurement, the mean of several, or a share from 0 to 1. Default "individual". */
  kind?: ControlKind | undefined;
  /** How many each value stands for, for means and shares. Without them all stand for the same number. */
  counts?: Values | undefined;
  /** Works the limits out from the first so many values, so that a process that drifts can't shift them. Default all. */
  baselineRows?: number | undefined;
}

/**
 * The limits of a row of values, one entry for each. They come from the differences between neighbours, 2.66 times their
 * mean, because the standard deviation of all values is inflated by the outliers one looks for. For shares with `counts`
 * they come from the share itself. Where values stand for different numbers, each has limits of its own. `null` with fewer
 * than ten values.
 */
export function controlLimits(
  values: Values,
  { kind = "individual", counts, baselineRows }: ControlLimitsOptions = {},
): (ControlLimits | null)[] {
  const nothing = values.map(() => null);
  const countAt = (row: number) => {
    if (kind === "individual" || !counts) return 1;
    const count = counts[row];
    return isNumber(count) && count > 0 ? count : 0;
  };
  const base = values
    .slice(0, baselineRows)
    .flatMap((value, row) =>
      isNumber(value) && countAt(row) > 0 ? [{ value, count: countAt(row) }] : [],
    );
  if (base.length < LEAST) return nothing;
  const all = base.reduce((sum, { count }) => sum + count, 0);
  const first = (base[0] as { value: number }).value;
  // From the first value, so that equal ones have a mean without the noise of a sum.
  const center =
    first + base.reduce((sum, { value, count }) => sum + (value - first) * count, 0) / all;

  /** How far a limit is from the centre, for a value that stands for one. */
  let reach: number;
  if (kind === "share" && counts) reach = 3 * Math.sqrt(Math.max(0, center * (1 - center)));
  else {
    const differences = base.slice(1).map(({ value, count }, i) => {
      const before = base[i] as { value: number; count: number };
      return Math.abs(value - before.value) / Math.sqrt((1 / count + 1 / before.count) / 2);
    });
    reach = (2.66 * differences.reduce((sum, value) => sum + value, 0)) / differences.length;
  }
  return values.map((_, row) => {
    const count = countAt(row);
    if (count === 0) return null;
    const [low, high] = [-1, 1].map((side) => center + (side * reach) / Math.sqrt(count));
    const limits = { center, low: low as number, high: high as number };
    if (kind !== "share") return limits;
    return { center, low: Math.max(0, limits.low), high: Math.min(1, limits.high) };
  });
}

/**
 * Which of the values are out of the ordinary, and why: a list of signals for each. All values of a run or a trend have
 * it, from its first. `limits` are the same for all, or one entry for each value. A missing value is left out of the
 * count: the row goes on after it.
 */
export function controlSignals(
  values: Values,
  limits: ControlLimits | null | readonly (ControlLimits | null)[],
  signals: readonly ControlSignal[] = ["outside", "run"],
): ControlSignal[][] {
  const found: ControlSignal[][] = values.map(() => []);
  const limitsAt = (row: number): ControlLimits | null =>
    Array.isArray(limits) ? (limits[row] ?? null) : (limits as ControlLimits | null);
  const known = values.flatMap((value, row) => (isNumber(value) ? [{ value, row }] : []));

  /** Marks all rows of each stretch with one sign, once it is long enough. `before` is how many come before the first. */
  const mark = (signs: readonly number[], least: number, before: number, signal: ControlSignal) => {
    let start = 0;
    signs.forEach((sign, i) => {
      if (sign !== signs[i + 1]) {
        if (sign !== 0 && i - start + 1 + before >= least) {
          for (let at = start; at <= i + before; at++) {
            const row = known[at]?.row;
            if (row !== undefined) found[row]?.push(signal);
          }
        }
        start = i + 1;
      }
    });
  };

  if (signals.includes("outside")) {
    for (const { value, row } of known) {
      const own = limitsAt(row);
      // Float noise on a limit is no signal.
      const noise = 1e-12 * Math.max(Math.abs(own?.low ?? 0), Math.abs(own?.high ?? 0));
      if (own && (value < own.low - noise || value > own.high + noise)) found[row]?.push("outside");
    }
  }
  if (signals.includes("run")) {
    const sides = known.map(({ value, row }) => {
      const own = limitsAt(row);
      return own ? Math.sign(value - own.center) : 0;
    });
    mark(sides, RUN, 0, "run");
  }
  if (signals.includes("trend")) {
    const steps = known
      .slice(1)
      .map(({ value }, i) => Math.sign(value - (known[i] as { value: number }).value));
    mark(steps, TREND, 1, "trend");
  }
  return found;
}
