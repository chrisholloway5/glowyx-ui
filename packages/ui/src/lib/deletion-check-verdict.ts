import type { DeletionReport, DeletionWay, DeletionWays } from "../components/ui/deletion-check.js";
import { formatDate } from "./date-format.js";
import { isPlainDate } from "./date-utils.js";
import { dayBounds, epochOf, type TimeZoneId, toWallTime } from "./time-zone.js";

/** Whether a day or a moment is still to come. A day begins where the reader is. */
export function isAhead(from: string, now: number, timeZone: TimeZoneId): boolean {
  try {
    const start = epochOf(isPlainDate(from) ? dayBounds(from, timeZone).start : from);
    // Not `start > now`: that is no as well when `now` can't be read.
    return !(start <= now);
  } catch {
    // Nobody can tell, and that is no leave to delete.
    return true;
  }
}

/** The day of a day or a moment, in words. What is neither is written as it is. */
export function dayText(
  value: string,
  { locale, timeZone }: { locale: Intl.LocalesArgument; timeZone: TimeZoneId },
): string {
  try {
    const day = isPlainDate(value) ? value : toWallTime(value, timeZone).slice(0, 10);
    return formatDate(day, { locale, dateStyle: "long" });
  } catch {
    return value;
  }
}

export interface DeletionVerdict {
  /** What hangs on it, with the ways that can be offered. */
  links: DeletionReport["links"];
  /** Those with no way at all: they stand in the way, as a blocker does. */
  stuck: DeletionReport["links"];
  /** The day it waits for, unless that has come. */
  from: string | undefined;
  mayDelete: boolean;
}

/** What a report comes to. */
export function verdictOf(
  report: DeletionReport,
  { now, timeZone, canMove }: { now: number; timeZone: TimeZoneId; canMove: boolean },
): DeletionVerdict {
  const isOffered = (way: DeletionWay) => way !== "move" || canMove;
  const links = report.links
    .filter(({ count }) => count > 0)
    .map((link) => ({ ...link, ways: link.ways.filter(isOffered) }));
  const stuck = links.filter(({ ways }) => ways.length === 0);
  const { allowedFrom } = report;
  const from = allowedFrom && isAhead(allowedFrom, now, timeZone) ? allowedFrom : undefined;
  return {
    links,
    stuck,
    from,
    mayDelete: !from && stuck.length === 0 && report.blockers.length === 0,
  };
}

type Link = DeletionReport["links"][number];

/** What happens to a kind: what was chosen if it is still offered, else what needs no question. */
export function wayOf(
  { kind, ways }: Link,
  chosen: Readonly<Record<string, DeletionWay>>,
): DeletionWay | undefined {
  const way = chosen[kind];
  if (way && ways.includes(way)) return way;
  return ways.includes("keep") ? "keep" : ways.length === 1 ? ways[0] : undefined;
}

/** What to do with every kind, or the place of the first of which something is missing. */
export function waysOf(
  links: readonly Link[],
  chosen: Readonly<Record<string, DeletionWay>>,
  targets: Readonly<Record<string, string | null>>,
): { ways: DeletionWays } | { at: number; missing: "way" | "target" } {
  const ways: DeletionWays = {};
  for (const [at, link] of links.entries()) {
    const way = wayOf(link, chosen);
    if (!way) return { at, missing: "way" };
    const to = targets[link.kind];
    if (way !== "move") ways[link.kind] = { way };
    else if (to) ways[link.kind] = { way, to };
    else return { at, missing: "target" };
  }
  return { ways };
}

/** Runs a handler of the app's. Who refuses without a word still refuses. */
export async function attempt(handler: () => unknown): Promise<void> {
  try {
    await handler();
  } catch (error) {
    throw error ?? new Error();
  }
}
