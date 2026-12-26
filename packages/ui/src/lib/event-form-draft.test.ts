import { describe, expect, it } from "vitest";
import {
  draftOf,
  type EventDraft,
  type EventFormAround,
  type EventFormEvent,
  isBackwards,
  type RepeatScope,
  resultOf,
  scopesOf,
  withAllDay,
  withStart,
} from "./event-form-draft.js";

const place: EventFormAround = { timeZone: "Europe/Berlin", zoned: true };
const draft = (event: EventFormEvent) => draftOf(event, place, 60);
/** Opens an event, changes it and saves it. */
const save = (
  event: EventFormEvent,
  change: (draft: EventDraft) => EventDraft = (same) => same,
  scope: RepeatScope | null = null,
) => resultOf(event, change(draft(event)), scope, place);

const meeting = {
  id: "a",
  title: "Meeting",
  start: "2026-12-24T13:00:00Z",
  end: "2026-12-24T14:30:00Z",
};
const yoga = { id: "y", title: "Yoga", start: "2027-01-14T18:00", end: "2027-01-14T19:00" };
const series = { ...yoga, seriesStart: "2026-12-24T18:00", rule: "FREQ=WEEKLY;BYDAY=TH;COUNT=10" };

describe("an Event Form's draft", () => {
  it("reads all three forms of an event by its own clock", () => {
    expect(draft(meeting)).toMatchObject({
      allDay: false,
      zoned: true,
      start: { day: "2026-12-24", time: "14:00" },
      end: { day: "2026-12-24", time: "15:30" },
    });
    expect(draft({ ...meeting, timeZone: "Asia/Tokyo" }).start.time).toBe("22:00");
    expect(draft(yoga)).toMatchObject({ zoned: false, start: { time: "18:00" } });
    expect(draft({ start: "2026-12-24", end: "2026-12-26" })).toMatchObject({
      allDay: true,
      end: { day: "2026-12-26" },
    });
  });

  it("gives a new event its usual length", () => {
    expect(draftOf({ start: "2026-12-24T23:30" }, place, 60).end).toEqual({
      day: "2026-12-25",
      time: "00:30",
    });
  });

  it("gives back what nobody has touched", () => {
    for (const event of [
      meeting,
      yoga,
      { id: "d", title: "Fair", start: "2026-12-24", end: "2026-12-26" },
    ]) {
      expect(save(event).event).toEqual({ ...event, rule: null });
    }
    // 02:30 comes twice on this day, and this is the second one.
    const night = {
      id: "n",
      title: "Night",
      start: "2026-10-25T01:30:00Z",
      end: "2026-10-25T03:00:00Z",
    };
    expect(save(night).event.start).toBe(night.start);
  });

  it("moves the end with the start", () => {
    const moved = withStart(draft(meeting), { day: "2026-12-25", time: "23:00" });
    expect(moved.end).toEqual({ day: "2026-12-26", time: "00:30" });
    expect(isBackwards(moved)).toBe(false);
    expect(isBackwards({ ...moved, end: { day: "2026-12-25", time: "22:59" } })).toBe(true);
  });

  it("brings the times back when all-day is switched off", () => {
    const there = withAllDay(draft(meeting), true);
    expect(save(meeting, () => there).event).toMatchObject({
      start: "2026-12-24",
      end: "2026-12-24",
    });
    expect(withAllDay(there, false)).toEqual(draft(meeting));
    // Over at midnight, it isn't on the next day, and comes back as it was.
    const late = draft({ start: "2026-12-24T22:00", end: "2026-12-25T00:00" });
    expect(withAllDay(late, true).end.day).toBe("2026-12-24");
    expect(withAllDay(withAllDay(late, true), false)).toEqual(late);
  });

  it("gives an all-day event hours as moments only where a zone is named", () => {
    const day = { start: "2026-12-24", end: "2026-12-24" };
    const hours = (at: EventFormAround) =>
      resultOf(day, withAllDay(draftOf(day, at, 60), false), null, at).event;
    expect(hours(place)).toMatchObject({
      start: "2026-12-24T08:00:00.000Z",
      end: "2026-12-24T09:00:00.000Z",
    });
    expect(hours({ ...place, zoned: false }).start).toBe("2026-12-24T09:00");
  });

  it("keeps the other reminders, and leaves out rows that were never there", () => {
    const event = { ...yoga, reminders: [10, 1440] };
    expect(save(event, (now) => ({ ...now, reminder: 30 })).event.reminders).toEqual([30, 1440]);
    expect(save(event, (now) => ({ ...now, reminder: null })).event.reminders).toEqual([1440]);
    expect(save(yoga).event).not.toHaveProperty("place");
    expect(save({ ...yoga, place: "Hall" }, (now) => ({ ...now, place: " " })).event.place).toBe(
      "",
    );
  });
});

describe("a change to an event that repeats", () => {
  const scopes = (event: EventFormEvent, change: (now: EventDraft) => EventDraft = (now) => now) =>
    scopesOf(event, change(draft(event)), place);

  it("asks only what makes sense", () => {
    expect(scopes(yoga)).toEqual([]);
    expect(scopes(series)).toEqual(["this", "following", "all"]);
    // The first one has nothing before it.
    expect(scopes({ ...series, seriesStart: undefined })).toEqual(["this", "all"]);
    // One date can't have a rule of its own.
    expect(scopes(series, (now) => ({ ...now, rule: "FREQ=DAILY" }))).toEqual(["following", "all"]);
    expect(scopes(series, (now) => ({ ...now, rule: null }))).toEqual(["following", "all"]);
    // Nobody but its own app knows where this can be cut.
    expect(scopes({ ...series, rule: "FREQ=DAILY;BYHOUR=9" })).toEqual(["this", "all"]);
  });

  const toFriday = (now: EventDraft) => withStart(now, { day: "2027-01-15", time: "19:00" });

  it("doesn't take a rule that moved along for a change of the rule", () => {
    expect(toFriday(draft(series)).rule).toBe("FREQ=WEEKLY;BYDAY=FR;COUNT=10");
    expect(scopes(series, toFriday)).toEqual(["this", "following", "all"]);
  });

  it("gives one date without a rule, and the day the series leaves out", () => {
    expect(save(series, toFriday, "this")).toEqual({
      event: { ...yoga, start: "2027-01-15T19:00", end: "2027-01-15T20:00", rule: null },
      scope: "this",
      occurrence: "2027-01-14",
      before: null,
    });
  });

  it("gives the cut rule and the new one for following events", () => {
    expect(save(series, toFriday, "following")).toMatchObject({
      event: { start: "2027-01-15T19:00", rule: "FREQ=WEEKLY;BYDAY=FR;COUNT=7" },
      before: "FREQ=WEEKLY;BYDAY=TH;UNTIL=20270113",
    });
    const daily = (now: EventDraft) => ({ ...now, rule: "FREQ=DAILY;COUNT=4" });
    expect(save(series, daily, "following").event.rule).toBe("FREQ=DAILY;COUNT=4");
  });

  it("gives the first of the series for all of them, moved as far as this one", () => {
    expect(save(series, toFriday, "all").event).toMatchObject({
      start: "2026-12-25T19:00",
      end: "2026-12-25T20:00",
      rule: "FREQ=WEEKLY;BYDAY=FR;COUNT=10",
    });
  });

  it("writes the end of the rule as the event is written", () => {
    const event = { ...meeting, rule: "FREQ=DAILY;UNTIL=20270110T225959Z" };
    expect(save(event, (now) => withAllDay(now, true), "all").event.rule).toBe(
      "FREQ=DAILY;UNTIL=20270110",
    );
    const day = { start: "2026-12-24", end: "2026-12-24", rule: "FREQ=DAILY;UNTIL=20270110" };
    expect(save(day, (now) => withAllDay(now, false), "all").event.rule).toBe(
      "FREQ=DAILY;UNTIL=20270110T225959Z",
    );
  });
});
