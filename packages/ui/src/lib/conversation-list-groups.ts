/**
 * Past conversations under the headings people look for them by: today, yesterday, the last week, the
 * last month, and each month before that.
 * Kept free of "use client" so server components can call it.
 */
import { formatDate } from "./date-format.js";
import { daysBetween, isPlainDate, type PlainDate } from "./date-utils.js";
import { groupByDay } from "./relative-format.js";
import {
  epochOf,
  type InstantLike,
  localTimeZone,
  type TimeZoneId,
  toWallTime,
} from "./time-zone.js";

/** The headings that aren't a month. */
export interface DateGroupLabels {
  /** Default `"Pinned"`. */
  pinned: string;
  /** Default `"Today"`. */
  today: string;
  /** Default `"Yesterday"`. */
  yesterday: string;
  /** Default `"Previous 7 days"`. */
  week: string;
  /** Default `"Previous 30 days"`. */
  month: string;
  /** Over items without a date that can be read. Default `"Older"`. */
  undated: string;
}

export interface GroupByDateOptions<Item> {
  /** When something last happened in it: an ISO text with its zone, milliseconds, a Date, or a day. */
  getDate: (item: Item) => InstantLike | PlainDate | null | undefined;
  /** Which items stand on top, whatever their date. Default: none. */
  isPinned?: ((item: Item) => boolean) | undefined;
  /**
   * The time it is, or today as "2026-12-24". `null` when it isn't known yet, as on a server: then
   * there are only months.
   */
  now: InstantLike | PlainDate | null;
  /** The language of the months. Default: the environment's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** Whose midnight counts. Default: the environment's own, so name it on a server. */
  timeZone?: TimeZoneId | undefined;
  /** The headings in other words. */
  labels?: Partial<DateGroupLabels> | undefined;
}

export interface DateGroup<Item> {
  /** `"pinned"`, `"today"`, `"yesterday"`, `"week"`, `"month"`, a month such as `"2026-11"`, or `"undated"`. */
  key: string;
  /** The heading. */
  label: string;
  items: Item[];
}

const english: DateGroupLabels = {
  pinned: "Pinned",
  today: "Today",
  yesterday: "Yesterday",
  week: "Previous 7 days",
  month: "Previous 30 days",
  undated: "Older",
};

/** Which group a day is in. A clock that is ahead gives a day after today: that is today too. */
function keyOf(date: PlainDate | null, today: PlainDate | null): string {
  if (date === null) return "undated";
  if (today === null) return date.slice(0, 7);
  const ago = daysBetween(date, today);
  if (ago <= 0) return "today";
  if (ago === 1) return "yesterday";
  if (ago <= 7) return "week";
  return ago <= 30 ? "month" : date.slice(0, 7);
}

/**
 * The items in groups with a heading each, the newest day first: Pinned, Today, Yesterday, Previous 7
 * days, Previous 30 days, then months. Days are the calendar's in `timeZone`, also when one has 23 or
 * 25 hours. Pinned items, and items of one day, keep the order they came in. There are no empty groups.
 */
export function groupByDate<Item>(
  items: readonly Item[],
  { getDate, isPinned, now, locale, timeZone = localTimeZone(), labels }: GroupByDateOptions<Item>,
): DateGroup<Item>[] {
  const today =
    now === null || isPlainDate(now) ? now : toWallTime(epochOf(now), timeZone).slice(0, 10);
  const words: Record<string, string | undefined> = { ...english, ...labels };
  const groups = new Map<string, DateGroup<Item>>();
  const add = (key: string, added: readonly Item[]) => {
    const group = groups.get(key);
    if (group) {
      group.items.push(...added);
      return;
    }
    const sameYear = today?.slice(0, 4) === key.slice(0, 4);
    const label =
      words[key] ??
      formatDate(key, { locale, parts: { month: "long", ...(!sameYear && { year: "numeric" }) } });
    groups.set(key, { key, label, items: [...added] });
  };
  const pinned = isPinned ? items.filter(isPinned) : [];
  if (pinned.length > 0) add("pinned", pinned);
  const others = isPinned ? items.filter((item) => !isPinned(item)) : items;
  for (const day of groupByDay(others, getDate, { timeZone, order: "descending" })) {
    add(keyOf(day.date, today), day.items);
  }
  return [...groups.values()];
}
