import { addDays, addMonths, daysBetween, startOfWeek } from "glowyx-ui";
import type { Figures, Trend, TrendPart } from "./panel-trend-data";

export type Step = "day" | "week" | "month";

/** The figures of one day, week or month: from the place `from` up to `to`, which isn't in it any more. */
export interface Stretch {
  /** Its first day that is in the period. */
  day: string;
  from: number;
  to: number;
  /** The period cuts it off, or some of its days have no figure yet. */
  isCut: boolean;
}

const known = (value: number | null | undefined): value is number =>
  typeof value === "number" && Number.isFinite(value);

/** The sum of what is known, `null` where nothing is. */
export function sum(values: Figures, from = 0, to = values.length): number | null {
  const there = values.slice(from, to).filter(known);
  return there.length > 0 ? there.reduce((all, value) => all + value, 0) : null;
}

/** The day on which the figure at a place begins. */
const dayAt = ({ start, every = "day" }: Trend, at: number) =>
  every === "month" ? addMonths(start, at) : addDays(start, every === "week" ? at * 7 : at);

/** The steps that the figures can be shown by. Weeks don't add up to months, so only days can be joined. */
export function stepsOf({ values, every = "day" }: Trend): Step[] {
  if (every !== "day") return [every];
  const steps: Step[] = ["day"];
  if (values.length >= 14) steps.push("week");
  if (values.length >= 56) steps.push("month");
  return steps;
}

/** Few enough steps to see the way they go, and enough of them to have one. */
export function usualStep(trend: Trend): Step {
  const steps = stepsOf(trend);
  const count = trend.values.length;
  if (steps.length === 1 || count <= 31) return steps[0] as Step;
  return count > 200 && steps.includes("month") ? "month" : "week";
}

export function stretchesOf(trend: Trend, step: Step, weekStart: number): Stretch[] {
  const { values, every = "day" } = trend;
  if (step === every) {
    return values.map((_, at) => ({ day: dayAt(trend, at), from: at, to: at + 1, isCut: false }));
  }
  const all: (Stretch & { key: string; whole: number })[] = [];
  values.forEach((_, at) => {
    const day = dayAt(trend, at);
    const key = step === "week" ? startOfWeek(day, weekStart) : `${day.slice(0, 7)}-01`;
    const last = all.at(-1);
    if (last?.key === key) {
      last.to = at + 1;
      return;
    }
    const whole = step === "week" ? 7 : daysBetween(key, addMonths(key, 1));
    all.push({ key, whole, day, from: at, to: at + 1, isCut: false });
  });
  return all.map(({ whole, day, from, to }) => ({
    day,
    from,
    to,
    isCut: values.slice(from, to).filter(known).length < whole,
  }));
}

/** What both times know, so that a running period is held against as many days. */
export function alike(
  values: Figures,
  before: Figures = [],
): [now: number | null, was: number | null] {
  const both = values.map((value, at) => known(value) && known(before[at]));
  return [sum(values.filter((_, at) => both[at])), sum(before.filter((_, at) => both[at]))];
}

/** A change as a share of what was before. `null` where there was nothing, or nobody knows. */
export function changeOf(now: number | null | undefined, before: number | null | undefined) {
  return known(now) && known(before) && before > 0 ? (now - before) / before : null;
}

/** One layer of the chart. */
export interface Layer {
  id: string;
  name: string;
  values: Figures;
  before?: number | null | undefined;
  sum: number;
  color: string;
}

export interface Layers {
  layers: Layer[];
  /** The parts that share the last layer. */
  others: Layer[];
}

/** The theme has five colours for charts. More can't be told apart in a stack anyway. */
const COLOURS = 5;
const grey = "color-mix(in oklab, var(--muted-foreground) 55%, var(--card))";

const add = (parts: readonly TrendPart[], count: number): Figures =>
  Array.from({ length: count }, (_, at) => sum(parts.map(({ values }) => values[at] ?? null)));

/**
 * The parts as layers, in the order in which they are given: the five largest, all the others as one, and what
 * belongs to none. A part has the colour of its place in the list and not of its rank, and so keeps it when
 * the figures change.
 */
export function layersOf(
  parts: readonly TrendPart[],
  total: Figures,
  names: { other: string; rest: string },
): Layers {
  const all = parts.map((part) => ({ ...part, sum: sum(part.values) ?? 0 }));
  const isSmall = new Set(
    all.length > COLOURS + 1
      ? [...all].sort((a, b) => b.sum - a.sum).slice(COLOURS)
      : // Six fit: the sixth in grey would look like many.
        [],
  );
  const taken = new Set<number>();
  const wish = all.map((part, at) => {
    const colour = at % COLOURS;
    if (isSmall.has(part) || taken.has(colour)) return undefined;
    taken.add(colour);
    return colour;
  });
  const coloured = all.map((part, at): Layer => {
    let colour = wish[at];
    if (colour === undefined && !isSmall.has(part)) {
      const free = [0, 1, 2, 3, 4].find((one) => !taken.has(one));
      if (free !== undefined) taken.add(free);
      colour = free;
    }
    return { ...part, color: colour === undefined ? grey : `var(--chart-${colour + 1})` };
  });
  const layers = coloured.filter((_, at) => !isSmall.has(all[at] as (typeof all)[number]));
  const others = coloured
    .filter((_, at) => isSmall.has(all[at] as (typeof all)[number]))
    .sort((a, b) => b.sum - a.sum);
  if (others.length > 0) {
    const values = add(others, total.length);
    const before = others.every((one) => known(one.before))
      ? sum(others.map((one) => one.before ?? null))
      : null;
    layers.push({
      id: "\u0000other",
      name: names.other,
      values,
      before,
      sum: sum(values) ?? 0,
      color: grey,
    });
  }
  const together = add(parts, total.length);
  const rest = total.map((value, at) =>
    known(value) ? Math.max(0, value - (together[at] ?? 0)) : null,
  );
  // Less than a thousandth is what rounding leaves.
  if ((sum(rest) ?? 0) > (sum(total) ?? 0) / 1000) {
    layers.push({
      id: "\u0000rest",
      name: names.rest,
      values: rest,
      sum: sum(rest) ?? 0,
      color: "color-mix(in oklab, var(--muted-foreground) 25%, var(--card))",
    });
  }
  return { layers, others };
}
