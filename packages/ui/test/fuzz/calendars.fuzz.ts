/** Opening hours, bookings, shifts and events, in every zone and over the nights in which the clocks change. */
import * as fc from "fast-check";
import { expect } from "vitest";
import {
  availableSpans,
  commonTimes,
  type HoursSpan,
  openingState,
  type WeeklyHours,
} from "../../src/lib/availability-utils.js";
import { addDays, type PlainDate, type Weekday } from "../../src/lib/date-utils.js";
import {
  eventsOnDay,
  fitEventLanes,
  layoutDayEvents,
  layoutWeekEvents,
} from "../../src/lib/event-layout.js";
import { timeZoneOffset, toWallTime } from "../../src/lib/time-zone.js";
import { findOverlaps, loadOf, sumByDay, workedMinutes } from "../../src/lib/work-hours.js";
import { holds } from "./fuzz.js";

const zone = fc.constantFrom(
  ...["UTC", "Europe/Berlin", "America/New_York", "America/Sao_Paulo", "Asia/Kolkata"],
  ...["Asia/Beirut", "Australia/Lord_Howe", "Pacific/Apia", "Africa/Casablanca"],
);
const MINUTE = 60_000;
const DAY = 1440 * MINUTE;
/** Whole minutes of three years, and half of them in weeks in which some clocks change. */
const moment = fc
  .oneof(
    fc.integer({ min: Date.UTC(2025, 0) / MINUTE, max: Date.UTC(2028, 0) / MINUTE }),
    fc
      .tuple(
        fc.constantFrom("2026-03-08", "2026-03-29", "2026-04-05", "2026-10-25", "2026-11-01"),
        fc.integer({ min: -4000, max: 4000 }),
      )
      .map(([day, minutes]) => Date.parse(day) / MINUTE + minutes),
  )
  .map((minute) => minute * MINUTE);
const iso = (ms: number) => new Date(ms).toISOString();
const day = moment.map((ms): PlainDate => iso(ms).slice(0, 10));
const clock = fc
  .integer({ min: 0, max: 95 })
  .map((quarter) => iso(quarter * 15 * MINUTE).slice(11, 16));
const spans: fc.Arbitrary<HoursSpan[]> = fc.array(fc.record({ start: clock, end: clock }), {
  maxLength: 3,
});
const hours: fc.Arbitrary<WeeklyHours> = fc.record({
  timeZone: zone,
  week: fc
    .array(fc.tuple(fc.integer({ min: 0, max: 6 }), spans), { maxLength: 7 })
    .map((all) => Object.fromEntries(all) as WeeklyHours["week"]),
  overrides: fc.array(fc.record({ date: day, spans }), { maxLength: 3 }),
});
/** Whether it is open, read off the clock on the wall: the plain way, which knows no change of clocks. */
function isOpen({ timeZone, week, overrides = [] }: WeeklyHours, ms: number): boolean {
  const wall = toWallTime(ms, timeZone);
  const [today, time] = [wall.slice(0, 10), wall.slice(11)];
  const spansOn = (date: PlainDate) =>
    overrides.filter((each) => each.date === date).at(-1)?.spans ??
    week[new Date(date).getUTCDay() as Weekday] ??
    [];
  const goesOn = ({ start, end }: HoursSpan) => end < start || (end === start && end === "00:00");
  return (
    spansOn(today).some((span) => span.start <= time && (time < span.end || goesOn(span))) ||
    spansOn(addDays(today, -1)).some((span) => goesOn(span) && time < span.end)
  );
}
holds("openingState says what the clock on the wall says", [hours, moment], (hours, now) => {
  const [before, after] = [now - DAY, now + DAY].map((at) => timeZoneOffset(at, hours.timeZone));
  fc.pre(before === after);
  expect(openingState(hours, now).open).toBe(isOpen(hours, now));
});
holds("openingState says when it changes, and then it does", [hours, moment], (hours, now) => {
  const { open, changesAt } = openingState(hours, now);
  if (changesAt === null) return;
  const change = Date.parse(changesAt);
  expect(change).toBeGreaterThan(now);
  expect(openingState(hours, change).open).toBe(!open);
  expect(openingState(hours, change - 1).open).toBe(open);
  const between = now + Math.floor((change - now) / 2);
  expect(openingState(hours, between).open).toBe(open);
});
/** From minute to minute, counted from the start of a range. Some end before they begin. */
const taken = fc.array(
  fc.tuple(fc.integer({ min: -600, max: 5 * 1440 }), fc.integer({ min: -30, max: 900 })),
  { maxLength: 4 },
);
const rangeOf = (from: number, minutes: number) => ({ start: from, end: from + minutes * MINUTE });
const spansOf = (all: readonly { start: string; end: string }[]) =>
  all.map(({ start, end }) => ({ start: Date.parse(start), end: Date.parse(end) }));
holds(
  "availableSpans gives a minute when it is open then and nobody has taken it",
  [hours, moment, fc.integer({ min: 1, max: 5 * 1440 }), taken, fc.nat()],
  (hours, now, length, taken, any) => {
    const range = rangeOf(now, length);
    const busy = taken.map(([from, minutes]) => rangeOf(now + from * MINUTE, minutes));
    const free = spansOf(availableSpans(hours, range, { busy }));
    let last = range.start;
    for (const { start, end } of free) {
      expect(start).toBeGreaterThanOrEqual(last);
      expect(end).toBeGreaterThan(start);
      last = end;
    }
    expect(last).toBeLessThanOrEqual(range.end);
    const at = now + (any % length) * MINUTE;
    const isThen = ({ start, end }: { start: number; end: number }) => start <= at && at < end;
    expect(free.some(isThen)).toBe(openingState(hours, at).open && !busy.some(isThen));
  },
);
holds(
  "availableSpans cuts pieces of one length out of the free time",
  [
    ...([hours, moment, fc.integer({ min: 1, max: 5 * 1440 }), taken] as const),
    fc.integer({ min: 5, max: 240 }),
    fc.option(fc.integer({ min: 5, max: 240 }), { nil: undefined }),
  ],
  (hours, now, length, taken, duration, step) => {
    const range = rangeOf(now, length);
    const busy = taken.map(([from, minutes]) => rangeOf(now + from * MINUTE, minutes));
    const free = spansOf(availableSpans(hours, rangeOf(now, length + duration), { busy }));
    let last = range.start - 1;
    for (const piece of spansOf(availableSpans(hours, range, { busy, duration, step }))) {
      expect(piece.start).toBeGreaterThan(last);
      expect(piece.start).toBeLessThan(range.end);
      expect(piece.end - piece.start).toBe(duration * MINUTE);
      expect(free.some(({ start, end }) => start <= piece.start && piece.end <= end)).toBe(true);
      last = piece.start;
    }
  },
);

/** An event in one of its three forms: days, moments, or times that are the same in every zone. */
const event = fc
  .tuple(
    moment,
    fc.oneof(fc.integer({ min: 0, max: 300 }), fc.integer({ min: -60, max: 6000 })),
    fc.constantFrom(10, 16, 24),
  )
  .map(([start, minutes, form]) => ({
    start: iso(start).slice(0, form),
    end: iso(start + minutes * MINUTE).slice(0, form),
  }));
/** Events of some days, so that they meet, and one of these days. */
const calendar = fc
  .tuple(day, fc.array(fc.tuple(event, fc.integer({ min: -3, max: 8 })), { maxLength: 12 }))
  .map(([first, all]) => ({
    first,
    events: all.map(([{ start, end }, days], i) => {
      const moved = (text: string) => addDays(first, days) + text.slice(10);
      const length = Date.parse(end.slice(0, 10)) - Date.parse(start.slice(0, 10));
      return {
        id: `event-${i}`,
        title: "Event",
        start: moved(start),
        end: addDays(first, days + length / DAY) + end.slice(10),
      };
    }),
  }));
holds(
  "layoutDayEvents shows every event of the day, and none on another",
  [calendar, fc.integer({ min: 0, max: 7 }), zone, fc.integer({ min: 0, max: 120 })],
  ({ first, events }, days, timeZone, minMinutes) => {
    const date = addDays(first, days);
    const boxes = layoutDayEvents(events, date, timeZone, { minMinutes });
    const onDay = eventsOnDay(events, date, timeZone);
    for (const [i, box] of boxes.entries()) {
      expect(onDay).toContain(box.event);
      expect(box.top).toBeGreaterThanOrEqual(0);
      expect(box.top + box.height).toBeLessThanOrEqual(1440);
      expect(box.column + box.span).toBeLessThanOrEqual(box.columns);
      const isBeside = (other: typeof box) =>
        other !== box && other.top < box.top + box.height && box.top < other.top + other.height;
      // With no other beside it, it has all of the width.
      if (!boxes.some(isBeside)) expect(box.span).toBe(box.columns);
      for (const other of boxes.slice(i + 1)) {
        if (!isBeside(other)) continue;
        expect(other.columns).toBe(box.columns);
        expect(
          other.column >= box.column + box.span || box.column >= other.column + other.span,
        ).toBe(true);
      }
    }
    // Those that aren't in it are long, and have a bar above the hours.
    const { lanes } = layoutWeekEvents(events, [date], timeZone, { longOnly: true });
    expect(boxes.length + lanes.flat().length).toBe(onDay.length);
  },
);
holds(
  "layoutWeekEvents and fitEventLanes lose no event, and put none on another",
  [calendar, fc.subarray([0, 1, 2, 3, 4, 5, 6], { minLength: 1 }), zone, fc.nat(5)],
  ({ first, events }, shown, timeZone, max) => {
    const days = shown.map((each) => addDays(first, each));
    const layout = layoutWeekEvents(events, days, timeZone);
    for (const [row, lane] of layout.lanes.entries()) {
      let free = 0;
      for (const { lane, column, span } of layout.lanes[row] ?? []) {
        expect(lane).toBe(row);
        expect(column).toBeGreaterThanOrEqual(free);
        expect(span).toBeGreaterThan(0);
        free = column + span;
      }
      expect(free).toBeLessThanOrEqual(days.length);
      expect(lane.length).toBeGreaterThan(0);
    }
    const all = layout.lanes.flat().map(({ event }) => event);
    expect(new Set(all).size).toBe(all.length);
    const fitted = fitEventLanes(layout, max);
    expect(fitted.lanes.length).toBeLessThanOrEqual(max);
    const countOn = (lanes: typeof layout.lanes, day: number) =>
      lanes.flat().filter(({ column, span }) => column <= day && day < column + span).length;
    for (const [day, hidden] of fitted.hidden.entries())
      expect(countOn(fitted.lanes, day) + hidden.length).toBe(countOn(layout.lanes, day));
  },
);
const slot = fc
  .tuple(fc.integer({ min: 0, max: 6 }), clock)
  .map(([weekday, time]) => `${weekday}T${time}`);
holds(
  "commonTimes puts first when the most people can come",
  [
    fc.array(fc.option(fc.uniqueArray(slot, { maxLength: 12 })), { maxLength: 6 }),
    fc.constantFrom(15, 30, 60),
  ],
  (answers, minutes) => {
    const responses = answers.map((slots, i) => ({ id: `${i}`, slots }));
    const best = commonTimes(responses, minutes);
    const counts = new Map<string, number>();
    for (const at of answers.flatMap((slots) => slots ?? []))
      counts.set(at, (counts.get(at) ?? 0) + 1);
    expect(best[0]?.ids.length ?? 0).toBe(Math.max(0, ...counts.values()));
    for (const { start, ids } of best)
      expect(ids.length).toBeLessThanOrEqual(counts.get(start) ?? 0);
  },
);

const shifts = fc.array(
  fc.record({
    personId: fc.constantFrom("ada", "bo", null),
    start: fc.integer({ min: 0, max: 4000 }),
    length: fc.integer({ min: -30, max: 3000 }),
    breakMinutes: fc.constantFrom(undefined, 0, 30, 5000),
  }),
  { maxLength: 8 },
);
holds(
  "sumByDay loses no minute of a shift, and findOverlaps finds what comparing each pair does",
  [moment, shifts, zone],
  (from, all, timeZone) => {
    const spans = all.map(({ start, length, ...rest }, i) => ({
      ...rest,
      id: `${i}`,
      start: from + start * MINUTE,
      end: from + (start + length) * MINUTE,
    }));
    const days = [...sumByDay(spans, { timeZone }).values()];
    const sum = days.reduce((all, { minutes }) => all + minutes, 0);
    expect(sum).toBe(spans.reduce((all, span) => all + workedMinutes(span), 0));
    const pairs = spans.flatMap((one, i) =>
      spans.slice(i + 1).filter((two) => {
        const isSame = one.personId !== null && one.personId === two.personId;
        const together = Math.min(one.end, two.end) - Math.max(one.start, two.start);
        return isSame && together > 0;
      }),
    );
    expect(findOverlaps(spans)).toHaveLength(pairs.length);
  },
);
holds(
  "loadOf gives the parts of a range as much as the whole",
  [
    day,
    fc.integer({ min: 0, max: 30 }),
    fc.integer({ min: 0, max: 30 }),
    fc.array(fc.tuple(fc.integer({ min: -20, max: 60 }), fc.nat(40), fc.nat(5000)), {
      maxLength: 5,
    }),
    fc.oneof(
      fc.constantFrom(8, 7.25, 0),
      fc.dictionary(fc.constantFrom(..."0123456"), fc.constantFrom(8, 4, 7.6)),
    ),
  ],
  (start, one, two, all, hoursPerDay) => {
    const [middle, end] = [addDays(start, one), addDays(start, one + two + 1)];
    const tasks = all.map(([from, days, estimateMinutes]) => ({
      start: addDays(start, from),
      end: addDays(start, from + days),
      estimateMinutes,
    }));
    const load = (range: { start: PlainDate; end: PlainDate }) =>
      loadOf(tasks, range, { hoursPerDay }).minutes;
    const parts = load({ start, end: middle }) + load({ start: addDays(middle, 1), end });
    expect(parts).toBe(load({ start, end }));
    const whole = load({ start: addDays(start, -100), end: addDays(start, 200) });
    expect(whole).toBe(all.reduce((sum, [, , minutes]) => sum + minutes, 0));
  },
);
