/**
 * The sums of a Split Input. They are done in whole numbers, so that nothing is lost to 0.1 + 0.2.
 * Kept free of "use client" so any module can import it.
 */

/** A line in whole numbers: cents, for a step of 0.01. */
export interface SplitLine {
  value: number;
  min: number;
  max: number;
  /** Whether the others leave it alone. */
  locked: boolean;
}

/** More places than that are what a division left behind. */
const MOST_PLACES = 6;

const sum = (values: readonly number[]) => values.reduce((all, value) => all + value, 0);
const within = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** How many decimal places these numbers need, up to six. */
export function placesFor(numbers: readonly number[]): number {
  const places = numbers.map((number) => {
    const [, digits = "", power = "0"] = /(?:\.(\d+))?(?:e-(\d+))?$/.exec(String(number)) ?? [];
    return digits.length + Number(power);
  });
  return Math.min(Math.max(0, ...places), MOST_PLACES);
}

/**
 * Hands out `amount` by weight, in whole steps where that comes out even, and to nobody more than there
 * is room for. The largest remainders get what is left over. Without any weight all are the same.
 */
function handOut(
  amount: number,
  rooms: readonly number[],
  weights: readonly number[],
  step: number,
): number[] {
  const given = rooms.map(() => 0);
  const roomOf = (i: number) => (rooms[i] as number) - (given[i] as number);
  const give = (i: number, more: number) => {
    given[i] = (given[i] as number) + more;
    left -= more;
  };
  let left = Math.min(amount, sum(rooms));

  while (left > 0) {
    const open = rooms.flatMap((_, i) => (roomOf(i) > 0 ? [i] : []));
    const weighty = open.filter((i) => (weights[i] as number) > 0);
    const takers = weighty.length > 0 ? weighty : open;
    const weightOf = (i: number) => (weighty.length > 0 ? (weights[i] as number) : 1);
    const all = sum(takers.map(weightOf));
    const parts = takers.map((i) => ({ i, part: (left / all) * weightOf(i) }));

    // Whoever would get more than fits is full, and the others share what that leaves.
    const full = parts.filter(({ i, part }) => part >= roomOf(i));
    if (full.length > 0) {
      for (const { i } of full) give(i, Math.min(roomOf(i), left));
      continue;
    }
    const inSteps = parts.map(({ i, part }) => {
      const whole = Math.floor(part / step + 1e-9);
      // Rounded, so that noise doesn't decide between two that are the same.
      return { i, whole: whole * step, rest: Math.round((part / step - whole) * 1e6) };
    });
    for (const { i, whole } of inSteps) give(i, whole);
    inSteps.sort((a, b) => b.rest - a.rest || a.i - b.i);
    for (const { i } of inSteps) give(i, Math.max(Math.min(step, left, roomOf(i)), 0));
  }
  return given;
}

/** Moves the lines that aren't locked by as little as it takes for all to be `total` together. */
export function settleSplit(lines: readonly SplitLine[], total: number, step: number): number[] {
  const values = lines.map(({ value, min, max, locked }) =>
    locked ? value : within(value, min, max),
  );
  const missing = total - sum(values);
  const rooms = lines.map(({ min, max, locked }, i) => {
    const value = values[i] as number;
    return locked ? 0 : missing > 0 ? max - value : value - min;
  });
  const moved = handOut(Math.abs(missing), rooms, values, step);
  return values.map((value, i) => value + Math.sign(missing) * (moved[i] as number));
}

/** `total` in even parts, each within its line's limits. */
export function shareEvenly(
  lines: readonly Pick<SplitLine, "min" | "max">[],
  total: number,
  step: number,
): number[] {
  /** The lines whose least is more than an even part. They get that, and the others share the rest. */
  const above = new Set<number>();
  for (;;) {
    const least = lines.map(({ min }, i) => (above.has(i) ? min : 0));
    const even = handOut(
      Math.max(total - sum(least), 0),
      lines.map(({ max }, i) => (above.has(i) ? 0 : max)),
      lines.map(() => 1),
      step,
    );
    const values = even.map((value, i) => value + (least[i] as number));
    const low = lines.flatMap(({ min }, i) => ((values[i] as number) < min ? [i] : []));
    if (low.length === 0) return values;
    for (const i of low) above.add(i);
  }
}

/**
 * Gives one line another value and takes the difference from the others, in proportion to what they
 * have. What they can't give or take, it doesn't get: the sum stays what it was.
 */
export function moveInSplit(
  lines: readonly SplitLine[],
  index: number,
  wanted: number,
  step: number,
): number[] {
  const line = lines[index] as SplitLine;
  const more = within(wanted, line.min, line.max) - line.value;
  const way = Math.sign(more);
  const moved = handOut(
    Math.abs(more),
    lines.map(({ value, min, max, locked }, i) =>
      i === index || locked ? 0 : Math.max(way > 0 ? value - min : max - value, 0),
    ),
    lines.map(({ value }) => value),
    step,
  );
  return lines.map(
    ({ value }, i) => value + way * (i === index ? sum(moved) : -(moved[i] as number)),
  );
}

/**
 * Shares a total between so many, as evenly as whole steps allow and without losing any of it: 100 in
 * three is 34, 33 and 33. The first ones get what is left over.
 */
export function splitEvenly(total: number, count: number, step = 1): number[] {
  const unit = 10 ** placesFor([total, step]);
  const amount = Math.round(Math.abs(total) * unit);
  const parts = Array.from({ length: Math.max(Math.floor(count), 0) }, () => 0);
  return handOut(
    amount,
    parts.map(() => amount),
    parts,
    Math.max(Math.round(Math.abs(step) * unit), 1),
  ).map((part) => (Math.sign(total) * part) / unit || 0);
}
