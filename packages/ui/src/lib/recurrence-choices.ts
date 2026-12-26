/**
 * What a Recurrence Editor offers for an event that begins on a day, and what becomes of a rule when
 * that day changes. Kept free of "use client".
 */
import {
  addDays,
  addMonths,
  addYears,
  daysBetween,
  daysOfMonth,
  monthOf,
  type PlainDate,
  startOfWeek,
  type Weekday,
} from "./date-utils.js";
import {
  listOccurrences,
  type RecurrenceFrequency,
  type RecurrenceNth,
  type RecurrenceRule,
} from "./recurrence.js";

/** The day in a month on which something repeats: by its number, or as one of the month's weekdays. */
export type RecurrenceDay = Pick<RecurrenceRule, "monthDay" | "nth">;

/** What an end may be at most. */
export interface RecurrenceLimits {
  maxUntil?: PlainDate | undefined;
  maxCount?: number | undefined;
}

export const weekdayOf = (day: PlainDate) => daysBetween(startOfWeek(day, 0), day) as Weekday;

const dayOf = (day: PlainDate) => Number(day.slice(8));
const monthNumberOf = (day: PlainDate) => Number(day.slice(5, 7));
const daysLeft = (day: PlainDate) => daysOfMonth(monthOf(day)).length - dayOf(day);

/**
 * All that a day is in its month: 31 December 2026 is the 31st, the last day and the last Thursday. The
 * first is what most people mean.
 */
export function daysLike(start: PlainDate): RecurrenceDay[] {
  const weekday = weekdayOf(start);
  const week = Math.ceil(dayOf(start) / 7);
  const days: RecurrenceDay[] = [{ monthDay: dayOf(start) }];
  if (daysLeft(start) === 0) days.push({ monthDay: -1 });
  if (week < 5) days.push({ nth: { week: week as RecurrenceNth["week"], weekday } });
  if (daysLeft(start) < 7) days.push({ nth: { week: -1, weekday } });
  return days;
}

export const keyOfDay = ({ monthDay, nth }: RecurrenceDay) =>
  nth ? `${nth.week}/${nth.weekday}` : String(monthDay);

/** The day of a rule for months or years, which is the start's when it names none. */
export const dayOfRule = ({ monthDay, nth }: RecurrenceRule, start: PlainDate): RecurrenceDay =>
  nth ? { nth } : { monthDay: monthDay ?? dayOf(start) };

/** The same rule on another day of the month, and of the start's month in a rule for years. */
export function withDay(
  rule: RecurrenceRule,
  { monthDay, nth }: RecurrenceDay,
  start: PlainDate,
): RecurrenceRule {
  const isYearly = rule.frequency === "yearly";
  return {
    ...rule,
    month: isYearly ? (rule.month ?? monthNumberOf(start)) : undefined,
    nth,
    monthDay: nth ? undefined : monthDay,
  };
}

const defaultEnds = {
  daily: (start: PlainDate) => addMonths(start, 1),
  weekly: (start: PlainDate) => addMonths(start, 3),
  monthly: (start: PlainDate) => addYears(start, 1),
  yearly: (start: PlainDate) => addYears(start, 5),
};

/** A day to begin with when somebody wants an end, near enough to be looked at in a calendar. */
export function untilFor(
  frequency: RecurrenceFrequency,
  start: PlainDate,
  { maxUntil }: RecurrenceLimits,
): PlainDate {
  const until = defaultEnds[frequency](start);
  return maxUntil && maxUntil < until ? maxUntil : until;
}

export const countFor = ({ maxCount = 10 }: RecurrenceLimits) => Math.min(10, maxCount);

/** Gives a rule without an end the furthest one, where one has to be. */
export function withLimits(rule: RecurrenceRule, limits: RecurrenceLimits): RecurrenceRule {
  if (rule.until || rule.count) return rule;
  if (limits.maxUntil) return { ...rule, until: limits.maxUntil };
  return limits.maxCount ? { ...rule, count: limits.maxCount } : rule;
}

/** The plain rule of a frequency for a start. It keeps how often and how long of the rule before. */
export function ruleFor(
  frequency: RecurrenceFrequency,
  start: PlainDate,
  before?: RecurrenceRule | undefined,
): RecurrenceRule {
  const { interval = 1, until, count } = before ?? {};
  const rule: RecurrenceRule = {
    frequency,
    interval,
    ...(until && { until }),
    ...(count && { count }),
  };
  if (frequency === "daily") return rule;
  if (frequency === "weekly") return { ...rule, weekdays: [weekdayOf(start)] };
  return withDay(rule, { monthDay: dayOf(start) }, start);
}

/** The rules that most people want for a start, the daily one first. */
export function commonRules(
  start: PlainDate,
  weekend: readonly Weekday[],
  frequencies: readonly RecurrenceFrequency[],
): RecurrenceRule[] {
  const rules = frequencies.map((frequency) => {
    const rule = ruleFor(frequency, start);
    // Seven months have a 31st. Whoever begins on one means the end of the month.
    return frequency === "monthly" && rule.monthDay === 31 ? { ...rule, monthDay: -1 } : rule;
  });
  // The first time always happens, so that on a Saturday it would be untrue.
  if (frequencies.includes("weekly") && !weekend.includes(weekdayOf(start))) {
    const weekdays = ([0, 1, 2, 3, 4, 5, 6] as const).filter((day) => !weekend.includes(day));
    rules.push({ frequency: "weekly", interval: 1, weekdays });
  }
  return rules;
}

/** What a rule comes to for a start, with nothing left out, as text to compare. */
function sense(rule: RecurrenceRule, start: PlainDate): string {
  const { frequency, interval, until, count, month, weekStartsOn = 1 } = rule;
  const end = [until, count];
  if (frequency === "daily") return String([frequency, interval, end]);
  if (frequency === "weekly") {
    const chosen = rule.weekdays?.length ? rule.weekdays : [weekdayOf(start)];
    const days = [...new Set(chosen)].sort();
    if (days.length === 7 && interval === 1) return String(["daily", interval, end]);
    // Where a week begins says which days are in the same one.
    const begins = interval > 1 && days.length > 1 ? weekStartsOn : "";
    return String([frequency, interval, end, days.join("+"), begins]);
  }
  const inYear = frequency === "yearly" ? (month ?? monthNumberOf(start)) : "";
  return String([frequency, interval, end, inYear, keyOfDay(dayOfRule(rule, start))]);
}

/** Whether two rules repeat something on the same days. */
export const isSameRule = (one: RecurrenceRule, other: RecurrenceRule, start: PlainDate) =>
  sense(one, start) === sense(other, start);

/**
 * Takes a rule along when its event moves to another day: every Thursday becomes every Friday. A day
 * that somebody chose apart from the start stays.
 */
export function moveRule(rule: RecurrenceRule, from: PlainDate, to: PlainDate): RecurrenceRule {
  let moved = rule;
  const [only, ...more] = rule.weekdays ?? [];
  if (only === weekdayOf(from) && more.length === 0) {
    moved = { ...moved, weekdays: [weekdayOf(to)] };
  }
  const inMonth = rule.frequency === "monthly" || rule.frequency === "yearly";
  if (inMonth && (rule.month ?? monthNumberOf(from)) === monthNumberOf(from)) {
    const key = keyOfDay(dayOfRule(rule, from));
    if (daysLike(from).some((day) => keyOfDay(day) === key)) {
      // The same kind of day, where the new start is one.
      const days = daysLike(to);
      const isKind = (day: RecurrenceDay) =>
        Boolean(day.nth) === Boolean(rule.nth) &&
        (day.nth?.week === -1 || day.monthDay === -1) ===
          (rule.nth?.week === -1 || rule.monthDay === -1);
      const day =
        days.find(isKind) ?? days.find(({ nth }) => Boolean(nth) === Boolean(rule.nth)) ?? days[0];
      moved = withDay({ ...moved, month: undefined }, day as RecurrenceDay, to);
    }
  }
  // An end before the start would leave the first time only.
  if (rule.until && rule.until < to) {
    moved = { ...moved, until: addDays(rule.until, daysBetween(from, to)) };
  }
  return moved;
}

/** The day that some months or years don't have, or `null` when all have it. */
export function missingDay(rule: RecurrenceRule, start: PlainDate): number | null {
  const { monthDay = 0 } = dayOfRule(rule, start);
  if (rule.frequency === "monthly" && monthDay > 28) return monthDay;
  const month = rule.month ?? monthNumberOf(start);
  return rule.frequency === "yearly" && month === 2 && monthDay === 29 ? monthDay : null;
}

/** The first days after the start on which it happens again. */
export function nextDays(rule: RecurrenceRule, start: PlainDate, count: number): PlainDate[] {
  const days = listOccurrences({ start, rule }, start, "9999-12-31", { limit: count + 1 });
  return ([...days] as PlainDate[]).filter((day) => day !== start).slice(0, count);
}
