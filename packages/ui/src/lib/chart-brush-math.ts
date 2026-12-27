/**
 * The sums of Chart Brush: which rows a stretch holds, what a key means among them, and the stretch of a preset.
 * A place is a row's value on the index axis: its number, or for times and numbers the time or number itself.
 */
import type { ChartRange } from "../hooks/use-chart-range.js";
import { addDays } from "./date-utils.js";
import { toInstant, toWallTime } from "./time-zone.js";

/** Sums of places may miss by a rounding. */
const near = (at: number) => Math.abs(at) * 8e-15;

/** The places of the rows once each, in order, and for each the row that stands there first. */
export function distinctPlaces(
  values: readonly (number | null)[],
  order: readonly number[],
): { places: number[]; rows: number[] } {
  const places: number[] = [];
  const rows: number[] = [];
  for (const row of order) {
    const at = values[row];
    if (typeof at !== "number" || !Number.isFinite(at) || at === places[places.length - 1])
      continue;
    places.push(at);
    rows.push(row);
  }
  return { places, rows };
}

/** The first and last place that a stretch holds, as indexes into `places`. `null` is all of them. */
export function heldPlaces(places: readonly number[], range: ChartRange): [number, number] {
  const last = places.length - 1;
  if (last < 0) return [0, 0];
  if (!range) return [0, last];
  let from = places.findIndex((at) => at >= range[0] - near(at));
  if (from < 0) from = last;
  let to = last;
  while (to > from && (places[to] as number) > range[1] + near(places[to] as number)) to--;
  return [from, to];
}

/** The index of the place that is nearest to `at`. */
export function nearestPlace(places: readonly number[], at: number): number {
  let best = 0;
  for (let i = 1; i < places.length; i++) {
    if (Math.abs((places[i] as number) - at) < Math.abs((places[best] as number) - at)) best = i;
  }
  return best;
}

/** Where a key leads from index `at`, or null for a key that isn't ours. Page keys go a tenth. */
export function brushKey(key: string, at: number, last: number): number | null {
  const page = Math.max(1, Math.round((last + 1) / 10));
  const steps: Record<string, number> = {
    ArrowLeft: at - 1,
    ArrowDown: at - 1,
    ArrowRight: at + 1,
    ArrowUp: at + 1,
    PageDown: at - page,
    PageUp: at + page,
    Home: 0,
    End: last,
  };
  const next = steps[key];
  return next === undefined ? null : Math.min(last, Math.max(0, next));
}

/** The same time of day so many days earlier on the zone's clock, which the night of a change keeps. */
function daysBefore(at: number, days: number, timeZone: string): number {
  const [date, time] = toWallTime(at, timeZone, { seconds: true }).split("T") as [string, string];
  return Date.parse(toInstant(`${addDays(date, -days)}T${time}`, timeZone));
}

/**
 * The stretch of the last `value` rows, or on an axis of times of the last `value` days, as indexes into `places`.
 * It is never shorter than `least` steps, and `null` is all of them.
 */
export function presetPlaces(
  places: readonly number[],
  value: number | null,
  { time, timeZone, least }: { time: boolean; timeZone: string; least: number },
): [number, number] {
  const last = places.length - 1;
  if (value === null || last < 0) return [0, Math.max(0, last)];
  let from = last - (Math.max(1, Math.floor(value)) - 1);
  if (time) {
    // What comes after the same time of day `value` days ago: seven rows of daily data for seven days.
    const cut = daysBefore(places[last] as number, Math.max(0, Math.floor(value)), timeZone);
    const found = places.findIndex((at) => at > cut);
    from = found < 0 ? last : found;
  }
  return [Math.max(0, Math.min(from, last - least)), last];
}

/** The line of a preview through points in percent of its box. A gap breaks it, and a lone value is a dot. */
export function previewLine(points: readonly (readonly [number, number] | null)[]): string {
  let path = "";
  points.forEach((point, i) => {
    if (!point) return;
    const [x, y] = point;
    const joined = i > 0 && points[i - 1];
    path += `${joined ? "L" : "M"}${x} ${y}`;
    if (!joined && !points[i + 1]) path += "h0";
  });
  return path;
}
