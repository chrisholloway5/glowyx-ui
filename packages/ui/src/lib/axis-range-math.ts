// Where the ends of a range on an axis can stand. What moves them is components/charts/axis-range.

/** The fewest pixels between two values of a drag. */
const APART = 2;

/** Without the last digits of a sum such as 0.1 + 0.2. */
export const tidy = (value: number) => Number(value.toPrecision(12));

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** The largest 1, 2 or 5 × 10ⁿ that is no more than `most`. */
export function niceStep(most: number): number {
  const unit = 10 ** Math.floor(Math.log10(most) + 1e-9);
  const times = most / unit + 1e-9;
  return tidy(unit * (times >= 5 ? 5 : times >= 2 ? 2 : 1));
}

/** The next multiple of `step`, or the one `count` multiples on. A negative count goes down. */
export function nextStep(from: number, step: number, count: number): number {
  const at = from / step;
  return tidy(((count > 0 ? Math.floor(at + 1e-6) : Math.ceil(at - 1e-6)) + count) * step);
}

/**
 * The nearest value that a drag stops at: a multiple of the step, or of 2, 5, 10 … steps where one is less than two
 * pixels, so that a drag finds round numbers. The ends of the axis are always among them.
 */
export function stopAt(
  place: number,
  {
    min,
    max,
    step,
    length,
  }: {
    min: number;
    max: number;
    step: number;
    /** The pixels from `min` to `max`. */
    length: number;
  },
): number {
  const width = (step / (max - min)) * length;
  // The least 1, 2 or 5 × 10ⁿ that is wide enough.
  const times = width >= APART ? 1 : 1 / niceStep(width / APART);
  const wide = step * times;
  const stop = clamp(tidy(Math.round(place / wide) * wide), min, max);
  return [min, max].find((end) => Math.abs(place - end) < Math.abs(place - stop)) ?? stop;
}

/** A range that keeps its width when it is moved to begin at `from`, and stops at the ends of the axis. */
export function movedBar(from: number, width: number, min: number, max: number): [number, number] {
  if (from + width >= max) return [tidy(max - width), max];
  return [Math.max(min, from), tidy(Math.max(min, from) + width)];
}
