/** What the fields of Mute Window hold, and the window that comes of them. */

import { type TimeZoneId, toInstant, toWallTime } from "./time-zone.js";

export interface MuteValue {
  /** When it begins; `null` for now. */
  from: number | null;
  to: number;
  reason: string;
  exceptCritical: boolean;
}

/** What a datetime-local field holds, on the clock of a zone. Empty for now. */
export function fieldTime(time: number | null | undefined, zone: TimeZoneId): string {
  return time == null ? "" : toWallTime(time, zone);
}

/** The moment that a field means. `NaN` for what is none, such as the year 20260. */
function momentOf(field: string, zone: TimeZoneId): number {
  try {
    return Date.parse(toInstant(field, zone));
  } catch {
    return Number.NaN;
  }
}

/** The minutes to begin with: those of a window that is given, else an hour if there is one. */
export function firstLength(
  given: MuteValue | undefined,
  lengths: readonly number[],
  now: number,
): number {
  const minutes = given ? Math.round((given.to - (given.from ?? now)) / 60_000) : 0;
  if (minutes > 0) return minutes;
  return lengths.includes(60) ? 60 : (lengths[0] ?? 60);
}

/** The window of the fields. Without a beginning it counts from the moment that is given. */
export function muteFrom(
  {
    from,
    minutes,
    reason,
    exceptCritical,
  }: { from: string; minutes: number; reason: string; exceptCritical: boolean },
  now: number,
  zone: TimeZoneId,
): MuteValue {
  const begin = from ? momentOf(from, zone) : null;
  return {
    from: begin,
    to: (begin ?? now) + minutes * 60_000,
    reason: reason.trim(),
    exceptCritical,
  };
}

/** What keeps a window from being sent. */
export type MuteFault = "tooLong" | "past" | "noReason";

/** The first fault of a window, `null` for none. */
export function muteFault(value: MuteValue, maxHours: number, now: number): MuteFault | null {
  if (value.to - (value.from ?? now) > maxHours * 3_600_000) return "tooLong";
  // Not `<=`: what is no number is no time to come either.
  if (!(value.to > now)) return "past";
  return value.reason ? null : "noReason";
}
