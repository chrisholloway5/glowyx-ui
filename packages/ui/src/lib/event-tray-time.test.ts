import { describe, expect, it } from "vitest";
import type { CalendarEvent } from "./event-layout.js";
import { freeStart, itemOfEvent, placeAt } from "./event-tray-time.js";

const timeZone = "Europe/Berlin";
const event = (start: string, end: string, more?: Partial<CalendarEvent>): CalendarEvent => ({
  ...{ id: `${start} ${end}`, title: "Taken", start, end },
  ...more,
});

describe("itemOfEvent", () => {
  it("keeps how long an event is, and what belongs to it", () => {
    const own = { resourceId: "room", tone: "info", data: { from: "a list" } } as const;
    expect(itemOfEvent(event("2026-12-24T14:00", "2026-12-24T15:30", own), timeZone)).toEqual({
      ...{ id: "2026-12-24T14:00 2026-12-24T15:30", title: "Taken", duration: 90 },
      ...own,
    });
  });

  it("counts whole days, and real minutes over a night in which the clocks change", () => {
    const durationOf = (start: string, end: string) =>
      itemOfEvent(event(start, end), timeZone).duration;
    expect(durationOf("2026-12-24", "2026-12-24")).toEqual({ days: 1 });
    expect(durationOf("2026-12-24", "2027-01-13")).toEqual({ days: 21 });
    expect(durationOf("2026-10-24T22:00", "2026-10-25T06:00")).toBe(9 * 60);
    expect(durationOf("2026-03-28T22:00", "2026-03-29T06:00")).toBe(7 * 60);
  });
});

describe("freeStart", () => {
  const options = { timeZone, now: Date.parse("2026-12-20T09:00:00Z"), step: 15 };
  const day = "2026-12-24";
  /** The time on the clocks of the calendar, in winter. */
  const free = (events: CalendarEvent[], duration?: number, now = options.now, step = 15) =>
    freeStart(events, day, { duration }, { ...options, now, step });

  it("begins at nine", () => {
    expect(free([])).toBe("2026-12-24T08:00:00Z");
    // Nine o'clock there, whatever the zone of the reader.
    expect(freeStart([], day, {}, { ...options, timeZone: "Asia/Tokyo" })).toBe(
      "2026-12-24T00:00:00Z",
    );
  });

  it("begins tomorrow when the last time of today is over", () => {
    expect(free([], 60, Date.parse("2026-12-24T22:44:00Z"))).toBe("2026-12-24T22:45:00Z");
    expect(free([], 60, Date.parse("2026-12-24T22:46:00Z"))).toBe("2026-12-25T08:00:00Z");
    const tomorrow = event("2026-12-25T09:00", "2026-12-25T10:00");
    expect(free([tomorrow], 60, Date.parse("2026-12-24T22:46:00Z"))).toBe("2026-12-25T09:00:00Z");
  });

  it("goes past what is there, also what goes on from the day before", () => {
    const events = [
      event("2026-12-24T10:20", "2026-12-24T11:10"),
      event("2026-12-23T20:00", "2026-12-24T09:30"),
      event("2026-12-24T09:30", "2026-12-24T10:20"),
      // Neither a whole day nor one that is over takes a time.
      event("2026-12-24", "2026-12-24"),
      event("2026-12-24T07:00", "2026-12-24T08:00"),
    ];
    expect(free(events, 30)).toBe("2026-12-24T10:15:00Z");
  });

  it("takes a gap only when the item fits in it", () => {
    const events = [
      event("2026-12-24T09:30", "2026-12-24T10:00"),
      event("2026-12-24T10:30", "2026-12-24T12:00"),
    ];
    expect(free(events, 30)).toBe("2026-12-24T08:00:00Z");
    expect(free(events, 45)).toBe("2026-12-24T11:00:00Z");
    // An item that says nothing is an hour long.
    expect(free(events)).toBe("2026-12-24T11:00:00Z");
  });

  it("offers nothing that is over today", () => {
    expect(free([], 30, Date.parse("2026-12-24T13:07:00Z"))).toBe("2026-12-24T13:15:00Z");
    expect(free([], 30, Date.parse("2026-12-24T13:15:40Z"))).toBe("2026-12-24T13:15:00Z");
    expect(free([], 30, Date.parse("2026-12-24T04:00:00Z"))).toBe("2026-12-24T08:00:00Z");
  });

  it("offers the first time on a day without room", () => {
    expect(free([event("2026-12-24T09:00", "2026-12-24T23:30")], 60)).toBe("2026-12-24T08:00:00Z");
    expect(free([], 2000)).toBe("2026-12-24T08:00:00Z");
  });

  it("can count in steps that don't divide the day", () => {
    expect(free([], 30, Date.parse("2026-12-24T22:20:00Z"), 25)).toBe("2026-12-24T22:20:00Z");
    expect(free([], 30, Date.parse("2026-12-24T22:55:00Z"), 25)).toBe("2026-12-25T08:00:00Z");
    expect(free([event("2026-12-24T09:00", "2026-12-24T09:50")], 30, options.now, 25)).toBe(
      "2026-12-24T09:00:00Z",
    );
  });
});

describe("placeAt", () => {
  it("adds the length of the item", () => {
    const item = { id: "a", title: "A", resourceId: "room" };
    expect(placeAt({ ...item, duration: 90 }, "2026-12-24T09:00:00Z")).toEqual({
      ...{ start: "2026-12-24T09:00:00Z", end: "2026-12-24T10:30:00Z", resourceId: "room" },
    });
    expect(placeAt(item, "2026-12-24T09:00:00Z").end).toBe("2026-12-24T10:00:00Z");
  });

  it("counts whole days with the first one", () => {
    const item = { id: "a", title: "A" };
    expect(placeAt({ ...item, duration: { days: 3 } }, "2026-12-30")).toEqual({
      ...{ start: "2026-12-30", end: "2027-01-01", resourceId: undefined },
    });
    expect(placeAt({ ...item, duration: { days: 0 } }, "2026-12-30").end).toBe("2026-12-30");
  });
});
