import { describe, expect, it } from "vitest";
import { type CalendarLinkEvent, calendarLinks, eventEnd, wholeEvent } from "./calendar-links.js";

const { google, outlook, microsoft365 } = calendarLinks;
const evening: CalendarLinkEvent = {
  id: "readings/7",
  title: "Reading & talk",
  start: "2026-12-24T19:00",
  end: "2026-12-24T21:30",
  timeZone: "Europe/London",
};
const queryOf = (href: string | null) => Object.fromEntries(new URL(href ?? "").searchParams);

describe("wholeEvent", () => {
  it("makes moments of times on a zone's clock, and leaves them alone without a zone", () => {
    expect(wholeEvent({ ...evening, timeZone: "Asia/Tokyo" })).toMatchObject({
      start: "2026-12-24T10:00:00Z",
      end: "2026-12-24T12:30:00Z",
    });
    expect(wholeEvent({ ...evening, timeZone: undefined })).toMatchObject({
      start: "2026-12-24T19:00:00",
      end: "2026-12-24T21:30:00",
    });
    expect(
      wholeEvent({ ...evening, start: "2026-12-24T20:00+01:00", end: undefined }),
    ).toMatchObject({ start: "2026-12-24T19:00:00Z", end: "2026-12-24T20:00:00Z" });
  });

  it("gives one without an end an hour, or a day", () => {
    expect(wholeEvent({ ...evening, end: undefined }).end).toBe("2026-12-24T20:00:00Z");
    // An hour that passes, and not one on the clock, which goes back meanwhile.
    const night = { ...evening, start: "2026-10-25T01:30", end: undefined };
    expect(wholeEvent(night)).toMatchObject({
      start: "2026-10-25T00:30:00Z",
      end: "2026-10-25T01:30:00Z",
    });
    const day = { ...evening, start: "2026-12-24", end: undefined };
    expect(wholeEvent(day)).toMatchObject({ start: "2026-12-24", end: "2026-12-24" });
  });

  it("never ends before it starts", () => {
    expect(wholeEvent({ ...evening, end: "2026-12-24T18:00" }).end).toBe("2026-12-24T19:00:00Z");
    expect(wholeEvent({ ...evening, start: "2026-12-24", end: "2026-12-20" }).end).toBe(
      "2026-12-24",
    );
  });

  it("throws for a time that can't be read", () => {
    for (const start of ["2026-13-45", "2026-12-24T25:00", "tomorrow", ""]) {
      expect(() => wholeEvent({ ...evening, start, end: undefined }), start).toThrow(RangeError);
    }
    expect(() => wholeEvent({ ...evening, start: "2026-12-24" })).toThrow(RangeError);
  });
});

describe("calendarLinks", () => {
  it("fills in the moments, the place and the texts", () => {
    const event = { ...evening, location: "Room 2", description: "Bring a chair.\nTea is there." };
    const url = "https://studio.example/readings/7";
    expect(queryOf(google.getHref({ ...event, url }))).toEqual({
      action: "TEMPLATE",
      text: "Reading & talk",
      dates: "20261224T190000Z/20261224T213000Z",
      location: "Room 2",
      details: `Bring a chair.\nTea is there.\n\n${url}`,
    });
    const own = {
      path: "/calendar/action/compose",
      rru: "addevent",
      subject: "Reading & talk",
      startdt: "2026-12-24T19:00:00Z",
      enddt: "2026-12-24T21:30:00Z",
      location: "Room 2",
      body: `Bring a chair.<br>Tea is there.<br><br>${url}`,
    };
    expect(queryOf(outlook.getHref({ ...event, url }))).toEqual(own);
    expect(outlook.getHref(event)).toMatch(/^https:\/\/outlook\.live\.com\//);
    expect(microsoft365.getHref(event)).toMatch(/^https:\/\/outlook\.office\.com\//);
    // A plus sign in place of a space is shown as one.
    expect(google.getHref(event)).toContain("Reading%20%26%20talk");
  });

  it("keeps whole days on their days, with the day after them as the end", () => {
    const fair = { ...evening, start: "2026-12-30", end: "2026-12-31" };
    expect(queryOf(google.getHref(fair)).dates).toBe("20261230/20270101");
    expect(queryOf(outlook.getHref(fair))).toMatchObject({
      startdt: "2026-12-30",
      enddt: "2027-01-01",
      allday: "true",
    });
  });

  it("repeats by the clocks of the event's zone, where the calendar can", () => {
    const course: CalendarLinkEvent = {
      ...evening,
      recurrence: { frequency: "weekly", interval: 2, weekdays: [4], count: 6 },
    };
    expect(queryOf(google.getHref({ ...course, timeZone: "Europe/Berlin" }))).toMatchObject({
      dates: "20261224T190000/20261224T213000",
      ctz: "Europe/Berlin",
      recur: "RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=TH;COUNT=6",
    });
    expect(queryOf(google.getHref({ ...course, recurrence: "RRULE:FREQ=DAILY" })).recur).toBe(
      "RRULE:FREQ=DAILY",
    );
    // It would show the event on the day that is left out.
    expect(google.getHref({ ...course, except: ["2027-01-07"] })).toBeNull();
    // It would show the first date alone.
    expect(outlook.getHref(course)).toBeNull();
    expect(microsoft365.getHref(course)).toBeNull();
  });

  it("takes a stranger's words as words", () => {
    const event = {
      ...evening,
      title: "50% off? #1 \ud83c",
      description: '<img src=x onerror="alert(1)"> & more',
    };
    expect(queryOf(google.getHref(event))).toMatchObject({
      text: "50% off? #1 ",
      details: '&lt;img src=x onerror="alert(1)"> &amp; more',
    });
    expect(queryOf(outlook.getHref(event)).body).not.toContain("<img");
    for (const url of [
      "javascript:alert(1)",
      "/readings/7",
      `https://a.example/${"x".repeat(2000)}`,
    ]) {
      expect(queryOf(google.getHref({ ...evening, url })).details).toBeUndefined();
    }
  });

  it("stays under its limit with the address of the page intact", () => {
    const url = "https://studio.example/readings/7";
    const long = { ...evening, url, description: "Ünser Abend 🎄. ".repeat(400) };
    for (const { getHref } of [google, outlook, microsoft365]) {
      const href = getHref(long) ?? "";
      expect(href.length).toBeLessThanOrEqual(1800);
      expect(href.length).toBeGreaterThan(1700);
      const { details, body = details } = queryOf(href);
      expect(body?.endsWith(url)).toBe(true);
      expect(body).toMatch(/^Ünser Abend 🎄\. .*…/);
    }
    // Then the place, and at last the title.
    const all = { ...long, location: "Hall ".repeat(900), title: "Reading ".repeat(900) };
    const { text, location, details } = queryOf(google.getHref(all));
    expect(google.getHref(all)?.length).toBeLessThanOrEqual(1800);
    expect(text).toMatch(/^Reading .*…$/);
    expect(location).toBeUndefined();
    expect(details).toBe(url);
  });
});

describe("eventEnd", () => {
  it("is the moment at which it is over, for whole days by the clocks of the zone", () => {
    expect(eventEnd(evening)).toBe(Date.parse("2026-12-24T21:30:00Z"));
    const day = { ...evening, start: "2026-12-24", end: undefined, timeZone: "Asia/Tokyo" };
    expect(eventEnd(day)).toBe(Date.parse("2026-12-24T15:00:00Z"));
    expect(eventEnd({ ...evening, timeZone: undefined })).toBe(Date.parse("2026-12-24T21:30:00Z"));
  });

  it("doesn't know the end of one that repeats", () => {
    expect(eventEnd({ ...evening, recurrence: "FREQ=DAILY" })).toBeNull();
  });
});
