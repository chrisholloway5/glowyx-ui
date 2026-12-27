import {
  addDays,
  addMonths,
  type DateMatcher,
  daysBetween,
  isPlainDate,
  matchesDate,
  type PlainDate,
  type PlainDateTime,
  startOfWeek,
  timeToMinutes,
  type Weekday,
} from "./date-utils.js";
import {
  dayBounds,
  epochOf,
  type InstantLike,
  type TimeZoneId,
  toInstant,
  toWallTime,
} from "./time-zone.js";

/**
 * The arithmetic of a plan, without anything drawn: where a day stands, how long a group of tasks is, which
 * links hold, and what has to move when one task does. No "use client": a server can check a plan by the
 * same rules as the chart that shows it.
 *
 * Tasks are whole days, and both ends belong to them: from 2 to 2 March is one day. Days are counted as
 * plain dates and never as moments, so no bar is 23 hours long where the clocks change.
 */
export interface GanttTaskData {
  id: string;
  name: string;
  /** Its first day. A task without dates has no place and moves nothing. */
  start?: PlainDate | null | undefined;
  /** Its last day, which belongs to it. Default: the first. */
  end?: PlainDate | null | undefined;
  /** The task that it is a part of. One with parts and without dates is as long as they are. */
  parent?: string | null | undefined;
  /** From 0 to 100. A task with parts has theirs, unless it says its own. */
  progress?: number | null | undefined;
  /** A point in time, such as a release. It takes no time itself, and stands on its first day. */
  milestone?: boolean | undefined;
  /** What has to end before it can begin, by id. */
  after?: readonly string[] | undefined;
}

/** What a task becomes. */
export interface GanttChange {
  id: string;
  start: PlainDate;
  end: PlainDate;
}

export interface GanttSpan {
  start: PlainDate;
  end: PlainDate;
  /** From the first day to the last, both counted. */
  days: number;
  /** From 0 to 100. That of a group is weighed by the length of its parts; a milestone weighs nothing. */
  progress: number;
}

export interface GanttLink {
  /** What has to end first. */
  from: string;
  to: string;
  /** `broken`: the later one begins too early. `loop`: it waits for itself, by way of others, and never can. */
  state: "kept" | "broken" | "loop";
}

export interface GanttPlan {
  /** By id. A task without dates, and without a part that has some, isn't in it. */
  spans: ReadonlyMap<string, GanttSpan>;
  /** Every link between two tasks that there are. */
  links: readonly GanttLink[];
  /** The ids of the tasks that wait for each other in a circle, or are parts of each other. */
  loops: readonly (readonly string[])[];
}

/** The days on which nobody works. */
export interface GanttDaysOff {
  /** 0 for Sunday. Default `[6, 0]`. */
  weekend?: readonly Weekday[] | undefined;
  holidays?: DateMatcher | undefined;
}

export interface GanttShiftOptions {
  /**
   * `push` moves a task only when it would begin before what it waits for has ended. `keep-gaps` moves
   * everything behind a task by as many days as the task itself. Default `push`.
   */
  mode?: "push" | "keep-gaps" | undefined;
  /** A task that moves then begins on a working day, and has as many of them as before. */
  daysOff?: GanttDaysOff | undefined;
}

export interface GanttScaleOptions {
  /** The first day that is shown. */
  from: PlainDate;
  /** The last one, which is shown as well. */
  to: PlainDate;
  /** What one step stands for. */
  scale: "hour" | "day" | "week" | "month" | "quarter";
  /** How wide a step is, in pixels: a month and a quarter are so on average, as a day is as wide everywhere. */
  unit: number;
  /** Whose clocks a moment and an hour are read by. Default "UTC". */
  timeZone?: TimeZoneId | undefined;
  /** 0 for Sunday. Default 1. */
  weekStartsOn?: Weekday | undefined;
}

export interface GanttTick {
  /** The first day of the week, the month or the year, or a day with its hour. It may be before the first one shown. */
  start: string;
  x: number;
  /** What is shown of it. */
  width: number;
}

export interface GanttScale {
  width: number;
  /** Where a day begins, or a time stands. */
  toX: (at: PlainDate | PlainDateTime | InstantLike) => number;
  /** The day at a place, or with hours the time of the day, to the minute. */
  toDate: (x: number) => string;
  /** The bar of a task: its last day belongs to it. */
  place: (span: { start: PlainDate; end: PlainDate }) => { x: number; width: number };
  /**
   * The lines and the words of the head: `minor` are the steps, and `major` what they are in: days over hours,
   * months over days and weeks, years over months and quarters. Ask for the part that is seen: no more than
   * 20,000 come at once.
   */
  ticks: (level: "major" | "minor", fromX?: number, toX?: number) => GanttTick[];
}

const DAY_ONE = "1970-01-01";
const dayNumber = (date: PlainDate) => daysBetween(DAY_ONE, date);
const dayOf = (number: number) => addDays(DAY_ONE, number);

type Lists = number[][];
const lists = (count: number): Lists => Array.from({ length: count }, () => []);
const NONE = -1;

/**
 * Tarjan's way to find circles, without calling itself: a chain of 100,000 tasks would fill the stack. The
 * points come in an order in which every arrow leads on, but for those inside a circle.
 */
function sorted(arrows: Lists): { order: number[]; circles: number[] } {
  const found = arrows.map(() => NONE);
  const low = arrows.map(() => 0);
  const circles = arrows.map(() => NONE);
  const next = arrows.map(() => 0);
  const at = (list: number[], point: number) => list[point] ?? 0;
  const open: number[] = [];
  const order: number[] = [];
  let index = 0;
  let circle = 0;
  arrows.forEach((_, first) => {
    const path = found[first] === NONE ? [first] : [];
    for (let point = path.at(-1); point !== undefined; point = path.at(-1)) {
      if (found[point] === NONE) {
        found[point] = low[point] = index++;
        open.push(point);
      }
      const to = arrows[point]?.[at(next, point)];
      if (to !== undefined) {
        next[point] = at(next, point) + 1;
        if (found[to] === NONE) path.push(to);
        else if (circles[to] === NONE) low[point] = Math.min(at(low, point), at(found, to));
        continue;
      }
      path.pop();
      const above = path.at(-1);
      if (above !== undefined) low[above] = Math.min(at(low, above), at(low, point));
      if (low[point] !== found[point]) continue;
      for (let one = open.pop(); one !== undefined; one = one === point ? undefined : open.pop()) {
        circles[one] = circle;
        order.push(one);
      }
      circle++;
    }
  });
  return { order: order.reverse(), circles };
}

/** The tasks by their places in the list, with the groups and the links that make sense. */
function read(tasks: readonly GanttTaskData[]) {
  const places = new Map<string, number>();
  tasks.forEach(({ id }, at) => {
    // Of two with the same id the first counts.
    if (!places.has(id)) places.set(id, at);
  });
  const idOf = (at: number) => tasks[at]?.id ?? "";
  const loops: string[][] = [];

  const parents = tasks.map(({ parent }) => places.get(parent ?? "") ?? NONE);
  const seenBy = tasks.map(() => NONE);
  tasks.forEach((_, at) => {
    let up = at;
    for (; up !== NONE && seenBy[up] === NONE; up = parents[up] ?? NONE) seenBy[up] = at;
    if (up === NONE || seenBy[up] !== at) return;
    const circle = new Set<number>();
    for (; !circle.has(up); up = parents[up] ?? NONE) circle.add(up);
    loops.push([...circle].map(idOf));
    for (const one of circle) parents[one] = NONE;
  });
  const parts = lists(tasks.length);
  parents.forEach((parent, at) => {
    parts[parent]?.push(at);
  });

  const links = tasks.flatMap(({ id, after = [] }, to) =>
    [...new Set(places.get(id) === to ? after : [])].flatMap((one) => {
      const from = places.get(one);
      return from === undefined ? [] : [{ from, to, isLoop: false }];
    }),
  );

  // Each task is two points, its beginning (even) and its end (odd), and an arrow says what comes first. So a
  // task that waits for its own group is found as well: the group ends after it.
  const arrange = () => {
    const arrows = lists(tasks.length * 2);
    parents.forEach((parent, at) => {
      arrows[at * 2]?.push(at * 2 + 1);
      arrows[parent * 2]?.push(at * 2);
      if (parent !== NONE) arrows[at * 2 + 1]?.push(parent * 2 + 1);
    });
    for (const { from, to, isLoop } of links) if (!isLoop) arrows[from * 2 + 1]?.push(to * 2);
    return sorted(arrows);
  };
  const { order, circles } = arrange();
  const members = new Map<number, Set<number>>();
  for (const link of links) {
    const { from, to } = link;
    const circle = circles[to * 2] ?? NONE;
    link.isLoop = circles[from * 2 + 1] === circle;
    if (link.isLoop) members.set(circle, (members.get(circle) ?? new Set()).add(from).add(to));
  }
  for (const circle of members.values()) loops.push([...circle].sort((a, b) => a - b).map(idOf));

  const before = lists(tasks.length);
  for (const { from, to, isLoop } of links) if (!isLoop) before[to]?.push(from);
  /** Every beginning and every end, each after all that it depends on. */
  const steps = (members.size > 0 ? arrange().order : order).map((point) => ({
    at: point >> 1,
    isEnd: point % 2 === 1,
  }));
  return { places, parents, parts, links, before, steps, loops, idOf };
}

type Graph = ReturnType<typeof read>;
type Days = readonly [first: number, last: number];

/** A task's days as numbers, or nothing where it has none. */
function daysOf({ start, end, milestone }: GanttTaskData): Days | undefined {
  if (!isPlainDate(start)) return undefined;
  const first = dayNumber(start);
  const last = isPlainDate(end) && !milestone ? dayNumber(end) : first;
  return last < first ? [last, first] : [first, last];
}

const known = (values: readonly (number | undefined)[]) =>
  values.filter((value) => value !== undefined);
const least = (values: readonly (number | undefined)[]) =>
  known(values).reduce<number | undefined>((a, b) => Math.min(a ?? b, b), undefined);
const most = (values: readonly (number | undefined)[]) =>
  known(values).reduce<number | undefined>((a, b) => Math.max(a ?? b, b), undefined);

/**
 * When tasks can begin and when they are over, as numbers of days, asked for one by one in the order of the
 * graph's steps: so somebody may move a task before its end is asked for.
 */
function flow(
  tasks: readonly GanttTaskData[],
  { parents, parts, before }: Graph,
  days: (Days | undefined)[],
) {
  const waits: (number | undefined)[] = [];
  const opens: (number | undefined)[] = [];
  const closes: (number | undefined)[] = [];
  return {
    /** The day on which a task that waits for others can begin. */
    waits,
    /** The day on which it does. */
    opens,
    /** The day after its last one. */
    closes,
    begin: (at: number) => {
      const from = (before[at] ?? []).map((one) => closes[one]);
      waits[at] = most([...from, waits[parents[at] ?? NONE]]);
    },
    end: (at: number) => {
      const own = days[at];
      if (own && tasks[at]?.milestone) {
        // It takes no time. It may stand on the day on which the work before it ends, and is over with it.
        const [day] = own;
        opens[at] = day + 1;
        closes[at] = Math.min(Math.max(day, waits[at] ?? day), day + 1);
      } else if (own) {
        opens[at] = own[0];
        closes[at] = own[1] + 1;
      } else {
        const inside = parts[at] ?? [];
        const first = least(inside.map((one) => days[one]?.[0]));
        const last = most(inside.map((one) => days[one]?.[1]));
        if (first !== undefined && last !== undefined) days[at] = [first, last];
        opens[at] = least(inside.map((one) => opens[one]));
        closes[at] = most(inside.map((one) => closes[one]));
      }
    },
  };
}

/**
 * How long each task is and how far, with the groups worked out from their parts, and whether each link
 * holds. A circle is named and its links are left out of the sums.
 */
export function planSpans(tasks: readonly GanttTaskData[]): GanttPlan {
  const graph = read(tasks);
  const { parts, links, steps, loops, idOf } = graph;
  const days = tasks.map(daysOf);
  const { opens, closes, begin, end } = flow(tasks, graph, days);
  // The length of a task or of all its parts, and how much of it is done, from 0 to 1.
  const lengths = tasks.map(() => 0);
  const shares = tasks.map(() => 0);
  for (const { at, isEnd } of steps) {
    if (!isEnd) {
      begin(at);
      continue;
    }
    end(at);
    const inside = parts[at] ?? [];
    const sum = (weigh: (one: number) => number) =>
      inside.reduce((all, one) => all + weigh(one), 0);
    const length = sum((one) => lengths[one] ?? 0);
    const done = length
      ? sum((one) => (lengths[one] ?? 0) * (shares[one] ?? 0)) / length
      : sum((one) => shares[one] ?? 0) / (inside.length || 1);
    const said = (tasks[at]?.progress ?? Number.NaN) / 100;
    shares[at] = Math.min(1, Math.max(0, Number.isNaN(said) ? done : said));
    const [first, last] = days[at] ?? [0, -1];
    lengths[at] = length || (tasks[at]?.milestone ? 0 : last - first + 1);
  }

  const spans = new Map<string, GanttSpan>();
  tasks.forEach(({ id }, at) => {
    const own = days[at];
    if (!own || spans.has(id)) return;
    const [first, last] = own;
    spans.set(id, {
      start: dayOf(first),
      end: dayOf(last),
      days: last - first + 1,
      progress: (shares[at] ?? 0) * 100,
    });
  });
  const isEarly = (from: number, to: number) => {
    const [open, close] = [opens[to], closes[from]];
    return open !== undefined && close !== undefined && open < close;
  };
  return {
    spans,
    links: links.map(({ from, to, isLoop }) => ({
      from: idOf(from),
      to: idOf(to),
      state: isLoop ? "loop" : isEarly(from, to) ? "broken" : "kept",
    })),
    loops,
  };
}

/** So far a working day is looked for, and so long a task may be whose working days are counted. */
const TEN_YEARS = 3_653;

function workingDays({ weekend = [6, 0], holidays }: GanttDaysOff) {
  const seen = new Map<number, boolean>();
  const isOn = (day: number) => {
    let on = seen.get(day);
    if (on === undefined) {
      // 1 January 1970 was a Thursday.
      const weekday = (((day + 4) % 7) + 7) % 7;
      on = !weekend.includes(weekday as Weekday) && !matchesDate(dayOf(day), holidays);
      seen.set(day, on);
    }
    return on;
  };
  /** The nearest working day from `day` on, or the day itself where there is none for ten years. */
  const next = (day: number, way: 1 | -1 = 1) => {
    for (let i = 0; i < TEN_YEARS; i++) if (isOn(day + i * way)) return day + i * way;
    return day;
  };
  return {
    next,
    /** The same number of working days as in `from`, beginning at `day` or on the next one after it. */
    move: ([first, last]: Days, day: number): Days => {
      const begin = next(day);
      let left = 0;
      if (last - first < TEN_YEARS) for (let one = first; one <= last; one++) if (isOn(one)) left++;
      if (left === 0 || !isOn(begin)) return [begin, begin + last - first];
      let to = begin;
      while (--left > 0) to = next(to + 1);
      return [begin, to];
    },
  };
}

/**
 * What else moves when these tasks do, with the changes themselves, in the order of the tasks. Only what isn't
 * the same as before is in it. A change of a group moves its parts. Nothing is checked: a change that begins
 * before what it waits for has ended stays as it is, and `planSpans` calls its link broken.
 */
export function shiftDependents(
  tasks: readonly GanttTaskData[],
  changes: readonly GanttChange[],
  { mode = "push", daysOff }: GanttShiftOptions = {},
): GanttChange[] {
  const graph = read(tasks);
  const { places, parents, parts, before, steps } = graph;
  const was = tasks.map(daysOf);
  const old = flow(tasks, graph, was);
  for (const { at, isEnd } of steps) (isEnd ? old.end : old.begin)(at);

  const stated = tasks.map(daysOf);
  const calendar = daysOff && workingDays(daysOff);
  const move = (days: Days, day: number): Days =>
    calendar ? calendar.move(days, day) : [day, day + days[1] - days[0]];

  const given = new Set<number>();
  const groups: [at: number, by: number][] = [];
  for (const change of changes) {
    const at = places.get(change.id);
    const wish = daysOf(change as GanttTaskData);
    const before = at === undefined ? undefined : was[at];
    if (at === undefined || !wish || !before) continue;
    if (parts[at]?.length) groups.push([at, wish[0] - before[0]]);
    if (!stated[at]) continue;
    given.add(at);
    const [first, last] = tasks[at]?.milestone ? [wish[0], wish[0]] : wish;
    if (!calendar) stated[at] = [first, last];
    else if (last - first === before[1] - before[0]) stated[at] = calendar.move(before, first);
    else {
      // It became longer or shorter, so its ends are what somebody meant.
      const begin = calendar.next(first);
      stated[at] = [begin, Math.max(begin, calendar.next(last, -1))];
    }
  }
  for (const [group, by] of groups) {
    const open = [...(parts[group] ?? [])];
    for (let at = open.pop(); at !== undefined; at = open.pop()) {
      open.push(...(parts[at] ?? []));
      const days = stated[at];
      if (!days || given.has(at)) continue;
      given.add(at);
      stated[at] = move(days, days[0] + by);
    }
  }

  const own = stated.map((days) => days !== undefined);
  const now = flow(tasks, graph, stated);
  // What moved tasks ask of the one behind them: the day on which it can begin, or the days to move by.
  const asks: (number | undefined)[] = [];
  for (const { at, isEnd } of steps) {
    if (isEnd) {
      now.end(at);
      continue;
    }
    now.begin(at);
    const from = (before[at] ?? []).map((one) => {
      const [closed, closes] = [old.closes[one], now.closes[one]];
      if (closed === undefined || closes === undefined) return undefined;
      if (mode === "push") return closes > closed ? closes : undefined;
      return (stated[one]?.[1] ?? 0) - (was[one]?.[1] ?? 0);
    });
    const ask = most([...from, asks[parents[at] ?? NONE]]);
    asks[at] = ask;
    const days = stated[at];
    if (!days || ask === undefined || given.has(at)) continue;
    if (mode === "keep-gaps") {
      if (ask !== 0) stated[at] = move(days, days[0] + ask);
    } else if (tasks[at]?.milestone) {
      if (days[0] + 1 < ask) stated[at] = [ask - 1, ask - 1];
    } else if (days[0] < ask) stated[at] = move(days, ask);
  }

  return tasks.flatMap(({ id }, at) => {
    const [before, after] = [was[at], stated[at]];
    if (!own[at] || !before || !after) return [];
    if (before[0] === after[0] && before[1] === after[1]) return [];
    return { id, start: dayOf(after[0]), end: dayOf(after[1]) };
  });
}

const HOUR = 3_600_000;
const MOST_TICKS = 20_000;
/** The first and the last moment of the years 1 to 9999, a day further in, as a zone may be ahead. */
const [EARLIEST, LATEST] = [-62_135_510_400_000, 253_402_214_400_000];
const YEAR = 365.2425;
const daysIn = { hour: 1 / 24, day: 1, week: 7, month: YEAR / 12, quarter: YEAR / 4 } as const;
const above = {
  hour: "day",
  day: "month",
  week: "month",
  month: "year",
  quarter: "year",
} as const;
const months = { month: 1, quarter: 3, year: 12 } as const;

/**
 * Where a day of a plan stands on the screen, and which day is at a place. All days are equally wide, so a
 * bar is as long as its task in every scale, and only months differ. In hours, they are those of the zone:
 * the day on which the clocks go forward has 23.
 */
export function ganttScale(options: GanttScaleOptions): GanttScale {
  const { scale, timeZone = "UTC", weekStartsOn = 1 } = options;
  const ends = [dayNumber(options.from), dayNumber(options.to)] as const;
  const [first, last] = [Math.min(...ends), Math.max(...ends)];
  const isHours = scale === "hour";
  // Everything is a number on one line: a day, or in hours a moment.
  const beginOf = (day: number) => (isHours ? epochOf(dayBounds(dayOf(day), timeZone).start) : day);
  const endOf = (day: number) => (isHours ? epochOf(dayBounds(dayOf(day), timeZone).end) : day + 1);
  const unit = options.unit > 0 && Number.isFinite(options.unit) ? options.unit : 1;
  const each = unit / (isHours ? HOUR : daysIn[scale]);
  const origin = beginOf(first);
  const width = (endOf(last) - origin) * each;

  const numberOf = (at: PlainDate | PlainDateTime | InstantLike): number => {
    if (isPlainDate(at)) return beginOf(dayNumber(at));
    // An offset in another form, such as "+0530", isn't taken for the clocks of the plan: it throws.
    const isWall = typeof at === "string" && !/(?:z|[+-]\d\d:?(?:\d\d)?)$/i.test(at);
    if (isHours) return epochOf(isWall ? toInstant(at, timeZone) : at);
    const wall = isWall ? at : toWallTime(at, timeZone);
    return dayNumber(wall.slice(0, 10)) + timeToMinutes(wall.slice(11, 16)) / 1440;
  };
  const toX = (at: PlainDate | PlainDateTime | InstantLike) => (numberOf(at) - origin) * each;
  const lineOf = (x: number) => origin + (Number.isFinite(x) ? x : 0) / each;
  const toDate = (x: number) =>
    isHours
      ? toWallTime(
          Math.min(LATEST, Math.max(EARLIEST, Math.round(lineOf(x) / 60_000) * 60_000)),
          timeZone,
        )
      : // A sum of pixels may be a hair short of the day that it means.
        dayOf(Math.floor(lineOf(x) + 1e-6));

  return {
    width,
    toX,
    toDate,
    place: ({ start, end }) => {
      const x = toX(start);
      return { x, width: Math.max(0, (endOf(dayNumber(end)) - origin) * each - x) };
    },
    ticks: (level, fromX = 0, toX = width) => {
      const step = level === "minor" ? scale : above[scale];
      const [low, high] = [Math.max(0, fromX), Math.min(width, toX)];
      const ticks: GanttTick[] = [];
      const add = (start: string, begin: number, end: number) => {
        const x = Math.max(0, (begin - origin) * each);
        const shown = Math.min(width, (end - origin) * each) - x;
        if (shown > 0) ticks.push({ start, x, width: shown });
        return (end - origin) * each < high && ticks.length < MOST_TICKS;
      };
      if (!(high > low)) return ticks;
      let day = toDate(low).slice(0, 10);
      if (step === "hour") {
        // From the day's beginning, each to the next full hour: there are clocks that change by half an hour.
        for (let at = beginOf(dayNumber(day)); ; ) {
          const start = toWallTime(at, timeZone);
          const end = at + HOUR - Number(start.slice(14)) * 60_000;
          if (end > lineOf(low) && !add(start, at, end)) return ticks;
          at = end;
        }
      }
      if (step === "week") day = startOfWeek(day, weekStartsOn);
      else if (step !== "day") {
        const month = Number(day.slice(5, 7)) - 1;
        day = addMonths(`${day.slice(0, 7)}-01`, -(month % months[step]));
      }
      const next = (from: PlainDate) =>
        step === "day" || step === "week"
          ? addDays(from, step === "day" ? 1 : 7)
          : addMonths(from, months[step]);
      // A day may be missing in a zone, as one was in Samoa. After the last one of all there is no other.
      for (let end = next(day); end !== day; [day, end] = [end, next(end)])
        if (!add(day, beginOf(dayNumber(day)), beginOf(dayNumber(end)))) break;
      return ticks;
    },
  };
}
