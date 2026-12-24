import { type Point, smoothSegments } from "./chart-utils.js";

/** Rows by their times, late ones put in their place. Those without a time are left out, and above `max` the oldest. */
export function inOrder<T>(
  rows: readonly T[],
  timeOf: (row: T) => number | null,
  max = Number.POSITIVE_INFINITY,
): { rows: T[]; times: number[] } {
  const known = rows.flatMap((row) => {
    const time = timeOf(row);
    return time === null ? [] : [{ row, time }];
  });
  if (known.some(({ time }, i) => i > 0 && time < (known[i - 1] as { time: number }).time)) {
    known.sort((a, b) => a.time - b.time);
  }
  const kept = known.slice(Math.max(0, known.length - max));
  return { rows: kept.map(({ row }) => row), times: kept.map(({ time }) => time) };
}

/**
 * How far apart these times usually are: nine of ten are no further. 0 with fewer than two. An average would grow with
 * every gap, and the middle one says too little where they come unevenly.
 */
export function usualStep(times: readonly number[]): number {
  const steps = times.slice(1).map((time, i) => time - (times[i] as number));
  steps.sort((a, b) => a - b);
  return steps[Math.floor((steps.length - 1) * 0.9)] ?? 0;
}

/**
 * How far behind the newest row the window ends, for lines that never change where they are drawn. A new point bends a
 * smooth line back to the last but one, so two steps, and a straight one none. A quarter second more is for a feed that
 * is gathered.
 */
export function restingLag(step: number, smooth: boolean, span: number): number {
  return Math.min(span / 4, Math.max(1000, step * (smooth ? 2.1 : 1.1) + 250));
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const AGO = [
  ...[1, 2, 5, 10, 15, 30].map((n) => n * SECOND),
  ...[1, 2, 5, 10, 15, 30].map((n) => n * MINUTE),
  ...[1, 2, 3, 6, 12, 24].map((n) => n * HOUR),
];

export interface AgoTick {
  /** In milliseconds before the window's end. */
  ago: number;
  /** For `Intl.RelativeTimeFormat`: 0 or less. */
  amount: number;
  unit: "second" | "minute" | "hour";
}

/** Round distances from the end of a window back to its start, five at most and the furthest first. */
export function agoTicks(span: number): AgoTick[] {
  const step = AGO.find((size) => span / size <= 5) ?? Math.ceil(span / 5 / HOUR) * HOUR;
  const [unit, size] =
    step % HOUR === 0
      ? (["hour", HOUR] as const)
      : step % MINUTE === 0
        ? (["minute", MINUTE] as const)
        : (["second", SECOND] as const);
  const ticks: AgoTick[] = [];
  for (let ago = 0; ago <= span; ago += step) ticks.unshift({ ago, amount: -ago / size, unit });
  return ticks;
}

/** Where a line is at `x`: on it, or at its last point before that. `null` in the list breaks it. Null before its start. */
export function headOf(
  points: readonly (Point | null)[],
  x: number,
  curve: "smooth" | "linear",
): Point | null {
  let last = points.length - 1;
  while (last >= 0 && (points[last]?.x ?? Number.POSITIVE_INFINITY) > x) last--;
  const from = points[last];
  if (!from) return null;
  const to = points[last + 1];
  if (!to || !(to.x > from.x)) return from;
  const t = (x - from.x) / (to.x - from.x);
  if (curve === "linear") return { x, y: from.y + (to.y - from.y) * t };
  // A slope comes from the neighbours alone, so two points on either side are the whole line here.
  let start = last;
  while (start > last - 2 && points[start - 1]) start--;
  let end = last + 1;
  while (end < last + 3 && points[end + 1]) end++;
  const piece = smoothSegments(points.slice(start, end + 1) as Point[])[last - start];
  if (!piece) return from;
  // Its control points stand at the thirds, so that x goes evenly with t.
  const u = 1 - t;
  const y =
    u ** 3 * from.y + 3 * u * u * t * piece.c1.y + 3 * u * t * t * piece.c2.y + t ** 3 * to.y;
  return { x, y };
}

/** The point of a line that is nearest to `x`, beyond it too, or else the last before a break. */
export function nearestTo<P extends { x: number }>(
  points: readonly (P | null)[],
  x: number,
): P | null {
  let last = points.length - 1;
  while (last >= 0 && (points[last]?.x ?? Number.POSITIVE_INFINITY) > x) last--;
  const before = points[last] ?? null;
  const after = points[last + 1];
  return before && after && after.x - x < x - before.x ? after : before;
}

/** What the end of a window goes by. Its functions change it in place, once a frame. */
export interface LiveClock {
  /** The time at the end of the window. */
  time: number;
  /** When the newest row came, by the reader's clock. */
  arrived: number;
  newest: number;
  /** What the reader's clock is off by, with the lag. */
  offset: number;
  /** How far the last rows were ahead of the reader's clock when they came. */
  leads: number[];
}

/** Stands at `lag` before the newest row. */
export function startClock(newest: number, now: number, lag: number): LiveClock {
  const lead = newest - now;
  return { time: newest - lag, arrived: now, newest, offset: lead - lag, leads: [lead] };
}

/** Tells the clock of a new newest row. For one older than the last, which means other data, start another clock. */
export function tellClock(clock: LiveClock, newest: number, now: number): void {
  if (newest <= clock.newest) return;
  clock.newest = newest;
  clock.arrived = now;
  clock.leads = [...clock.leads.slice(-19), newest - now];
}

/**
 * Moves the clock on to `now`. It goes with the reader's own, so that the window glides at one pace however unevenly
 * rows come, and stands still when none came for `staleAfter`. `seconds` have gone by since the last turn: when the
 * feed's clock turns out to be another one, it gets there by going a little faster or slower.
 */
export function turnClock(
  clock: LiveClock,
  now: number,
  seconds: number,
  { lag, staleAfter, span }: { lag: number; staleAfter: number; span: number },
): number {
  // The row that was the quickest says most about the other clock. The others were on their way for longer.
  const off = Math.max(...clock.leads) - lag - clock.offset;
  const most = seconds * 250;
  clock.offset += Math.abs(off) > span / 4 ? off : Math.min(most, Math.max(-most, off));
  clock.time = Math.min(now, clock.arrived + staleAfter) + clock.offset;
  return clock.time;
}
