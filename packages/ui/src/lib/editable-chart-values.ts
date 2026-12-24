// The sums of Editable Chart: what one changed value makes of all of them. No state, no DOM.

/** One number for each row, null where there is none yet. */
export type RowValues = readonly (number | null)[];

export interface RowRules {
  step: number;
  min: number;
  max?: number | undefined;
  /** Whether a row keeps its value, whatever happens to the others. */
  isLocked: (row: number) => boolean;
  /** Whether the other rows give way, so that the sum stays. */
  keepTotal: boolean;
}

/** The digits after the point that a number is written with. */
function digitsOf(number: number): number {
  const [, fraction = "", power = "0"] = /(?:\.(\d+))?(?:e([+-]\d+))?$/.exec(String(number)) ?? [];
  return Math.min(20, Math.max(0, fraction.length - Number(power)));
}

/** Adds without the noise of floats: 0.1 and 0.2 are 0.3. */
export function addExactly(a: number, b: number): number {
  return Number((a + b).toFixed(Math.max(digitsOf(a), digitsOf(b))));
}

export function sumOf(values: RowValues): number {
  return values.reduce<number>((sum, value) => addExactly(sum, value ?? 0), 0);
}

const bounded = (value: number, { min, max = Number.POSITIVE_INFINITY }: RowRules) =>
  Math.min(max, Math.max(min, value));

/** The nearest value on the steps from `min` up, within the bounds. */
export function snapped(value: number, rules: RowRules): number {
  const { step, min } = rules;
  const digits = Math.max(digitsOf(step), digitsOf(min));
  return bounded(Number((min + Math.round((value - min) / step) * step).toFixed(digits)), rules);
}

/**
 * Shares whole units out by weight, to nobody more than their `most`. What is over after rounding goes to those who lost
 * the most by it. The weights only count among those who have one.
 */
function shareOut(units: number, weights: readonly number[], most: readonly number[]): number[] {
  const shares = weights.map(() => 0);
  let left = units;
  let open = weights.map((_, i) => i).filter((i) => (most[i] as number) > 0);
  while (left > 0 && open.length > 0) {
    const sum = open.reduce((all, i) => all + (weights[i] as number), 0);
    const ideal = (i: number) => left * (sum > 0 ? (weights[i] as number) / sum : 1 / open.length);
    const full = open.filter((i) => ideal(i) >= (most[i] as number));
    if (full.length > 0) {
      const wanted = left;
      for (const i of full) {
        // Never more than there is, for the last bits of the weights.
        const share = Math.min(most[i] as number, wanted, left);
        shares[i] = share;
        left -= share;
      }
      open = open.filter((i) => !full.includes(i));
      continue;
    }
    const parts = open.map((i) => ({ i, whole: Math.floor(ideal(i) + 1e-9), exact: ideal(i) }));
    let over = left - parts.reduce((all, { whole }) => all + whole, 0);
    // To the ninth digit: beyond it the noise of floats would decide between two that lost the same.
    const lost = ({ whole, exact }: { whole: number; exact: number }) =>
      Math.round((exact - whole) * 1e9);
    parts.sort((a, b) => lost(b) - lost(a) || a.i - b.i);
    for (const { i, whole } of parts) {
      shares[i] = whole + (over > 0 ? 1 : 0);
      over -= 1;
    }
    left = 0;
  }
  return shares;
}

/**
 * All values after one row is given another one. With `keepTotal` the row moves by whole steps, as far as the others can
 * give or take, and they do so by their size. `exact` leaves a value that was typed as it is, within the bounds.
 */
export function changedValues(
  values: RowValues,
  row: number,
  wanted: number,
  rules: RowRules,
  exact = false,
): RowValues {
  if (rules.isLocked(row) || !Number.isFinite(wanted)) return values;
  const { step, min, max = Number.POSITIVE_INFINITY, keepTotal, isLocked } = rules;
  const before = values[row] ?? null;
  if (!keepTotal) {
    const next = exact ? bounded(wanted, rules) : snapped(wanted, rules);
    return next === before ? values : values.map((value, i) => (i === row ? next : value));
  }

  const from = before ?? 0;
  const stepsIn = (distance: number) => Math.max(0, Math.floor(distance / step + 1e-9));
  const more = wanted > from;
  const asked = Math.min(
    Math.round(Math.abs(wanted - from) / step),
    stepsIn(more ? max - from : from - min),
  );
  const others = values.flatMap((value, i) =>
    i === row || value === null || isLocked(i) ? [] : [{ i, value }],
  );
  const most = others.map(({ value }) => stepsIn(more ? value - min : max - value));
  const units = Math.min(
    asked,
    most.reduce((all, one) => all + one, 0),
  );
  // Nor does an empty row get a value below `min`, where the others have too little to give.
  if (units === 0 || (before === null && more && units * step < min)) return values;
  const shares = shareOut(
    units,
    others.map(({ value }) => Math.max(0, value - min)),
    most,
  );
  const next = [...values];
  // By whole steps: the digits of the step are all that a sum can gain.
  const moved = (by: number) => Number((by * step).toFixed(digitsOf(step)));
  next[row] = addExactly(from, moved(more ? units : -units));
  others.forEach(({ i, value }, k) => {
    next[i] = addExactly(value, moved(more ? -(shares[k] as number) : (shares[k] as number)));
  });
  return next;
}
