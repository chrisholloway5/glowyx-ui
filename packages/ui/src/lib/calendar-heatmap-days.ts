import {
  addDays,
  daysBetween,
  isPlainDate,
  monthOf,
  type PlainDate,
  startOfWeek,
} from "./date-utils.js";

/** A day of the range, whether the data has it or not. */
export interface HeatmapDay {
  date: PlainDate;
  /** Whether the data has a row for it. */
  recorded: boolean;
  /** The sum of its rows. Null without a number. */
  value: number | null;
  /** The key of its category. */
  category: string | null;
}

/** Ten years. A mistyped year would otherwise draw cells until the page stops. */
const MOST_DAYS = 3660;

/**
 * Every day from `from` to `to`, in order. Rows of one day are added up, and of its categories the last one counts. Text
 * that isn't a day such as "2026-03-29" is passed over: a time would belong to one day here and to another elsewhere.
 */
export function readDays(
  data: readonly {
    date: string;
    value?: number | null | undefined;
    category?: string | null | undefined;
  }[],
  from?: string | undefined,
  to?: string | undefined,
): HeatmapDay[] {
  const found = new Map<string, HeatmapDay>();
  let first = "";
  let last = "";
  for (const { date, value, category } of data) {
    if (!isPlainDate(date)) continue;
    if (!first || date < first) first = date;
    if (date > last) last = date;
    const day = found.get(date) ?? { date, recorded: true, value: null, category: null };
    if (typeof value === "number" && Number.isFinite(value)) day.value = (day.value ?? 0) + value;
    day.category = category ?? day.category;
    found.set(date, day);
  }
  const [begins, ends] = [isPlainDate(from), isPlainDate(to)];
  if (begins) first = from as string;
  if (ends) last = to as string;
  if (begins && ends && first > last) [first, last] = [last, first];
  if (!first || !last || first > last) return [];
  const count = daysBetween(first, last) + 1;
  const start = count > MOST_DAYS ? addDays(last, 1 - MOST_DAYS) : first;
  return Array.from({ length: Math.min(count, MOST_DAYS) }, (_, i) => {
    const date = addDays(start, i);
    return found.get(date) ?? { date, recorded: false, value: null, category: null };
  });
}

/** Days that are drawn as one grid of weeks: all of them, or those of a month. */
export interface DayBlock {
  /** Its month, or "weeks" for all. */
  id: string;
  /** The place of its first day among all. */
  from: number;
  count: number;
  /** The days of its first week before that one. */
  lead: number;
  weeks: number;
}

/** One block of all days, or one for each month. */
export function dayBlocks(
  days: readonly HeatmapDay[],
  view: "weeks" | "months",
  weekStartsOn: number,
): DayBlock[] {
  const starts = days.flatMap(({ date }, i) =>
    i === 0 || (view === "months" && date.endsWith("-01")) ? [i] : [],
  );
  return starts.map((from, at) => {
    const { date } = days[from] as HeatmapDay;
    const count = (starts[at + 1] ?? days.length) - from;
    const lead = daysBetween(startOfWeek(date, weekStartsOn), date);
    return {
      id: view === "months" ? monthOf(date) : "weeks",
      from,
      count,
      lead,
      weeks: Math.ceil((lead + count) / 7),
    };
  });
}

/** Which week of its block a day is in, and which day of that week it is. */
export function placeInBlock({ from, lead }: DayBlock, day: number) {
  const at = day - from + lead;
  return { week: Math.floor(at / 7), weekday: at % 7 };
}

/** The day in a place of a block, or null where there is none. */
export function dayInBlock(
  { from, count, lead }: DayBlock,
  week: number,
  weekday: number,
): number | null {
  const at = week * 7 + weekday - lead;
  return weekday >= 0 && weekday < 7 && at >= 0 && at < count ? from + at : null;
}

/**
 * The months above the weeks: each over its first whole week, and the first one over the first week. That one goes when
 * its name is wider than the weeks up to the next: `room` says how many weeks a name takes.
 */
export function monthStarts(
  days: readonly HeatmapDay[],
  block: DayBlock,
  room: (month: string) => number,
): { week: number; month: string }[] {
  const starts: { week: number; month: string }[] = [];
  for (let week = 0; week < block.weeks; week++) {
    const date = days[Math.max(block.from, block.from + week * 7 - block.lead)]?.date;
    const month = date?.slice(0, 7);
    if (month && month !== starts.at(-1)?.month) starts.push({ week, month });
  }
  const [first, second] = starts;
  return first && second && second.week - first.week < room(first.month) ? starts.slice(1) : starts;
}

/**
 * Where a key leads from a day, as the days lie in the picture. In weeks side by side, Left and Right go by a week and Up
 * and Down by a day of the same week. In months it is the other way round, and on from one month into the next. The Page
 * keys go to the next day that has something, in both.
 */
export function dayStep(
  days: readonly HeatmapDay[],
  blocks: readonly DayBlock[],
  view: "weeks" | "months",
  rtl: boolean,
): (from: number, key: string) => number | null {
  const last = days.length - 1;
  return (from, key) => {
    const block = blocks.filter((one) => one.from <= from).at(-1);
    if (!block) return null;
    const { weekday } = placeInBlock(block, from);
    const inside = (to: number) => (to >= 0 && to <= last ? to : from);
    const along = rtl ? -1 : 1;
    const weeks = view === "weeks";
    switch (key) {
      case "ArrowLeft":
        return inside(from - along * (weeks ? 7 : 1));
      case "ArrowRight":
        return inside(from + along * (weeks ? 7 : 1));
      case "ArrowUp":
        return weeks ? (weekday === 0 ? from : inside(from - 1)) : inside(from - 7);
      case "ArrowDown":
        return weeks ? (weekday === 6 ? from : inside(from + 1)) : inside(from + 7);
      case "Home":
        return weeks ? from % 7 : block.from;
      case "End":
        return weeks ? last - ((last - from) % 7) : block.from + block.count - 1;
      case "Control+Home":
        return 0;
      case "Control+End":
        return last;
      case "PageUp":
      case "PageDown": {
        const by = key === "PageDown" ? 1 : -1;
        for (let to = from + by; to >= 0 && to <= last; to += by) {
          const day = days[to] as HeatmapDay;
          if (day.value || day.category !== null) return to;
        }
        return from;
      }
      default:
        return null;
    }
  };
}

/** The sum of some days, and the first of the highest. */
export function sumDays(days: readonly HeatmapDay[]): { sum: number; best: HeatmapDay | null } {
  let sum = 0;
  let best: HeatmapDay | null = null;
  for (const day of days) {
    if (day.value === null) continue;
    sum += day.value;
    if (best === null || day.value > (best.value as number)) best = day;
  }
  return { sum, best };
}
