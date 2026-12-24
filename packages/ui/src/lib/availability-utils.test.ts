import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type AvailableSpansOptions,
  availableSpans,
  commonTimes,
  groupEqualDays,
  openingState,
  type WeeklyHours,
} from "./availability-utils.js";
import { toInstant, toWallTime } from "./time-zone.js";

const BERLIN = "Europe/Berlin";
const span = (start: string, end: string) => ({ start, end });
const office = [span("09:00", "17:00")];
/** Weekdays 9 to 5, and Saturday night. */
const hours: WeeklyHours = {
  timeZone: BERLIN,
  week: { 1: office, 2: office, 3: office, 4: office, 5: office, 6: [span("18:00", "02:00")] },
};
const berlin = (wall: string) => toInstant(wall, BERLIN);
const wall = (moment: string | null) => moment && toWallTime(moment, BERLIN);

/** The state with its change on the clocks of the place. */
const state = (at: string, own: Partial<WeeklyHours> = {}, soon?: number) => {
  const { open, closesSoon, changesAt } = openingState({ ...hours, ...own }, berlin(at), { soon });
  return [open ? (closesSoon ? "closes soon" : "open") : "closed", wall(changesAt)];
};
/** The free time of a range as "09:00-10:00" in Berlin. */
const free = (
  start: string,
  end: string,
  options?: AvailableSpansOptions,
  own?: Partial<WeeklyHours>,
) =>
  availableSpans({ ...hours, ...own }, { start, end }, options).map(
    ({ start, end }) => `${wall(start)?.slice(11)}-${wall(end)?.slice(11)}`,
  );

afterEach(() => {
  vi.unstubAllGlobals();
});

it("runs on a server, where there is no window", () => {
  for (const name of ["window", "document", "navigator"]) vi.stubGlobal(name, undefined);
  expect(state("2026-12-21T12:00")).toEqual(["open", "2026-12-21T17:00"]);
});

describe("openingState", () => {
  it("opens at the start and is closed at the end", () => {
    expect(state("2026-12-21T08:59")).toEqual(["closed", "2026-12-21T09:00"]);
    expect(state("2026-12-21T09:00")).toEqual(["open", "2026-12-21T17:00"]);
    expect(state("2026-12-21T16:30")).toEqual(["closes soon", "2026-12-21T17:00"]);
    expect(state("2026-12-21T16:30", {}, 15)[0]).toBe("open");
    expect(state("2026-12-21T17:00")).toEqual(["closed", "2026-12-22T09:00"]);
  });

  it("is open at 1:00 after a night that ends at 2:00", () => {
    expect(state("2026-12-27T01:00")).toEqual(["open", "2026-12-27T02:00"]);
    expect(state("2026-12-27T02:00")).toEqual(["closed", "2026-12-28T09:00"]);
    // Also when the new day has hours of its own.
    const overrides = [{ date: "2026-12-27", spans: [] }];
    expect(state("2026-12-27T01:00", { overrides })).toEqual(["open", "2026-12-27T02:00"]);
  });

  it("asks the place's clock and not the reader's", () => {
    const tokyo = { ...hours, timeZone: "Asia/Tokyo" };
    expect(openingState(tokyo, "2026-12-21T00:30:00Z")).toMatchObject({ open: true });
    expect(openingState(tokyo, "2026-12-21T12:00:00Z")).toMatchObject({ open: false });
  });

  it("lets an override win over the week, and hands it on", () => {
    const eve = { date: "2026-12-24", spans: [span("09:00", "14:00")], label: "Holiday hours" };
    const closed = { date: "2026-12-25", spans: [] };
    const overrides = [{ date: "2026-12-24", spans: [] }, eve, closed];
    expect(state("2026-12-24T13:00", { overrides })).toEqual(["open", "2026-12-24T14:00"]);
    expect(state("2026-12-24T15:00", { overrides })).toEqual(["closed", "2026-12-26T18:00"]);
    const own = { ...hours, overrides };
    expect(openingState(own, berlin("2026-12-24T20:00")).override).toBe(eve);
    expect(openingState(own, berlin("2026-12-23T20:00"))).not.toHaveProperty("override");
  });

  it("knows no change for a place that never opens or never closes", () => {
    expect(state("2026-12-21T12:00", { week: {} })).toEqual(["closed", null]);
    const always = [0, 1, 2, 3, 4, 5, 6].map((day) => [day, [span("00:00", "00:00")]]);
    expect(state("2026-12-21T12:00", { week: Object.fromEntries(always) })).toEqual(["open", null]);
    // Closed over the holidays: open again after 13 days, and after 15.
    const until = (last: number) => ({
      overrides: Array.from({ length: last }, (_, i) => ({
        date: `2026-06-${String(i + 1).padStart(2, "0")}`,
        spans: [],
      })),
    });
    expect(state("2026-06-01T12:00", until(14))).toEqual(["closed", "2026-06-15T09:00"]);
    expect(state("2026-06-01T12:00", until(15))).toEqual(["closed", null]);
  });

  it("runs from one span into the next that touches it", () => {
    const week = { 1: [span("18:00", "00:00")], 2: [span("00:00", "03:00")] };
    expect(state("2026-12-21T20:00", { week })).toEqual(["open", "2026-12-22T03:00"]);
    expect(state("2026-12-21T20:00", { week: { 1: [span("09:00", "09:00")] } })[0]).toBe("closed");
  });
});

describe("availableSpans", () => {
  it("gives the hours of each day in the range", () => {
    expect(free("2026-12-25", "2026-12-28")).toEqual([
      "09:00-17:00",
      // The night, which belongs to two days.
      "18:00-02:00",
      "09:00-17:00",
    ]);
    expect(free("2026-12-26", "2026-12-26")).toEqual(["18:00-00:00"]);
    expect(free("2026-12-27", "2026-12-27")).toEqual(["00:00-02:00"]);
    expect(free("2026-12-28", "2026-12-21")).toEqual([]);
  });

  it("gives 9:00 on both sides of a change of the clocks", () => {
    const found = availableSpans(hours, { start: "2026-03-27", end: "2026-03-30" });
    expect(found.map(({ start }) => start)).toEqual([
      "2026-03-27T08:00:00.000Z",
      "2026-03-28T17:00:00.000Z",
      "2026-03-30T07:00:00.000Z",
    ]);
    // The night of the change lasts an hour less.
    expect(found[1]?.end).toBe("2026-03-29T01:00:00.000Z");
    const night = { week: { 0: [span("01:00", "04:00")] } };
    expect(free("2026-03-29", "2026-03-29", { duration: 60 }, night)).toEqual([
      "01:00-03:00",
      "03:00-04:00",
    ]);
    // 02:30 doesn't exist: it opens when the clocks jump. The other span is gone.
    const missing = { week: { 0: [span("02:30", "04:00"), span("02:00", "03:00")] } };
    expect(free("2026-03-29", "2026-03-29", {}, missing)).toEqual(["03:00-04:00"]);
  });

  it("takes busy spans and the notice out", () => {
    const busy = [
      { start: berlin("2026-12-21T10:15"), end: berlin("2026-12-21T10:45") },
      { start: berlin("2026-12-21T10:30"), end: berlin("2026-12-21T12:00") },
    ];
    expect(free("2026-12-21", "2026-12-21", { busy })).toEqual(["09:00-10:15", "12:00-17:00"]);
    const now = berlin("2026-12-21T12:40");
    expect(free("2026-12-21", "2026-12-21", { busy, now, notice: 120 })).toEqual(["14:40-17:00"]);
    const away = [{ start: "2026-12-21", end: "2026-12-22" }];
    expect(free("2026-12-21", "2026-12-23", { busy: away })).toEqual(["09:00-17:00"]);
    expect(() => free("2026-12-21", "2026-12-21", { notice: 60 })).toThrow("needs `now`");
  });

  it("cuts pieces that start at the same times whatever is taken", () => {
    const busy = [{ start: berlin("2026-12-21T10:15"), end: berlin("2026-12-21T10:45") }];
    const now = berlin("2026-12-21T09:10");
    const week = { 1: [span("09:00", "13:00")] };
    expect(
      free("2026-12-21", "2026-12-21", { busy, now, duration: 60, step: 30 }, { week }),
    ).toEqual(["11:00-12:00", "11:30-12:30", "12:00-13:00"]);
    expect(free("2026-12-21", "2026-12-21", { duration: 90 }, { week })).toEqual([
      "09:00-10:30",
      "10:30-12:00",
    ]);
  });

  it("counts a piece to the day it starts on, also past midnight", () => {
    const options = { duration: 60 };
    expect(free("2026-12-26", "2026-12-26", options).at(-1)).toBe("23:00-00:00");
    expect(free("2026-12-26", "2026-12-26", { duration: 60, step: 30 }).at(-1)).toBe("23:30-00:30");
    expect(free("2026-12-27", "2026-12-27", options)).toEqual(["00:00-01:00", "01:00-02:00"]);
  });

  it("takes moments for a day of the reader's own", () => {
    // Thursday in New York, seen from Berlin's hours.
    const range = { start: "2026-12-24T05:00:00Z", end: "2026-12-25T05:00:00Z" };
    expect(availableSpans(hours, range)).toEqual([
      { start: "2026-12-24T08:00:00.000Z", end: "2026-12-24T16:00:00.000Z" },
    ]);
  });
});

describe("groupEqualDays", () => {
  const days = (week: WeeklyHours["week"], first?: number) =>
    groupEqualDays(week, first).map(({ days, spans }) => [days.join(""), spans.length]);

  it("joins days in a row with the same hours", () => {
    expect(days(hours.week)).toEqual([
      ["12345", 1],
      ["6", 1],
      ["0", 0],
    ]);
    expect(days(hours.week, 0)).toEqual([
      ["0", 0],
      ["12345", 1],
      ["6", 1],
    ]);
    expect(days({ ...hours.week, 3: [] })).toHaveLength(5);
    expect(days({})).toEqual([["1234560", 0]]);
  });

  it("sees that hours typed in another order are the same", () => {
    const [morning, evening] = [span("09:00", "12:00"), span("15:00", "19:00")];
    const [first] = groupEqualDays({ 1: [evening, morning], 2: [morning, evening] });
    expect(first).toEqual({ days: [1, 2], spans: [morning, evening] });
  });
});

describe("commonTimes", () => {
  const slots = (day: number, ...times: string[]) => times.map((time) => `${day}T${time}`);

  it("finds the longest span that suits most people", () => {
    const found = commonTimes(
      [
        { id: "ada", slots: slots(1, "09:00", "09:30", "10:00", "14:00") },
        { id: "ben", slots: slots(1, "09:30", "10:00", "10:30", "14:00") },
        { id: "eve", slots: slots(1, "09:00", "09:30", "10:00") },
        { id: "finn", slots: [] },
        { id: "gil", slots: null },
      ],
      30,
    );
    expect(found.slice(0, 3)).toEqual([
      { start: "1T09:30", end: "1T10:30", ids: ["ada", "ben", "eve"], answered: 4 },
      { start: "1T09:00", end: "1T10:30", ids: ["ada", "eve"], answered: 4 },
      { start: "1T14:00", end: "1T14:30", ids: ["ada", "ben"], answered: 4 },
    ]);
    // And Ben alone, who stays longer.
    expect(found[3]).toMatchObject({ start: "1T09:30", end: "1T11:00", ids: ["ben"] });
    expect(found).toHaveLength(4);
  });

  it("takes moments, whatever zone they are written in", () => {
    const found = commonTimes(
      [
        { id: "ada", slots: ["2026-12-24T09:00:00Z", "2026-12-24T09:30:00Z"] },
        { id: "ben", slots: ["2026-12-24T10:30:00+01:00"] },
      ],
      30,
    );
    expect(found[0]).toEqual({
      start: "2026-12-24T09:30:00.000Z",
      end: "2026-12-24T10:00:00.000Z",
      ids: ["ada", "ben"],
      answered: 2,
    });
  });

  it("ends the last slot of a Saturday on Sunday, and finds nothing in nothing", () => {
    expect(commonTimes([{ id: "ada", slots: ["6T23:30"] }], 30)[0]?.end).toBe("0T00:00");
    expect(commonTimes([{ id: "ada", slots: [] }], 30)).toEqual([]);
    expect(() => commonTimes([], 0)).toThrow(RangeError);
  });
});
