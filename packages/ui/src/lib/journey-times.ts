import { daysBetween, type PlainDateTime } from "./date-utils.js";
import { epochOf, type TimeZoneId, toWallTime } from "./time-zone.js";

/**
 * The times behind Journey Card: what the clocks show at each place, how long it takes, and how long
 * there is for each change.
 * Kept free of "use client" so any module can import it.
 */

const MINUTE = 60_000;

export interface JourneyLegTimes {
  leaves: string;
  arrives: string;
  fromZone?: TimeZoneId | undefined;
  toZone?: TimeZoneId | undefined;
  /** In minutes. */
  delay?: number | undefined;
  arrivalDelay?: number | undefined;
  /** By plane there has to be more time for a change, and a "walk" is none. */
  mode?: string | undefined;
}

export interface JourneyTime {
  /** In milliseconds since 1970, with the delay. */
  at: number;
  /** What the clocks there should have shown: "2026-12-24T22:10". */
  planned: PlainDateTime;
  /** What they will show. */
  expected: PlainDateTime;
  /** How many minutes late it is. */
  late: number;
}

export interface JourneyChange {
  /** How many minutes there are. Less than nothing when the next one has left. */
  minutes: number;
  state: "fine" | "tight" | "missed";
}

export interface JourneyFacts {
  legs: readonly { leaves: JourneyTime; arrives: JourneyTime; minutes: number }[];
  leaves: JourneyTime;
  arrives: JourneyTime;
  /** From door to door, whatever the zones. */
  minutes: number;
  /** How many days later the calendar at the end is: 1 for the next day, -1 over the date line. */
  days: number;
  /** One less than there are legs: `null` where one only starts to walk, or walks to the first of them. */
  changes: readonly (JourneyChange | null)[];
}

/** The minutes that a text says it is ahead of UTC: 60 for "+01:00". */
function offsetOf(text: string): number {
  const [, sign, hours, minutes] = /([+-])(\d\d):(\d\d)$/.exec(text) ?? [];
  const offset = Number(hours ?? 0) * 60 + Number(minutes ?? 0);
  return sign === "-" ? -offset : offset;
}

/** Whether a text says when, and not what the clocks show there. */
export const isWithoutPlace = (text: string) => /z$/i.test(text.trim());

/** Throws for a text without a zone, since nobody could tell how long the journey is. */
function timeOf(
  text: string,
  zone: TimeZoneId | undefined,
  delay: number | undefined,
): JourneyTime {
  const planned = epochOf(text);
  // Nobody leaves before the time, and a delay that isn't known is none.
  const late = Math.max(0, Math.round(delay || 0));
  const at = planned + late * MINUTE;
  const wall = (ms: number) => toWallTime(zone ? ms : ms + offsetOf(text) * MINUTE, zone ?? "UTC");
  return { at, planned: wall(planned), expected: wall(at), late };
}

const minutesFrom = (a: JourneyTime, b: JourneyTime) => Math.round((b.at - a.at) / MINUTE);

/** What there is to know about a journey. `null` without a leg. */
export function journeyFacts(
  legs: readonly JourneyLegTimes[],
  tightBelow?: number | undefined,
): JourneyFacts | null {
  const all: { leaves: JourneyTime; arrives: JourneyTime; minutes: number }[] = [];
  for (const leg of legs) {
    // Nobody misses a walk: it begins once one has got off, however late that is.
    const off = leg.mode === "walk" ? all.at(-1)?.arrives.at : undefined;
    const waits = off === undefined ? 0 : (off - epochOf(leg.leaves)) / MINUTE;
    const delay = Math.max(leg.delay || 0, waits);
    const leaves = timeOf(leg.leaves, leg.fromZone, delay);
    const arrives = timeOf(leg.arrives, leg.toZone, leg.arrivalDelay ?? delay);
    all.push({ leaves, arrives, minutes: Math.max(0, minutesFrom(leaves, arrives)) });
  }
  const [first, last] = [all[0], all.at(-1)];
  if (!first || !last) return null;
  const changes = all.slice(1).map((next, index): JourneyChange | null => {
    const mode = legs[index + 1]?.mode;
    const ridden = legs.slice(0, index + 1).filter((leg) => leg.mode !== "walk");
    if (mode === "walk" || ridden.length === 0) return null;
    const minutes = minutesFrom((all[index] ?? next).arrives, next.leaves);
    const flies = mode === "plane" || ridden.at(-1)?.mode === "plane";
    const least = tightBelow ?? (flies ? 60 : 10);
    return { minutes, state: minutes < 0 ? "missed" : minutes < least ? "tight" : "fine" };
  });
  const [from, to] = [first.leaves.expected, last.arrives.expected].map((wall) =>
    wall.slice(0, 10),
  ) as [string, string];
  return {
    legs: all,
    leaves: first.leaves,
    arrives: last.arrives,
    minutes: Math.max(0, minutesFrom(first.leaves, last.arrives)),
    days: daysBetween(from, to),
    changes,
  };
}
