import { describe, expect, it } from "vitest";
import {
  drawEvent,
  type EventSlot,
  type EventSpot,
  firstSpot,
  moveEvent,
  placeItem,
  resizeEvent,
  spotOf,
  stepSpot,
  stretchEvent,
} from "./event-drag-math.js";
import type { CalendarEvent } from "./event-layout.js";

const rules = { snap: 15, zone: "Europe/Berlin" };
const event = (start: string, end: string, more?: Partial<CalendarEvent>): CalendarEvent => ({
  id: "a",
  title: "A",
  start,
  end,
  ...more,
});
const column = (date: string, more?: Partial<EventSlot>): EventSlot => ({
  date,
  startMinute: 0,
  endMinute: 1440,
  ...more,
});
const at = (date: string, minute: number, more?: Partial<EventSlot>): EventSpot => ({
  slot: column(date, more),
  minute,
});
const day = (date: string, more?: Partial<EventSlot>): EventSpot => ({
  slot: { date, ...more },
  minute: null,
});
const top = (date: string) => day(date, { allDay: true });

describe("moveEvent", () => {
  const lunch = event("2026-12-24T11:00:00Z", "2026-12-24T12:00:00Z");

  it("puts the start on the next line and keeps the form of the texts", () => {
    expect(moveEvent(lunch, at("2026-12-24", 730), at("2026-12-25", 798), rules)).toEqual({
      start: "2026-12-25T12:15:00Z",
      end: "2026-12-25T13:15:00Z",
    });
    const floating = event("2026-12-24T12:00", "2026-12-24T13:00");
    expect(moveEvent(floating, at("2026-12-24", 730), at("2026-12-24", 700), rules)).toEqual({
      start: "2026-12-24T11:30",
      end: "2026-12-24T12:30",
    });
  });

  it("changes nothing under a hand that shakes, and keeps an odd time on another day", () => {
    const odd = event("2026-12-24T10:07", "2026-12-24T10:37");
    expect(moveEvent(odd, at("2026-12-24", 610), at("2026-12-24", 614), rules)).toMatchObject({
      start: "2026-12-24T10:07",
    });
    expect(moveEvent(odd, at("2026-12-24", 610), at("2026-12-26", 614), rules)).toMatchObject({
      start: "2026-12-26T10:07",
      end: "2026-12-26T10:37",
    });
  });

  it("keeps its real length on the day the clocks go forward", () => {
    // At 02:00 it is 03:00. An hour from 01:30 on ends at 03:30.
    const early = event("2026-03-28T01:30", "2026-03-28T02:30");
    expect(moveEvent(early, day("2026-03-28"), day("2026-03-29"), rules)).toMatchObject({
      start: "2026-03-29T01:30",
      end: "2026-03-29T03:30",
    });
    // 02:30 doesn't exist there.
    const missing = event("2026-03-28T02:30", "2026-03-28T03:00");
    expect(moveEvent(missing, day("2026-03-28"), day("2026-03-29"), rules)).toMatchObject({
      start: "2026-03-29T03:30",
      end: "2026-03-29T04:00",
    });
  });

  it("stops at midnight when it is taken by its lower half", () => {
    const early = event("2026-12-24T01:00", "2026-12-24T03:00");
    expect(moveEvent(early, at("2026-12-24", 170), at("2026-12-24", 20), rules).start).toBe(
      "2026-12-24T00:00",
    );
  });

  it("moves the whole of one that began the day before, by its second piece", () => {
    const night = event("2026-12-23T23:00", "2026-12-24T01:00");
    expect(moveEvent(night, at("2026-12-24", 30), at("2026-12-25", 60), rules)).toMatchObject({
      start: "2026-12-24T23:30",
      end: "2026-12-25T01:30",
    });
  });

  it("becomes all-day above the hours, and an hour long below them", () => {
    expect(moveEvent(lunch, at("2026-12-24", 730), top("2026-12-25"), rules)).toMatchObject({
      start: "2026-12-25",
      end: "2026-12-25",
    });
    const holiday = event("2026-12-24", "2026-12-26");
    expect(moveEvent(holiday, top("2026-12-24"), at("2026-12-25", 610), rules)).toMatchObject({
      start: "2026-12-25T09:00:00Z",
      end: "2026-12-25T10:00:00Z",
    });
    expect(moveEvent(holiday, top("2026-12-25"), top("2026-12-26"), rules)).toMatchObject({
      start: "2026-12-25",
      end: "2026-12-27",
    });
  });

  it("goes to the person of the slot", () => {
    const own = { ...lunch, resourceId: "ana" };
    const spot = at("2026-12-24", 730, { resourceId: "ben" });
    expect(moveEvent(own, at("2026-12-24", 730), spot, rules)).toEqual({
      start: lunch.start,
      end: lunch.end,
      resourceId: "ben",
    });
    expect(moveEvent(own, day("2026-12-24"), day("2026-12-25"), rules).resourceId).toBe("ana");
  });
});

describe("resizeEvent", () => {
  const lunch = event("2026-12-24T12:00", "2026-12-24T13:00");

  it("moves one end and leaves the other as it is written", () => {
    expect(resizeEvent(lunch, "end", at("2026-12-24", 830), rules)).toMatchObject({
      start: "2026-12-24T12:00",
      end: "2026-12-24T13:45",
    });
    expect(resizeEvent(lunch, "end", at("2026-12-24", 1440), rules)?.end).toBe("2026-12-25T00:00");
  });

  it("stops one step from the other end", () => {
    expect(resizeEvent(lunch, "end", at("2026-12-24", 60), rules)?.end).toBe("2026-12-24T12:15");
    expect(resizeEvent(lunch, "start", at("2026-12-24", 1000), rules)?.start).toBe(
      "2026-12-24T12:45",
    );
    const holiday = event("2026-12-24", "2026-12-26");
    expect(resizeEvent(holiday, "end", day("2026-12-20"), rules)?.end).toBe("2026-12-24");
    expect(resizeEvent(holiday, "start", day("2026-12-30"), rules)?.start).toBe("2026-12-26");
  });

  it("keeps the time of the end when it goes to another day", () => {
    expect(resizeEvent(lunch, "end", day("2026-12-26"), rules)?.end).toBe("2026-12-26T13:00");
  });

  it("has no answer above the hours for one with a time", () => {
    expect(resizeEvent(lunch, "end", top("2026-12-25"), rules)).toBeNull();
  });
});

describe("drawEvent", () => {
  it("takes the steps it touches, in either direction, and at least one", () => {
    const drawn = { start: "2026-12-24T09:00:00Z", end: "2026-12-24T09:45:00Z" };
    expect(drawEvent(at("2026-12-24", 602), at("2026-12-24", 640), rules)).toMatchObject(drawn);
    expect(drawEvent(at("2026-12-24", 640), at("2026-12-24", 602), rules)).toMatchObject(drawn);
    expect(drawEvent(at("2026-12-24", 600), at("2026-12-24", 600), rules)?.end).toBe(
      "2026-12-24T09:15:00Z",
    );
  });

  it("stays in its column, and runs along a row", () => {
    expect(drawEvent(at("2026-12-24", 600), at("2026-12-25", 660), rules)?.end).toBe(
      "2026-12-24T10:00:00Z",
    );
    const row = { orientation: "horizontal" } as const;
    expect(drawEvent(at("2026-12-24", 600, row), at("2026-12-25", 660, row), rules)?.end).toBe(
      "2026-12-25T10:00:00Z",
    );
  });

  it("draws whole days from days", () => {
    expect(drawEvent(day("2026-12-26"), day("2026-12-24"), rules)).toMatchObject({
      start: "2026-12-24",
      end: "2026-12-26",
    });
  });
});

describe("placeItem", () => {
  it("has the item's length at the line above the pointer", () => {
    const item = { id: "t", title: "T", duration: 90 };
    expect(placeItem(item, at("2026-12-24", 614), rules)).toMatchObject({
      start: "2026-12-24T09:00:00Z",
      end: "2026-12-24T10:30:00Z",
    });
    expect(placeItem(item, day("2026-12-24"), rules)?.start).toBe("2026-12-24T08:00:00Z");
  });

  it("puts whole days on days only", () => {
    const item = { id: "t", title: "T", duration: { days: 2 } };
    expect(placeItem(item, day("2026-12-24"), rules)?.end).toBe("2026-12-25");
    expect(placeItem(item, at("2026-12-24", 600), rules)).toBeNull();
  });
});

describe("stepSpot", () => {
  const week = ["2026-12-24", "2026-12-25"].flatMap((date) => [
    { date, allDay: true },
    column(date, { startMinute: 480, endMinute: 780 }),
    column(date, { startMinute: 780, endMinute: 1080 }),
  ]);
  const step = (minute: number, key: Parameters<typeof stepSpot>[2], date = "2026-12-24") => {
    const next = stepSpot(week, at(date, minute), key, 15);
    return next && `${next.slot.date} ${next.minute}`;
  };

  it("goes from line to line, from slot to slot and from column to column", () => {
    expect(step(607, "down")).toBe("2026-12-24 615");
    expect(step(607, "up")).toBe("2026-12-24 600");
    expect(stepSpot(week, at("2026-12-24", 765), "down", 15)?.slot.startMinute).toBe(780);
    expect(step(600, "forward")).toBe("2026-12-25 600");
    expect(step(600, "forward", "2026-12-25")).toBeNull();
  });

  it("stops at the last line, and goes above the hours and back", () => {
    expect(step(1065, "down")).toBeNull();
    expect(step(480, "up")).toBe("2026-12-24 null");
    expect(stepSpot(week, top("2026-12-24"), "down", 15)?.minute).toBe(540);
  });

  it("goes by days and weeks in a month", () => {
    const month = Array.from({ length: 14 }, (_, i) => ({ date: `2026-12-${10 + i}` }));
    const go = (key: Parameters<typeof stepSpot>[2], date: string) =>
      stepSpot(month, day(date), key, 15)?.slot.date;
    expect(go("down", "2026-12-12")).toBe("2026-12-19");
    expect(go("back", "2026-12-12")).toBe("2026-12-11");
    expect(go("up", "2026-12-12")).toBeUndefined();
  });

  it("goes by people up and down, and sideways when there is one day", () => {
    const slots = ["ana", "ben"].flatMap((resourceId) =>
      ["2026-12-24", "2026-12-25"].map((date) => ({ date, resourceId })),
    );
    const from = day("2026-12-24", { resourceId: "ana" });
    expect(stepSpot(slots, from, "down", 15)?.slot).toEqual({
      date: "2026-12-24",
      resourceId: "ben",
    });
    const one = slots.filter(({ date }) => date === "2026-12-24");
    expect(stepSpot(one, from, "forward", 15)?.slot.resourceId).toBe("ben");
    expect(stepSpot(one, from, "down", 15)).toBeNull();
  });

  it("runs sideways along a row of hours", () => {
    const row = [column("2026-12-24", { orientation: "horizontal" })];
    const from = at("2026-12-24", 600, { orientation: "horizontal" });
    expect(stepSpot(row, from, "forward", 15)?.minute).toBe(615);
    expect(stepSpot(row, from, "down", 15)).toBeNull();
  });
});

describe("spotOf and firstSpot", () => {
  it("finds where an event begins, or the first that is shown of it", () => {
    const slots = [column("2026-12-24"), { date: "2026-12-24", allDay: true }];
    const lunch = event("2026-12-24T12:00", "2026-12-24T13:00");
    expect(spotOf(slots, lunch, "UTC")?.minute).toBe(720);
    expect(spotOf(slots, event("2026-12-20", "2026-12-26"), "UTC")?.slot.allDay).toBe(true);
    expect(spotOf(slots, event("2026-12-26", "2026-12-26"), "UTC")).toBeNull();
  });

  it("brings an item in on today at nine, or on the first day", () => {
    const slots = [column("2026-12-24"), column("2026-12-25")];
    const item = { id: "t", title: "T" };
    expect(firstSpot(slots, item, "2026-12-25", 15)).toEqual(at("2026-12-25", 540));
    expect(firstSpot(slots, item, "2027-01-01", 15)?.slot.date).toBe("2026-12-24");
    expect(firstSpot(slots, { ...item, duration: { days: 1 } }, "2026-12-25", 15)).toBeNull();
  });
});

describe("stretchEvent", () => {
  it("goes by a line, and stops at the start and at the last hour", () => {
    const slots = [column("2026-12-24", { endMinute: 840 })];
    const lunch = event("2026-12-24T13:00", "2026-12-24T13:45");
    const spot = at("2026-12-24", 780);
    expect(stretchEvent(slots, lunch, spot, "down", rules)?.end).toBe("2026-12-24T14:00");
    expect(
      stretchEvent(slots, { ...lunch, end: "2026-12-24T14:00" }, spot, "down", rules),
    ).toBeNull();
    expect(
      stretchEvent(slots, { ...lunch, end: "2026-12-24T13:15" }, spot, "up", rules),
    ).toBeNull();
  });

  it("goes by a day where there are no hours", () => {
    const slots = [{ date: "2026-12-24" }, { date: "2026-12-25" }];
    const holiday = event("2026-12-24", "2026-12-24");
    const next = stretchEvent(slots, holiday, day("2026-12-24"), "forward", rules);
    expect(next?.end).toBe("2026-12-25");
    expect(stretchEvent(slots, holiday, day("2026-12-24"), "back", rules)).toBeNull();
  });
});
