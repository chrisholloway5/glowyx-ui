import type { ReactNode } from "react";
import { isPlainDate, type PlainDate } from "./date-utils.js";
import { groupByDay } from "./relative-format.js";
import { epochOf, type InstantLike, type TimeZoneId } from "./time-zone.js";
import type { Tone } from "./tone-styles.js";

/*
 * What people did, by day and with its repetitions merged. Kept free of "use client", so that a server
 * can do it for a page it draws itself.
 */

/** Whoever did something. */
export interface ActivityActor {
  /** Tells two people with one name apart. Default: the `href`, else the name. */
  id?: string | undefined;
  name: string;
  /** The address of their picture. Without one, their initials are drawn. */
  src?: string | undefined;
  /** The address of their page. Leave it out for somebody who is gone. */
  href?: string | undefined;
  /** The language of the name, where it isn't the page's, such as `"ar"`. */
  lang?: string | undefined;
}

/** What something was done to. */
export interface ActivityTarget {
  label: ReactNode;
  href?: string | undefined;
  /**
   * What several of them are called, for a run that is merged: `"files"` makes "6 files". A function gets
   * the number, for a language with more than one plural.
   */
  plural?: string | ((count: number) => string) | undefined;
}

/** A field with its old and its new value. Without the old one it was set, without the new one removed. */
export interface ActivityFieldChange {
  /** What it is called: `"Status"`. */
  field: string;
  from?: ReactNode | undefined;
  to?: ReactNode | undefined;
}

/** Something that happened: who did what, to what and when. */
export interface ActivityEntry {
  /** Names it among the others. Of two with the same one, only the first counts. */
  id: string;
  /** Whoever did it. Without one it was the system. */
  actor?: ActivityActor | null | undefined;
  /**
   * What they did: `"changed"`. The person stands before it and the target behind it. A text with
   * `{actor}` or `{target}` in it is the whole sentence: `"{target} was paid"`.
   */
  action: ReactNode;
  /** What they did it to. */
  target?: ActivityTarget | undefined;
  /** A moment (an ISO text with its zone, milliseconds or a Date), or a day such as `"2026-12-24"`. */
  time: InstantLike | PlainDate;
  /** Stands in place of the person's picture. */
  icon?: ReactNode | undefined;
  /** The colour of the icon. Default `"default"`. */
  tone?: Tone | undefined;
  /** What belongs to it, below the sentence: the words of a comment, a picture. */
  detail?: ReactNode | undefined;
  /** The fields it changed. */
  changes?: readonly ActivityFieldChange[] | undefined;
}

export interface GroupActivitiesOptions {
  /** Whose days they are. At 23:30 in New York it is tomorrow in London. */
  timeZone: TimeZoneId;
  /** `"none"` puts all of them into one group. Default `"day"`. */
  group?: "day" | "none" | undefined;
  /** Merges what one person did again and again. Default `true`. */
  merge?: boolean | undefined;
  /** How many minutes at most lie between two that are merged. Default `15`. */
  within?: number | undefined;
}

/** One line of the history: an entry, or several that say the same of other targets. */
export interface ActivityRun<Entry extends ActivityEntry = ActivityEntry> {
  /** The id of its oldest entry, which stays the same when newer ones join. A key for React. */
  id: string;
  /** What it stands for, in the order they came. */
  entries: readonly [Entry, ...Entry[]];
}

export interface ActivityDay<Entry extends ActivityEntry = ActivityEntry> {
  /** `null` with `group: "none"`, and for entries whose time can't be read, which come last. */
  date: PlainDate | null;
  runs: ActivityRun<Entry>[];
}

/** What a time says in milliseconds. A day has none, and neither has what can't be read. */
function momentOf(time: ActivityEntry["time"]): number {
  try {
    return isPlainDate(time) ? Number.NaN : epochOf(time);
  } catch {
    return Number.NaN;
  }
}

const doer = ({ actor }: ActivityEntry) => (actor ? (actor.id ?? actor.href ?? actor.name) : null);

/** Whether an entry has something of its own to show, which must not disappear in a run. */
const isMore = ({ detail, changes }: ActivityEntry) =>
  Boolean(changes?.length) || (detail != null && typeof detail !== "boolean" && detail !== "");

/** Whether `next` says the same as `last`, soon enough after it or before it. */
function goesOn(last: ActivityEntry, next: ActivityEntry, within: number): boolean {
  return (
    typeof last.action === "string" &&
    last.action === next.action &&
    doer(last) === doer(next) &&
    last.tone === next.tone &&
    Boolean(last.target) === Boolean(next.target) &&
    !isMore(last) &&
    !isMore(next) &&
    // Never true for a day, which hasn't got a number, unless both are the same.
    (last.time === next.time ||
      Math.abs(momentOf(last.time) - momentOf(next.time)) <= within * 60_000)
  );
}

function runsOf<Entry extends ActivityEntry>(
  entries: readonly Entry[],
  { merge = true, within = 15 }: GroupActivitiesOptions,
): ActivityRun<Entry>[] {
  const runs: [Entry, ...Entry[]][] = [];
  for (const entry of entries) {
    const run = runs.at(-1);
    const last = run?.at(-1);
    if (merge && run && last && goesOn(last, entry, within)) run.push(entry);
    else runs.push([entry]);
  }
  return runs.map((entries) => {
    const [first] = entries;
    const last = entries.at(-1) ?? first;
    const isRising = momentOf(first.time) < momentOf(last.time);
    return { id: (isRising ? first : last).id, entries };
  });
}

/**
 * The entries by the day they happened on in a zone, with the runs merged: the same action by the same
 * person, each at most `within` minutes from the one before it. Days and entries keep the order they come
 * in. An entry with a `detail` or with `changes` always stands alone.
 */
export function groupActivities<Entry extends ActivityEntry>(
  entries: readonly Entry[],
  options: GroupActivitiesOptions,
): ActivityDay<Entry>[] {
  const known = new Set<string>();
  // A server that sends pages while entries are added sends some of them twice.
  const all = entries.filter(({ id }) => known.size < known.add(id).size);
  if (options.group === "none") {
    return all.length > 0 ? [{ date: null, runs: runsOf(all, options) }] : [];
  }
  return groupByDay(all, ({ time }) => time, options).map(({ date, items }) => ({
    date,
    runs: runsOf(items, options),
  }));
}
