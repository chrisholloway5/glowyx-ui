import {
  addDays,
  addMonths,
  clampDate,
  type DateRange,
  daysBetween,
  daysOfMonth,
  isPlainDate,
  orderDateRange,
  type PlainDate,
  startOfWeek,
  weekOf,
} from "./date-utils.js";

/**
 * Periods such as "last 7 days" and "this quarter" as dates. Nothing here reads the clock: today is
 * always handed in, so a report's server and the browser get the same days.
 */

/** How long a period is. */
export type PeriodUnit = "day" | "week" | "month" | "quarter" | "year";

/** A period as a text: "2026-12-24", "2026-W52", "2026-12", "2026-Q4" or "2026". */
export type PeriodValue = string;

/** The first and the last day of a period. Both belong to it. */
export interface PeriodDates {
  start: PlainDate;
  end: PlainDate;
}

export interface DatePeriodSettings {
  /** The first day of a week, 0 (Sunday) to 6. Default 1, Monday; weekStartOf gives a language's own. */
  weekStartsOn?: number | undefined;
  /** How many days of the new year make a week its first: 1 in the US. Default 4, as in ISO weeks. */
  minimalDays?: number | undefined;
  /**
   * The month a year begins with, 1 to 12. With 4 the year "2026" lasts from April 2026 to March
   * 2027, and "2026-Q1" from April to June. Default 1.
   */
  fiscalYearStart?: number | undefined;
  /** Leaves today out, as its numbers aren't complete before midnight. Default `false`. */
  completeDays?: boolean | undefined;
}

interface PresetBase {
  /** What an app saves: the dates it stands for are others tomorrow. */
  id: string;
  /** What people read. */
  label: string;
  /**
   * What the period is one of. It decides what stands before it: the month before for a "month",
   * and the same number of days for a "day". Without it, that is worked out from the dates.
   */
  unit?: PeriodUnit | undefined;
}

/** A period, or a single day, that is worked out from today. */
export type DatePresetOption = PresetBase &
  (
    | { range: (today: PlainDate, settings: DatePeriodSettings) => DateRange; date?: undefined }
    | { date: (today: PlainDate, settings: DatePeriodSettings) => PlainDate; range?: undefined }
  );

/** What a period is compared with. */
export type PeriodComparison = "none" | "previous-period" | "previous-year" | "same-weekdays";

/** What a report keeps: a preset's id or dates, and what to compare them with. */
export type PeriodSelection = ({ preset: string } | DateRange) & {
  /** Default "none". */
  compare?: PeriodComparison | DateRange | undefined;
};

export interface ResolvedPeriod {
  current: DateRange;
  /** `null` without a comparison, or when the period has no beginning or no end. */
  previous: DateRange | null;
  /** How many days `current` has, or `null` when it has no beginning or no end. */
  days: number | null;
  /** `true` until the last day of `current` is over: its numbers will still grow. */
  partial: boolean;
}

/** The steps a chart of a period can take. */
export type PeriodBucket = "hour" | "day" | "week" | "month";

const MONTHS = { month: 1, quarter: 3, year: 12 } as const;

function firstMonthOf(settings: DatePeriodSettings): number {
  const { fiscalYearStart = 1 } = settings;
  if (Number.isInteger(fiscalYearStart) && fiscalYearStart > 0 && fiscalYearStart < 13) {
    return fiscalYearStart;
  }
  throw new RangeError(`fiscalYearStart is a month from 1 to 12, not ${fiscalYearStart}`);
}

const pad = (value: number, length = 2) => String(value).padStart(length, "0");
/** The months since the year 0. */
const monthNumber = (date: PlainDate) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7));

/** The day, week, month, quarter or year that a day is in, as a text such as "2026-Q4". */
export function periodOf(
  date: PlainDate,
  unit: PeriodUnit,
  settings: DatePeriodSettings = {},
): PeriodValue {
  if (!isPlainDate(date)) {
    throw new RangeError(`${JSON.stringify(date)} is not a date such as "2026-12-24"`);
  }
  if (unit === "day") return date;
  if (unit === "month") return date.slice(0, 7);
  if (unit === "week") {
    const { year, week } = weekOf(date, settings);
    return `${pad(year, 4)}-W${pad(week)}`;
  }
  // In years that begin when the caller's do.
  const months = monthNumber(date) - firstMonthOf(settings);
  const year = pad(Math.floor(months / 12), 4);
  return unit === "year" ? year : `${year}-Q${Math.floor((months % 12) / 3) + 1}`;
}

/** What a text such as "2026-W52" means, and its first day. */
function readPeriod(
  value: PeriodValue,
  settings: DatePeriodSettings,
): { unit: PeriodUnit; start: PlainDate } {
  if (isPlainDate(value)) return { unit: "day", start: value };
  const [, year, kind, number] = /^(\d{4})(?:-(W|Q|)(\d+))?$/.exec(value) ?? [];
  const count = Number(number);
  if (year && kind === "W" && number?.length === 2) {
    const { weekStartsOn = 1, minimalDays = 4 } = settings;
    // The first week is the one with that many days in the new year.
    const first = startOfWeek(`${year}-01-${pad(minimalDays)}`, weekStartsOn);
    const start = addDays(first, (count - 1) * 7);
    // Most years have no week 53.
    if (periodOf(start, "week", settings) === value) return { unit: "week", start };
  }
  if (year && year !== "0000") {
    const month = firstMonthOf(settings);
    if (number === undefined) return { unit: "year", start: `${year}-${pad(month)}-01` };
    if (kind === "Q" && /^[1-4]$/.test(number)) {
      return {
        unit: "quarter",
        start: `${addMonths(`${year}-${pad(month)}`, (count - 1) * 3)}-01`,
      };
    }
    if (kind === "" && isPlainDate(`${value}-01`)) return { unit: "month", start: `${value}-01` };
  }
  throw new RangeError(
    `${JSON.stringify(value)} is not a period such as "2026-12-24", "2026-W52", "2026-12", "2026-Q4" or "2026"`,
  );
}

/** The first and the last day of a period: 1 October and 31 December for "2026-Q4". */
export function periodRange(value: PeriodValue, settings: DatePeriodSettings = {}): PeriodDates {
  const { unit, start } = readPeriod(value, settings);
  if (unit === "day") return { start, end: start };
  if (unit === "week") return { start, end: addDays(start, 6) };
  // Not the day before the next period: after 9999 there is none.
  const lastMonth = addMonths(start.slice(0, 7), MONTHS[unit] - 1);
  return { start, end: daysOfMonth(lastMonth).at(-1) ?? start };
}

/** The period `count` further, or back with a number below 0: "2027-Q1" is one after "2026-Q4". */
export function shiftPeriod(
  value: PeriodValue,
  count: number,
  settings: DatePeriodSettings = {},
): PeriodValue {
  const { unit, start } = readPeriod(value, settings);
  const by = Math.trunc(count);
  const to =
    unit === "day" || unit === "week"
      ? addDays(start, by * (unit === "week" ? 7 : 1))
      : addMonths(start, by * MONTHS[unit]);
  return periodOf(to, unit, settings);
}

/** The period that today is in, or one of those before it. */
const calendar =
  (unit: PeriodUnit, count = 0) =>
  (today: PlainDate, settings: DatePeriodSettings): PeriodDates =>
    periodRange(shiftPeriod(periodOf(today, unit, settings), count, settings), settings);

const lastDays =
  (days: number) =>
  (today: PlainDate, { completeDays }: DatePeriodSettings): PeriodDates => {
    const end = completeDays ? addDays(today, -1) : today;
    return { start: addDays(end, 1 - days), end };
  };

/**
 * The periods most reports offer. "Last 7 days" are today and the six days before it. "This month"
 * is the whole month, also the days to come; "Year to date" ends today.
 */
export const dateRangePresets: readonly DatePresetOption[] = [
  { id: "today", label: "Today", unit: "day", range: calendar("day") },
  { id: "yesterday", label: "Yesterday", unit: "day", range: calendar("day", -1) },
  { id: "last-7-days", label: "Last 7 days", unit: "day", range: lastDays(7) },
  { id: "last-14-days", label: "Last 14 days", unit: "day", range: lastDays(14) },
  { id: "last-30-days", label: "Last 30 days", unit: "day", range: lastDays(30) },
  { id: "last-90-days", label: "Last 90 days", unit: "day", range: lastDays(90) },
  { id: "this-week", label: "This week", unit: "week", range: calendar("week") },
  { id: "last-week", label: "Last week", unit: "week", range: calendar("week", -1) },
  { id: "this-month", label: "This month", unit: "month", range: calendar("month") },
  { id: "last-month", label: "Last month", unit: "month", range: calendar("month", -1) },
  { id: "this-quarter", label: "This quarter", unit: "quarter", range: calendar("quarter") },
  { id: "last-quarter", label: "Last quarter", unit: "quarter", range: calendar("quarter", -1) },
  { id: "this-year", label: "This year", unit: "year", range: calendar("year") },
  { id: "last-year", label: "Last year", unit: "year", range: calendar("year", -1) },
  {
    id: "year-to-date",
    label: "Year to date",
    unit: "year",
    range: (today, settings) => soFar(calendar("year")(today, settings), today, settings),
  },
];

/** A period that is running, up to today, or to yesterday when only whole days count. */
function soFar<Range extends DateRange>(
  range: Range,
  today: PlainDate,
  { completeDays }: DatePeriodSettings,
): Range {
  const { start, end } = range;
  if (end === null || end < today || (start !== null && start > today)) return range;
  const last = completeDays ? addDays(today, -1) : today;
  // On its first day nothing is complete yet. That day is shown all the same: a report needs one.
  return { ...range, end: start !== null && last < start ? today : last };
}

export interface ResolvePresetSettings extends DatePeriodSettings {
  /** Your own presets, for an id that isn't among dateRangePresets. */
  presets?: readonly DatePresetOption[] | undefined;
}

const presetOf = (id: string, { presets }: ResolvePresetSettings) =>
  [...(presets ?? []), ...dateRangePresets].find((preset) => preset.id === id);

function datesOf(preset: DatePresetOption, today: PlainDate, settings: DatePeriodSettings) {
  if (preset.range) return orderDateRange(preset.range(today, settings));
  const date = preset.date(today, settings);
  return { start: date, end: date };
}

/** The dates a preset stands for today. `null` for an id nobody knows, as from an old address. */
export function resolveDatePreset(
  id: string,
  today: PlainDate,
  settings: ResolvePresetSettings = {},
): DateRange | null {
  const preset = presetOf(id, settings);
  return preset ? datesOf(preset, today, settings) : null;
}

/**
 * The unit that a range is one of, whole or so far: it begins with one and ends inside it. A single
 * day is a day, also the first of a month.
 */
function unitOf({ start, end }: PeriodDates, settings: DatePeriodSettings): PeriodUnit {
  if (start === end) return "day";
  const units = ["month", "quarter", "year"] as const;
  const found = units.find((unit) => {
    const period = periodRange(periodOf(start, unit, settings), settings);
    return period.start === start && end <= period.end;
  });
  return found ?? "day";
}

export interface PreviousPeriodSettings extends DatePeriodSettings {
  /** What the range is one of, when you know it. Without it, that is worked out from the dates. */
  unit?: PeriodUnit | undefined;
}

/**
 * What to compare a range with; it never overlaps with it. `null` when the range is open.
 * - "previous-period": the month, quarter or year before when the range is one, whole or so far.
 *   1 to 24 December gives 1 to 24 November, and March the whole of February. Other ranges, and a
 *   single day, give the same number of days before.
 * - "previous-year": the same dates a year before. 29 February becomes the 28th.
 * - "same-weekdays": 364 days before, so that Mondays meet Mondays.
 */
export function previousPeriod(
  range: DateRange,
  kind: Exclude<PeriodComparison, "none"> = "previous-period",
  settings: PreviousPeriodSettings = {},
): PeriodDates | null {
  const { start, end } = orderDateRange(range);
  if (!start || !end) return null;
  const days = daysBetween(start, end) + 1;
  if (kind === "same-weekdays") {
    const back = -364 * Math.ceil(days / 364);
    return { start: addDays(start, back), end: addDays(end, back) };
  }
  const unit =
    kind === "previous-year" ? "year" : (settings.unit ?? unitOf({ start, end }, settings));
  if (unit === "day" || unit === "week") {
    const back = unit === "week" ? -7 * Math.ceil(days / 7) : -days;
    return { start: addDays(start, back), end: addDays(end, back) };
  }
  // As many months as the range needs: one for a month, and three for the last three of them.
  // Worked out, not tried one by one: no month is after 9999-12-31, which many write for "no end".
  const step = MONTHS[unit];
  const apart = monthNumber(end) - monthNumber(start);
  let months = Math.max(Math.ceil(apart / step), 1) * step;
  if (addMonths(start, months) <= end) months += step;
  const before = { start: addMonths(start, -months), end: addMonths(end, -months) };
  if (kind === "previous-year") return before;
  const dayBefore = addDays(start, -1);
  const isWhole = end === addDays(addMonths(start, months), -1);
  return { ...before, end: isWhole ? dayBefore : clampDate(before.end, null, dayBefore) };
}

/**
 * The dates of what a report keeps, for its query: the period, what it is compared with, and whether
 * it is still running. A preset such as "this-month" ends today here, as there are no numbers after
 * it, and is compared with as much of the month before. `null` for a preset nobody knows.
 */
export function resolvePeriod(
  value: PeriodSelection,
  today: PlainDate,
  settings: ResolvePresetSettings = {},
): ResolvedPeriod | null {
  let current: DateRange;
  let unit: PeriodUnit | undefined;
  if ("preset" in value) {
    const preset = presetOf(value.preset, settings);
    if (!preset) return null;
    current = soFar(datesOf(preset, today, settings), today, settings);
    unit = preset.unit;
  } else {
    current = orderDateRange({ start: value.start, end: value.end });
  }
  const { compare = "none" } = value;
  const { start, end } = current;
  return {
    current,
    previous:
      typeof compare === "object"
        ? orderDateRange(compare)
        : compare === "none"
          ? null
          : previousPeriod(current, compare, { ...settings, unit }),
    days: start && end ? daysBetween(start, end) + 1 : null,
    partial: end === null || end >= today,
  };
}

/** A chart with more points than this is a smear, and slow. */
const MOST = 400;

/**
 * The steps that make sense for a chart of a range, the finest first: those with 2 to 400 points. A
 * range that is open or longer than 400 months has "month" alone.
 */
export function bucketsFor(range: DateRange): PeriodBucket[] {
  const { start, end } = orderDateRange(range);
  if (!start || !end) return ["month"];
  const days = daysBetween(start, end) + 1;
  // Weeks and months count when two of them fit in: the last 7 days touch two weeks, and often two months.
  const points = { hour: days * 24, day: days, week: days / 7, month: days / 28 };
  const buckets = (["hour", "day", "week", "month"] as const).filter(
    (bucket) => points[bucket] >= 2 && points[bucket] <= MOST,
  );
  return buckets.length > 0 ? buckets : ["month"];
}
