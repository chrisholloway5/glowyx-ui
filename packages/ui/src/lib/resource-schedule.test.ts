import { describe, expect, it } from "vitest";
import type { CalendarEvent } from "./event-layout.js";
import {
  bookedMinutes,
  dayAtPlace,
  isResourceFree,
  nightly,
  placeOfDay,
  placeOfMoment,
  type ScheduleAxisOptions,
  scheduleAxis,
  scheduleBar,
  scheduleLane,
  scheduleLines,
  schedulePlace,
  scheduleRow,
  unitsAt,
} from "./resource-schedule.js";

const axisOf = (options: Partial<ScheduleAxisOptions> = {}) =>
  scheduleAxis({
    ...{ scale: "day", start: "2026-12-14", end: "2026-12-20", zone: "Europe/Berlin" },
    ...{ weekStartsOn: 1, startHour: 0, endHour: 24 },
    ...options,
  });
const event = (id: string, start: string, end: string, more = {}): CalendarEvent => ({
  ...{ id, title: id, start, end, resourceId: "ana" },
  ...more,
});

describe("scheduleAxis", () => {
  it("has a cell for each day, or for each week with the days that are shown", () => {
    const days = axisOf();
    expect(days.size).toBe(7);
    expect(days.units.map(({ start, from, to }) => [start, from, to])[6]).toEqual([
      "2026-12-20",
      6,
      7,
    ]);
    const weeks = axisOf({ scale: "week", start: "2026-12-01", end: "2026-12-31" });
    expect(weeks.units.map(({ start, end }) => `${start} ${end}`)).toEqual([
      "2026-12-01 2026-12-06",
      "2026-12-07 2026-12-13",
      "2026-12-14 2026-12-20",
      "2026-12-21 2026-12-27",
      "2026-12-28 2026-12-31",
    ]);
    expect(weeks.units[1]?.slots.map(({ date }) => date)).toHaveLength(7);
    expect(weeks.size).toBe(31);
  });

  it("begins each day at the first hour that is shown", () => {
    const { size, hours, units } = axisOf({
      ...{ scale: "hour", end: "2026-12-15", startHour: 8, endHour: 18 },
    });
    expect(size).toBe(1200);
    expect(hours).toHaveLength(20);
    expect(hours[10]).toEqual({ wall: "2026-12-15T08:00", from: 600 });
    expect(units[1]?.slots).toEqual([
      { date: "2026-12-15", from: 600, to: 1200, startMinute: 480, endMinute: 1080, offset: 60 },
    ]);
  });

  it("gives a day on which the clocks change its true length", () => {
    const spring = axisOf({ scale: "hour", start: "2026-03-28", end: "2026-03-30" });
    expect(spring.units.map(({ from, to }) => (to - from) / 60)).toEqual([24, 23, 24]);
    expect(spring.hours.slice(25, 28).map(({ wall }) => wall.slice(11))).toEqual([
      "01:00",
      "03:00",
      "04:00",
    ]);
    expect(spring.units[1]?.slots).toEqual([
      { date: "2026-03-29", from: 1440, to: 1560, startMinute: 0, endMinute: 120, offset: 60 },
      { date: "2026-03-29", from: 1560, to: 2820, startMinute: 180, endMinute: 1440, offset: 120 },
    ]);
    const autumn = axisOf({ scale: "hour", start: "2026-10-25", end: "2026-10-25" });
    expect(autumn.size).toBe(25 * 60);
    expect(autumn.hours.slice(1, 5).map(({ wall }) => wall.slice(11))).toEqual([
      "01:00",
      "02:00",
      "02:00",
      "03:00",
    ]);
  });
});

describe("schedulePlace", () => {
  const place = (options: Partial<ScheduleAxisOptions>, start: string, end: string, more = {}) => {
    const found = schedulePlace(axisOf(options), event("a", start, end), more);
    return found && [found.from, found.to, found.startsBefore, found.endsAfter];
  };

  it("takes whole days, also with times", () => {
    expect(place({}, "2026-12-15", "2026-12-16")).toEqual([1, 3, false, false]);
    expect(place({}, "2026-12-15T09:00", "2026-12-15T10:00")).toEqual([1, 2, false, false]);
    // Over a midnight, and shorter than a day.
    expect(place({}, "2026-12-15T22:00", "2026-12-16T06:00")).toEqual([1, 2, false, false]);
    expect(place({}, "2026-12-15T22:00", "2026-12-17T06:00")).toEqual([1, 4, false, false]);
    // For what lies behind the events a morning is one.
    const exact = { exact: true };
    expect(place({}, "2026-12-15T06:00", "2026-12-15T12:00", exact)).toEqual([
      1.25,
      1.5,
      false,
      false,
    ]);
  });

  it("says when it began before and goes on after what is shown", () => {
    expect(place({}, "2026-12-01", "2026-12-14")).toEqual([0, 1, true, false]);
    expect(place({}, "2026-12-20", "2026-12-21")).toEqual([6, 7, false, true]);
    expect(place({}, "2026-12-01", "2026-12-13")).toBeNull();
    expect(place({}, "2026-12-21", "2026-12-22")).toBeNull();
  });

  it("goes from noon to noon by the night, so that two share a day", () => {
    const nights = { nights: true };
    expect(place({}, "2026-12-15", "2026-12-17", nights)).toEqual([1.5, 3.5, false, false]);
    expect(place({}, "2026-12-17", "2026-12-18", nights)).toEqual([3.5, 4.5, false, false]);
    // One day is one night. The last morning of a stay from before is still seen.
    expect(place({}, "2026-12-15", "2026-12-15", nights)).toEqual([1.5, 2.5, false, false]);
    expect(place({}, "2026-12-10", "2026-12-14", nights)).toEqual([0, 0.5, true, false]);
    expect(place({}, "2026-12-13", "2026-12-13", nights)).toEqual([0, 0.5, true, false]);
    expect(place({ scale: "hour" }, "2026-12-15", "2026-12-16", nights)).toEqual([
      ...[36 * 60, 60 * 60, false, false],
    ]);
  });

  it("goes by real minutes among hours", () => {
    const hour = { scale: "hour", start: "2026-03-29", end: "2026-03-29" } as const;
    // From 01:00 to 04:00 on the wall, with an hour that wasn't there.
    expect(place(hour, "2026-03-29T01:00", "2026-03-29T04:00")).toEqual([60, 180, false, false]);
    expect(place(hour, "2026-03-29T01:00Z", "2026-03-29T02:00Z")).toEqual([120, 180, false, false]);
    expect(place(hour, "2026-03-29", "2026-03-29")).toEqual([0, 1380, false, false]);
    expect(place(hour, "2026-03-28T20:00", "2026-03-29T01:30")).toEqual([0, 90, true, false]);
  });

  it("keeps one outside the hours at their edge", () => {
    const day = { scale: "hour", end: "2026-12-14", startHour: 8, endHour: 18 } as const;
    expect(place(day, "2026-12-14T05:00", "2026-12-14T06:00")).toEqual([0, 0, true, false]);
    expect(place(day, "2026-12-14T17:00", "2026-12-14T20:00")).toEqual([540, 600, false, true]);
    const bar = scheduleBar(axisOf(day), event("a", "2026-12-14T19:00", "2026-12-14T20:00"), {
      least: 30,
    });
    expect(bar).toMatchObject({ from: 570, to: 600 });
  });
});

describe("scheduleRow", () => {
  it("puts those at the same time below each other, and the others side by side", () => {
    const { bars, lanes } = scheduleRow(axisOf(), [
      event("late", "2026-12-15T12:00", "2026-12-15T20:00"),
      event("next", "2026-12-16", "2026-12-16"),
      event("early", "2026-12-15T06:00", "2026-12-15T12:00"),
      event("leave", "2026-12-15", "2026-12-17"),
    ]);
    expect(bars.map(({ event, lane }) => `${event.id} ${lane}`)).toEqual([
      "leave 0",
      "early 1",
      "late 2",
      "next 1",
    ]);
    expect(lanes).toBe(3);
  });

  it("has a lane when it is empty, and leaves out what can't be read", () => {
    expect(scheduleRow(axisOf(), [])).toEqual({ bars: [], lanes: 1 });
    expect(scheduleRow(axisOf(), [event("a", "soon", "later")]).bars).toEqual([]);
  });

  it("finds the lane for one that is on its way", () => {
    const row = scheduleRow(axisOf(), [
      event("a", "2026-12-14", "2026-12-15"),
      event("b", "2026-12-15", "2026-12-16"),
    ]);
    expect(scheduleLane(row, { from: 2, to: 3 })).toBe(0);
    expect(scheduleLane(row, { from: 0, to: 1 })).toBe(1);
    // Over both it lies on top, and the row doesn't grow.
    expect(scheduleLane(row, { from: 1, to: 2 })).toBe(1);
  });
});

it("finds the cells that a place touches", () => {
  const axis = axisOf();
  expect(unitsAt(axis, { from: 1, to: 3 })).toEqual({ first: 1, last: 2 });
  expect(unitsAt(axis, { from: 1.5, to: 3.5 })).toEqual({ first: 1, last: 3 });
  expect(unitsAt(axis, { from: -3, to: 90 })).toEqual({ first: 0, last: 6 });
  expect(unitsAt(axis, { from: 90, to: 95 })).toEqual({ first: 6, last: 6 });
});

it("knows the same day on every scale", () => {
  const days = axisOf();
  const hours = axisOf({ scale: "hour", startHour: 8, endHour: 18 });
  const noon = dayAtPlace(days, 2.5);
  expect(placeOfDay(hours, noon)).toBe(2 * 600 + 240);
  expect(dayAtPlace(hours, 2 * 600 + 240)).toBeCloseTo(noon, 9);
  // At night there is the nearest hour, and outside the days there is nothing.
  expect(placeOfDay(hours, Math.floor(noon))).toBe(1200);
  expect(placeOfDay(hours, noon + 7)).toBeNull();
  expect(placeOfDay(days, noon - 7)).toBeNull();
  expect(placeOfMoment(hours, Date.parse("2026-12-15T08:00Z"))).toBe(660);
});

it("counts the real minutes on the days that are shown", () => {
  const axis = axisOf({ start: "2026-03-29", end: "2026-03-29" });
  const events = [
    event("a", "2026-03-29T01:00", "2026-03-29T04:00"),
    event("b", "2026-03-28T22:00", "2026-03-29T01:00"),
    event("c", "2026-03-29", "2026-03-29"),
    event("d", "never", "ever"),
  ];
  expect(bookedMinutes(events, axis)).toBe(120 + 60);
});

it("makes a night of a single day", () => {
  expect(nightly({ start: "2026-12-31", end: "2026-12-31" }).end).toBe("2027-01-01");
  const stay = { start: "2026-12-14", end: "2026-12-16" };
  expect(nightly(stay)).toBe(stay);
  const timed = { start: "2026-12-14T10:00", end: "2026-12-14T10:00" };
  expect(nightly(timed)).toBe(timed);
});

describe("isResourceFree", () => {
  const zone = { timeZone: "Europe/Berlin" };
  const taken = [
    event("a", "2026-12-14T09:00", "2026-12-14T12:00"),
    event("b", "2026-12-16", "2026-12-18"),
  ];
  const isFree = (start: string, end: string, more = {}, options = {}) =>
    isResourceFree(event("new", start, end, more), taken, { ...zone, ...options });

  it("refuses what is at the same time, and nothing that touches it", () => {
    expect(isFree("2026-12-14T11:00", "2026-12-14T13:00")).toBe(false);
    expect(isFree("2026-12-14T12:00", "2026-12-14T13:00")).toBe(true);
    expect(isFree("2026-12-14T07:00Z", "2026-12-14T08:30Z")).toBe(false);
    expect(isFree("2026-12-18T20:00", "2026-12-18T21:00")).toBe(false);
    expect(isFree("2026-12-14", "2026-12-14")).toBe(false);
    expect(isFree("2026-12-15", "2026-12-15")).toBe(true);
  });

  it("asks only for the same person, and never against itself", () => {
    expect(isFree("2026-12-14T11:00", "2026-12-14T13:00", { resourceId: "bo" })).toBe(true);
    expect(isFree("2026-12-14T11:00", "2026-12-14T13:00", { resourceId: undefined })).toBe(true);
    expect(isFree("2026-12-14T11:00", "2026-12-14T13:00", { id: "a" })).toBe(true);
  });

  it("isn't stopped by one whose times can't be read, which no view draws either", () => {
    const broken = event("c", "2026-12-14", "2026-12-14T10:00");
    const one = event("new", "2026-12-14T13:00", "2026-12-14T14:00");
    expect(isResourceFree(one, [broken], zone)).toBe(true);
    expect(isResourceFree(one, [broken, { ...one, id: "d" }], zone)).toBe(false);
    expect(() => isResourceFree(broken, taken, zone)).toThrow(RangeError);
  });

  it("lets a guest arrive on the day another leaves", () => {
    const nights = { nights: true };
    expect(isFree("2026-12-18", "2026-12-20", {}, nights)).toBe(true);
    expect(isFree("2026-12-18", "2026-12-20")).toBe(false);
    expect(isFree("2026-12-15", "2026-12-16", {}, nights)).toBe(true);
    expect(isFree("2026-12-17", "2026-12-17", {}, nights)).toBe(false);
  });
});

it("lists the rows of open groups, however deep", () => {
  const resources = [
    { id: "x", children: [{ id: "a" }, { id: "y", children: [{ id: "b" }, { id: "c" }] }] },
    { id: "d" },
  ];
  const read = (folded: string[]) =>
    scheduleLines(resources, folded).map(
      ({ resource, depth, count }) => `${resource.id} ${depth} ${count}`,
    );
  expect(read([])).toEqual(["x 0 3", "a 1 null", "y 1 2", "b 2 null", "c 2 null", "d 0 null"]);
  expect(read(["y"])).toEqual(["x 0 3", "a 1 null", "y 1 2", "d 0 null"]);
  expect(read(["x"])).toEqual(["x 0 3", "d 0 null"]);
  expect(scheduleLines([{ id: "none", children: [] }], [])[0]?.count).toBe(0);
});
