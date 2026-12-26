import { addDays, type PlainDate, type PlainDateTime } from "./date-utils.js";
import {
  formatRecurrence,
  listOccurrences,
  parseRecurrence,
  type RecurrenceRule,
} from "./recurrence.js";
import { type InstantLike, type TimeZoneId, toWallTime } from "./time-zone.js";

export interface SplitRecurrenceOptions {
  /** The first time of the whole series: a day, a wall-clock time or a moment. */
  start: PlainDate | PlainDateTime | InstantLike;
  /** The day from which on something changes, by the event's own clock. */
  at: PlainDate;
  /** The event's own zone. Needed for a moment, and for the end of a rule of moments. */
  timeZone?: TimeZoneId | undefined;
}

export interface SplitRecurrence {
  /** For the old series: it ends on the day before. `null` when nothing of it is left. */
  before: string | null;
  /** For the new series, which begins on that day. A number of times is what is left of it. */
  after: string;
}

/** Plain days and wall-clock times say themselves which day they are on. */
const isWall = (start: SplitRecurrenceOptions["start"]): start is string =>
  typeof start === "string" && /^\d{4}-\d\d-\d\d(T\d\d:\d\d(:\d\d)?)?$/.test(start);

/**
 * Cuts the rule of a series in two, for a change to one of its dates and all that follow. Save the old
 * series with `before`, and a new one with `after`. `null` for a rule that parseRecurrence doesn't
 * understand: only the app it comes from knows where it can be cut.
 */
export function splitRecurrence(
  rule: string,
  { start, at, timeZone }: SplitRecurrenceOptions,
): SplitRecurrence | null {
  const zone = isWall(start) ? undefined : timeZone;
  const first = isWall(start)
    ? start.slice(0, 10)
    : toWallTime(start, timeZone ?? "UTC").slice(0, 10);
  const parsed = parseRecurrence(rule, { start, timeZone: zone });
  if ("unsupported" in parsed) return null;
  const write = (one: RecurrenceRule) => formatRecurrence(one, { timeZone: zone });
  if (at <= first) return { before: null, after: write(parsed) };

  const { until, count, ...open } = parsed;
  const last = addDays(at, -1);
  // A rule that ended earlier has nothing to cut.
  const before = write({ ...open, until: until && until < last ? until : last });
  if (count === undefined) return { before, after: write(parsed) };
  const past = [...listOccurrences({ start: first, rule: parsed }, first, last, { limit: count })];
  return { before, after: write({ ...open, count: Math.max(count - past.length, 1) }) };
}
