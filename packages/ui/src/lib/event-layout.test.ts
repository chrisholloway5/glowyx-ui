import { afterEach, describe, expect, it, vi } from "vitest";
import { monthRows } from "./date-utils.js";
import {
  type CalendarEvent,
  eventSpan,
  eventsOnDay,
  fitEventLanes,
  layoutDayEvents,
  layoutWeekEvents,
} from "./event-layout.js";

const BERLIN = "Europe/Berlin";
const DAY = "2026-12-24";
/** Monday to Sunday. */
const week = [21, 22, 23, 24, 25, 26, 27].map((day) => `2026-12-${day}`);

const event = (id: string, start: string, end: string): CalendarEvent => ({
  id,
  title: id,
  start,
  end,
});
/** One on the 24th, by the clock on the wall. */
const at = (id: string, start: string, end: string) =>
  event(id, `${DAY}T${start}`, `${DAY}T${end}`);

const boxes = (events: CalendarEvent[], options?: { minMinutes?: number }, date = DAY) =>
  Object.fromEntries(
    layoutDayEvents(events, date, BERLIN, options).map(({ event, column, columns, span }) => [
      event.id,
      [column, columns, span],
    ]),
  );
const lanesOf = (events: CalendarEvent[], days = week) =>
  layoutWeekEvents(events, days, BERLIN).lanes.map((lane) => lane.map(({ event }) => event.id));

const warnings = () => vi.spyOn(console, "warn").mockImplementation(() => {});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("eventSpan", () => {
  it("runs on a server, where there is no window", () => {
    for (const name of ["window", "document", "navigator"]) vi.stubGlobal(name, undefined);
    expect(eventSpan(at("a", "09:00", "10:30"), BERLIN)).toEqual({
      allDay: false,
      long: false,
      startDate: DAY,
      endDate: DAY,
      startMinute: 540,
      endMinute: 630,
      minutes: 90,
    });
  });

  it("keeps all-day events on their days in every zone, and moves moments", () => {
    const trip = event("trip", "2026-12-24", "2026-12-26");
    const call = event("call", "2026-12-24T23:30:00Z", "2026-12-25T01:00:00+01:00");
    for (const zone of ["Pacific/Honolulu", "Asia/Tokyo"]) {
      expect(eventSpan(trip, zone)).toMatchObject({
        allDay: true,
        long: true,
        startDate: "2026-12-24",
        endDate: "2026-12-26",
        minutes: 3 * 1440,
      });
    }
    expect(eventSpan(call, "Asia/Tokyo")).toMatchObject({
      startDate: "2026-12-25",
      startMinute: 510,
      endMinute: 540,
      minutes: 30,
    });
    expect(eventSpan(call, "America/New_York")).toMatchObject({
      startDate: DAY,
      startMinute: 1110,
    });
  });

  it("ends an event at midnight on the day before", () => {
    const party = event("party", "2026-12-24T20:00", "2026-12-25T00:00");
    expect(eventSpan(party, BERLIN)).toMatchObject({ endDate: DAY, endMinute: 1440, long: false });
    expect(eventsOnDay([party], "2026-12-25", BERLIN)).toEqual([]);
    // A reminder at midnight is on the day that begins.
    const reminder = event("reminder", "2026-12-25T00:00", "2026-12-25T00:00");
    expect(eventSpan(reminder, BERLIN)).toMatchObject({
      startDate: "2026-12-25",
      endDate: "2026-12-25",
      endMinute: 0,
      minutes: 0,
    });
  });

  it("counts real minutes when the clocks change, and draws by the wall", () => {
    // 02:30 comes twice on 25 October, and never on 29 March.
    const back = event("back", "2026-10-24T23:30:00Z", "2026-10-25T01:30:00Z");
    expect(eventSpan(back, BERLIN)).toMatchObject({
      startMinute: 90,
      endMinute: 150,
      minutes: 120,
    });
    const night = event("night", "2026-03-29T01:00", "2026-03-29T04:00");
    expect(eventSpan(night, BERLIN)).toMatchObject({ startMinute: 60, endMinute: 240 });
    expect(eventSpan(night, BERLIN).minutes).toBe(120);
    expect(eventSpan(night, "UTC").minutes).toBe(180);
    // From 02:45 to 02:15, half an hour later.
    const turned = event("turned", "2026-10-25T00:45:00Z", "2026-10-25T01:15:00Z");
    expect(eventSpan(turned, BERLIN)).toMatchObject({
      startMinute: 165,
      endMinute: 165,
      minutes: 30,
    });
  });

  it("calls a day or longer long, by the clock on the wall", () => {
    const long = (start: string, end: string) => eventSpan(event("x", start, end), BERLIN).long;
    expect(long("2026-12-24T18:00", "2026-12-25T17:59")).toBe(false);
    expect(long("2026-12-24T18:00", "2026-12-25T18:00")).toBe(true);
    // 23 hours that are a whole day.
    expect(long("2026-03-29T00:00", "2026-03-30T00:00")).toBe(true);
  });

  it("draws an event that ends before it starts at its start, and says so", () => {
    const warn = warnings();
    const wrong = at("wrong", "12:00", "10:00");
    expect(eventSpan(wrong, BERLIN)).toMatchObject({
      startMinute: 720,
      endMinute: 720,
      minutes: 0,
    });
    expect(eventSpan(event("days", "2026-12-24", "2026-12-20"), BERLIN).endDate).toBe(DAY);
    eventSpan(wrong, "UTC");
    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn.mock.calls[0]?.[0]).toContain('"wrong" ends before it starts');
  });

  it("sees that an event was changed in place", () => {
    const moved = at("moved", "09:00", "10:00");
    expect(eventSpan(moved, BERLIN).startMinute).toBe(540);
    moved.start = `${DAY}T08:00`;
    expect(eventSpan(moved, BERLIN).startMinute).toBe(480);
  });

  it("throws for what can't be read, and a layout leaves it out", () => {
    const warn = warnings();
    const mixed = event("mixed", "2026-12-24", "2026-12-24T10:00");
    expect(() => eventSpan(mixed, BERLIN)).toThrow("don't have the same form");
    expect(() => eventSpan(event("no", "tomorrow", "later"), BERLIN)).toThrow(RangeError);
    expect(eventsOnDay([mixed, at("fine", "09:00", "10:00")], DAY, BERLIN)).toHaveLength(1);
    expect(warn.mock.calls[0]?.[0]).toContain('"mixed" is left out');
    expect(() => eventsOnDay([], DAY, "Mars/Base")).toThrow("Mars/Base");
  });
});

describe("eventsOnDay", () => {
  it("gives the order to read them in", () => {
    const events = [
      at("short", "09:00", "09:30"),
      at("early", "08:00", "08:30"),
      at("long", "09:00", "12:00"),
      event("trip", "2026-12-22", "2026-12-26"),
      event("other day", "2026-12-23T09:00", "2026-12-23T10:00"),
      event("night", "2026-12-23T22:00", "2026-12-24T02:00"),
    ];
    const ids = eventsOnDay(events, DAY, BERLIN).map(({ id }) => id);
    expect(ids).toEqual(["trip", "night", "early", "long", "short"]);
  });
});

describe("layoutDayEvents", () => {
  it("sets two events that only meet in one column", () => {
    expect(boxes([at("a", "09:00", "10:00"), at("b", "10:00", "11:00")])).toEqual({
      a: [0, 1, 1],
      b: [0, 1, 1],
    });
  });

  it("shares the width inside a group only", () => {
    const events = [
      at("a", "09:00", "10:00"),
      at("b", "09:30", "10:30"),
      at("c", "10:00", "11:00"),
      at("alone", "14:00", "15:00"),
    ];
    expect(boxes(events)).toEqual({
      a: [0, 2, 1],
      b: [1, 2, 1],
      c: [0, 2, 1],
      alone: [0, 1, 1],
    });
  });

  it("gives a free column to the event beside it", () => {
    const events = [
      at("all morning", "08:00", "12:00"),
      at("b", "08:00", "09:00"),
      at("c", "08:30", "09:00"),
      at("later", "10:00", "11:00"),
    ];
    expect(boxes(events)).toMatchObject({ "all morning": [0, 3, 1], later: [1, 3, 2] });
  });

  it("draws a five-minute event 30 minutes high and sets the next one beside it", () => {
    const events = [at("call", "09:00", "09:05"), at("next", "09:10", "10:00")];
    expect(boxes(events)).toEqual({ call: [0, 2, 1], next: [1, 2, 1] });
    expect(layoutDayEvents(events, DAY, BERLIN)[0]).toMatchObject({ top: 540, height: 30 });
    expect(boxes(events, { minMinutes: 5 })).toEqual({ call: [0, 1, 1], next: [0, 1, 1] });
  });

  it("cuts an event at midnight, and keeps a short one inside the day", () => {
    const night = event("night", "2026-12-24T22:00", "2026-12-25T02:00");
    expect(layoutDayEvents([night], DAY, BERLIN)[0]).toMatchObject({
      top: 1320,
      height: 120,
      startsBefore: false,
      endsAfter: true,
    });
    expect(layoutDayEvents([night], "2026-12-25", BERLIN)[0]).toMatchObject({
      top: 0,
      height: 120,
      startsBefore: true,
      endsAfter: false,
    });
    const [late] = layoutDayEvents([at("late", "23:55", "23:59")], DAY, BERLIN);
    expect(late).toMatchObject({ top: 1410, height: 30 });
  });

  it("leaves long events to the row above", () => {
    const events = [
      event("trip", "2026-12-24", "2026-12-24"),
      event("fair", "2026-12-23T10:00", "2026-12-24T12:00"),
    ];
    expect(layoutDayEvents(events, DAY, BERLIN)).toEqual([]);
  });

  it("gives the same places whatever the order of the data", () => {
    const events = ["a", "b", "c", "d"].map((id) => at(id, "09:00", "10:00"));
    expect(boxes([...events].reverse())).toEqual(boxes(events));
  });
});

describe("layoutWeekEvents", () => {
  it("cuts a ten-day event into its weeks with marks on both ends", () => {
    const trip = event("trip", "2026-12-18", "2026-12-30");
    const rows = monthRows("2026-12", 1).map((days) => layoutWeekEvents([trip], days, BERLIN));
    const bars = rows.map(({ lanes }) => {
      const bar = lanes[0]?.[0];
      return bar && [bar.column, bar.span, bar.startsBefore, bar.endsAfter];
    });
    expect(bars).toEqual([
      undefined,
      undefined,
      [4, 3, false, true],
      [0, 7, true, true],
      [0, 3, true, false],
    ]);
  });

  it("puts the longest on top, then goes by start, and all-day before hours", () => {
    const events = [
      at("evening", "18:00", "20:00"),
      at("morning", "09:00", "10:00"),
      event("holiday", DAY, DAY),
      event("trip", "2026-12-23", "2026-12-25"),
      event("monday", "2026-12-21T09:00", "2026-12-21T10:00"),
    ];
    expect(lanesOf(events)).toEqual([["monday", "trip"], ["holiday"], ["morning"], ["evening"]]);
    expect(lanesOf([...events].reverse())).toEqual(lanesOf(events));
  });

  it("keeps lanes when an unrelated event is added", () => {
    const events = [
      event("trip", "2026-12-21", "2026-12-24"),
      event("fair", "2026-12-23", "2026-12-25"),
      at("call", "09:00", "10:00"),
    ];
    const before = lanesOf(events);
    const after = lanesOf([event("new", "2026-12-26", "2026-12-27"), ...events]);
    expect(after.map((lane) => lane.filter((id) => id !== "new"))).toEqual(before);
  });

  it("shows an evening past midnight on its first day only", () => {
    const party = event("party", "2026-12-27T23:00", "2026-12-28T01:00");
    expect(layoutWeekEvents([party], week, BERLIN).lanes[0]?.[0]).toMatchObject({
      column: 6,
      span: 1,
      endsAfter: false,
    });
    expect(lanesOf([party], ["2026-12-28", "2026-12-29"])).toEqual([]);
  });

  it("goes on behind a hidden weekend", () => {
    const events = [
      event("fair", "2026-12-25", "2026-12-28"),
      event("sunday", "2026-12-27", "2026-12-27"),
    ];
    const { lanes } = layoutWeekEvents(events, week.slice(0, 5), BERLIN);
    expect(lanes).toHaveLength(1);
    expect(lanes[0]).toMatchObject([{ column: 4, span: 1, startsBefore: false, endsAfter: true }]);
  });

  it("holds only long events when asked, for the row above the hours", () => {
    const events = [event("trip", DAY, DAY), at("call", "09:00", "10:00")];
    const { lanes } = layoutWeekEvents(events, week, BERLIN, { longOnly: true });
    expect(lanes.flat().map(({ event }) => event.id)).toEqual(["trip"]);
  });
});

describe("fitEventLanes", () => {
  const fit = (events: CalendarEvent[], max: number) => {
    const { lanes, hidden } = fitEventLanes(layoutWeekEvents(events, week, BERLIN), max);
    return {
      shown: lanes.flat().map(({ event }) => event.id),
      hidden: hidden.map((day) => day.map(({ id }) => id)),
    };
  };
  const three = ["09:00", "10:00", "11:00"].map((start) => at(start, start, "12:00"));

  it("shows all that fits, and needs no row for words then", () => {
    expect(fit(three, 3)).toEqual({
      shown: ["09:00", "10:00", "11:00"],
      hidden: week.map(() => []),
    });
    expect(fit(three, Number.POSITIVE_INFINITY).shown).toHaveLength(3);
  });

  it("says 2 more rather than show one and hide one behind it", () => {
    const { shown, hidden } = fit(three, 2);
    expect(shown).toEqual(["09:00"]);
    expect(hidden[3]).toEqual(["10:00", "11:00"]);
    expect(fit(three, 1)).toMatchObject({ shown: [] });
    expect(fit(three, 0).hidden[3]).toHaveLength(3);
  });

  it("hides a bar on all of its days", () => {
    const events = [
      event("trip", "2026-12-21", "2026-12-27"),
      event("fair", "2026-12-24", "2026-12-26"),
      event("visit", "2026-12-21", "2026-12-22"),
      at("call", "09:00", "10:00"),
    ];
    const { shown, hidden } = fit(events, 2);
    expect(shown).toEqual(["trip", "visit"]);
    expect(hidden).toEqual([[], [], [], ["fair", "call"], ["fair"], ["fair"], []]);
  });
});

it("lays out 2,000 events of a week quickly", () => {
  const pad = (value: number) => String(value).padStart(2, "0");
  const make = () =>
    Array.from({ length: 2000 }, (_, i) => {
      const [day, hour] = [week[i % 7], (i * 7) % 23];
      const minute = pad((i * 5) % 60);
      return event(`${i}`, `${day}T${pad(hour)}:${minute}:00Z`, `${day}T${pad(hour + 1)}:00:00Z`);
    });
  // Asking Intl takes the time. That is counted: 4,000 starts and ends have some 650 offsets to ask for.
  const asked = vi.spyOn(Intl.DateTimeFormat.prototype as { format: unknown }, "format", "get");
  for (const day of week) layoutDayEvents(make(), day, BERLIN);
  expect(asked.mock.calls.length).toBeLessThan(1000);
  asked.mockRestore();
  // 15 ms on a desktop. The best of some runs, with room for a slow machine that does much else.
  const times = Array.from({ length: 8 }, () => {
    const events = make();
    const start = performance.now();
    for (const day of week) layoutDayEvents(events, day, BERLIN);
    return performance.now() - start;
  });
  expect(Math.min(...times)).toBeLessThan(300);
});
