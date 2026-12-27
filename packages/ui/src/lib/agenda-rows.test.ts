import { afterEach, describe, expect, it, vi } from "vitest";
import { type AgendaOptions, agendaDays, agendaWeeks } from "./agenda-rows.js";
import type { CalendarEvent } from "./event-layout.js";

const event = (id: string, start: string, end: string, more: Partial<CalendarEvent> = {}) => ({
  ...{ id, title: id, start, end },
  ...more,
});
const berlin = "Europe/Berlin";
const list = (events: readonly CalendarEvent[], options: Partial<AgendaOptions> = {}) =>
  agendaDays(events, {
    ...{ start: "2026-12-21", end: "2026-12-27", timeZone: berlin, today: null, now: null },
    ...options,
  });
/** "2026-12-24: trip 1/4, lunch" for each day. */
const read = (days: ReturnType<typeof list>) =>
  days.map(
    ({ date, rows }) =>
      `${date}: ${rows.map(({ event, day, days }) => (days > 1 ? `${event.id} ${day}/${days}` : event.id)).join(", ")}`,
  );

afterEach(() => vi.restoreAllMocks());

describe("agendaDays", () => {
  it("puts events under their days in the order to read them, and leaves out empty days", () => {
    const days = list([
      event("late", "2026-12-24T18:00", "2026-12-24T19:00"),
      event("early", "2026-12-24T09:00", "2026-12-24T10:00"),
      event("closed", "2026-12-24", "2026-12-24"),
      event("other", "2026-12-26T09:00", "2026-12-26T10:00"),
      event("before", "2026-12-20T09:00", "2026-12-20T10:00"),
      event("after", "2026-12-28", "2026-12-28"),
    ]);
    expect(read(days)).toEqual(["2026-12-24: closed, early, late", "2026-12-26: other"]);
    expect(list([])).toEqual([]);
  });

  it("puts a long event under each of its days, or once", () => {
    const events = [
      event("trip", "2026-12-23", "2026-12-26"),
      event("talks", "2026-12-24T18:00", "2026-12-26T12:00"),
    ];
    expect(read(list(events))).toEqual([
      "2026-12-23: trip 1/4",
      "2026-12-24: trip 2/4, talks 1/3",
      "2026-12-25: trip 3/4, talks 2/3",
      "2026-12-26: trip 4/4, talks 3/3",
    ]);
    const once = list(events, { repeatLong: false });
    expect(once.map(({ date, rows }) => [date, rows.length])).toEqual([
      ["2026-12-23", 1],
      ["2026-12-24", 1],
    ]);
    expect(once[0]?.rows[0]).toMatchObject({ isWhole: true, day: 1, days: 4 });
    // One day is no span.
    const single = list([event("closed", "2026-12-24", "2026-12-24")], { repeatLong: false });
    expect(single[0]?.rows[0]?.isWhole).toBe(false);
  });

  it("begins with what began before, for three weeks or since the evening", () => {
    const days = list([
      event("breakfast", "2026-12-21T08:00", "2026-12-21T09:00"),
      event("night", "2026-12-20T21:00", "2026-12-21T02:45"),
      event("works", "2026-12-14", "2027-01-03"),
      event("over", "2026-12-20T21:00", "2026-12-21T00:00"),
    ]);
    expect(read(days.slice(0, 2))).toEqual([
      "2026-12-21: works 8/21, night, breakfast",
      "2026-12-22: works 9/21",
    ]);
    expect(days).toHaveLength(7);
    expect(days.at(-1)?.rows[0]).toMatchObject({ day: 14, days: 21, isSince: false });
    expect(days[0]?.rows.map(({ isSince }) => isSince)).toEqual([true, true, false]);
    // Once is on the first day of the list then.
    const once = list([event("works", "2026-12-14", "2027-01-03")], { repeatLong: false });
    expect(read(once)).toEqual(["2026-12-21: works 8/21"]);
  });

  it("puts one over midnight under the day it begins on alone", () => {
    const night = event("night", "2026-12-24T21:00", "2026-12-25T02:45");
    expect(read(list([night]))).toEqual(["2026-12-24: night"]);
  });

  it("always has today, and every day when it is asked to", () => {
    const events = [event("lunch", "2026-12-23T12:00", "2026-12-23T13:00")];
    expect(read(list(events, { today: "2026-12-26" }))).toEqual([
      "2026-12-23: lunch",
      "2026-12-26: ",
    ]);
    expect(read(list([], { today: "2026-12-26" }))).toEqual(["2026-12-26: "]);
    expect(list([], { today: "2026-12-28" })).toEqual([]);
    const all = list(events, { showEmptyDays: true });
    expect(all).toHaveLength(7);
    expect(all.at(-1)).toEqual({ date: "2026-12-27", rows: [], line: null });
  });

  it("puts moments under the day they have in the zone, and leaves days where they are", () => {
    const events = [
      event("call", "2026-12-24T23:30:00Z", "2026-12-25T00:30:00Z"),
      event("lunch", "2026-12-24T12:00", "2026-12-24T13:00"),
      event("closed", "2026-12-24", "2026-12-24"),
    ];
    expect(read(list(events))).toEqual(["2026-12-24: closed, lunch", "2026-12-25: call"]);
    expect(read(list(events, { timeZone: "America/New_York" }))).toEqual([
      "2026-12-24: closed, lunch, call",
    ]);
    expect(read(list(events, { timeZone: "Pacific/Kiritimati" }))).toEqual([
      "2026-12-24: closed, lunch",
      "2026-12-25: call",
    ]);
  });

  it("takes a day of 23 or 25 hours for one day", () => {
    const march = { start: "2026-03-28", end: "2026-03-30" };
    const short = event("short", "2026-03-28T23:00:00Z", "2026-03-29T22:00:00Z");
    expect(read(list([short], march))).toEqual(["2026-03-29: short"]);
    const october = { start: "2026-10-24", end: "2026-10-26" };
    const long = event("long", "2026-10-24T22:00:00Z", "2026-10-25T23:00:00Z");
    expect(read(list([long], october))).toEqual(["2026-10-25: long"]);
  });

  it("knows what is over, goes on and comes, and where the line stands between them", () => {
    const events = [
      event("holidays", "2026-12-23", "2026-12-26"),
      event("one", "2026-12-24T09:00", "2026-12-24T10:00"),
      event("two", "2026-12-24T11:00", "2026-12-24T12:00"),
      event("three", "2026-12-24T14:00", "2026-12-24T15:00"),
      event("before", "2026-12-23T09:00", "2026-12-23T10:00"),
      event("next", "2026-12-25T09:00", "2026-12-25T10:00"),
    ];
    const at = (now: string, today = now.slice(0, 10)) =>
      list(events, { today, now: Date.parse(now) });
    const states = (days: ReturnType<typeof list>) =>
      days.map(({ rows, line }) => [...rows.map(({ state }) => state), line]);
    expect(states(at("2026-12-24T10:30:00Z"))).toEqual([
      ["over", "over", null],
      ["now", "over", "now", "next", 3],
      ["next", "next", null],
      ["next", null],
    ]);
    // Nothing of the day has begun: there is no past to part from.
    expect(states(at("2026-12-24T07:00:00Z"))[1]).toEqual(["now", "next", "next", "next", null]);
    // Its last minute is over with the next one, and the line is the day's end.
    expect(states(at("2026-12-24T14:00:00Z"))[1]).toEqual(["now", "over", "over", "over", 4]);
    // Nobody knows yet what time it is.
    expect(states(list(events))[1]).toEqual([null, null, null, null, null]);
  });

  it("is right in the hour that comes twice, and for a night that isn't over", () => {
    const october = { start: "2026-10-24", end: "2026-10-26", today: "2026-10-25" };
    const events = [
      event("first", "2026-10-25T00:00:00Z", "2026-10-25T00:30:00Z"),
      event("second", "2026-10-25T01:20:00Z", "2026-10-25T01:40:00Z"),
      event("night", "2026-10-24T21:00", "2026-10-25T06:00"),
    ];
    // 02:15 for the second time. The first one ended at 02:30, an hour and more ago... on the wall it didn't.
    const days = list(events, { ...october, now: Date.parse("2026-10-25T01:15:00Z") });
    expect(days.map(({ rows }) => rows.map(({ event, state }) => [event.id, state]))).toEqual([
      [["night", "now"]],
      [
        ["first", "over"],
        ["second", "next"],
      ],
    ]);
  });

  it("has only the next few with a limit, and each event once", () => {
    const events = [
      event("over", "2026-12-24T09:00", "2026-12-24T10:00"),
      event("trip", "2026-12-20", "2026-12-27"),
      ...["a", "b", "c", "d"].map((id, i) =>
        event(
          id,
          `2026-12-${25 + Math.floor(i / 2)}T09:00`,
          `2026-12-${25 + Math.floor(i / 2)}T10:00`,
        ),
      ),
    ];
    const now = { today: "2026-12-24", now: Date.parse("2026-12-24T12:00:00Z") };
    expect(
      read(list(events, { ...now, limit: 4, start: "2026-12-24", end: "2026-12-31" })),
    ).toEqual(["2026-12-24: trip 5/8", "2026-12-25: a, b", "2026-12-26: c"]);
    // Today is there though all of it is over.
    expect(read(list(events.slice(0, 1), { ...now, limit: 4 }))).toEqual(["2026-12-24: "]);
    for (const limit of [0, -2, Number.NaN]) {
      expect(read(list(events, { ...now, limit }))).toEqual(["2026-12-24: "]);
    }
    // Repeated when somebody wants that.
    expect(read(list(events, { ...now, limit: 3, repeatLong: true, start: "2026-12-24" }))).toEqual(
      ["2026-12-24: trip 5/8", "2026-12-25: trip 6/8, a"],
    );
  });

  it("leaves out what can't be read, and says so once", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const events = [
      event("agenda-bad", "soon", "later"),
      event("agenda-mixed", "2026-12-24", "2026-12-24T12:00"),
      event("fine", "2026-12-24", "2026-12-24"),
    ];
    expect(read(list(events))).toEqual(["2026-12-24: fine"]);
    list(events);
    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn.mock.calls[0]?.[0]).toMatch(/"agenda-bad" is left out/);
    expect(() => list([], { timeZone: "Mars/Olympus" })).toThrow();
  });
});

describe("agendaWeeks", () => {
  it("puts days together by the week they are in, wherever that begins", () => {
    const events = ["24", "26", "27", "28"].map((day) =>
      event(day, `2026-12-${day}`, `2026-12-${day}`),
    );
    const days = list(events, { end: "2026-12-31" });
    const read = (weekStartsOn: 0 | 1 | 6) =>
      agendaWeeks(days, weekStartsOn).map(({ start, end, days }) => [
        start,
        end,
        days.map(({ date }) => date.slice(8)).join(),
      ]);
    expect(read(1)).toEqual([
      ["2026-12-21", "2026-12-27", "24,26,27"],
      ["2026-12-28", "2027-01-03", "28"],
    ]);
    expect(read(0)).toEqual([
      ["2026-12-20", "2026-12-26", "24,26"],
      ["2026-12-27", "2027-01-02", "27,28"],
    ]);
    expect(read(6)).toEqual([
      ["2026-12-19", "2026-12-25", "24"],
      ["2026-12-26", "2027-01-01", "26,27,28"],
    ]);
    expect(agendaWeeks([], 1)).toEqual([]);
  });
});
