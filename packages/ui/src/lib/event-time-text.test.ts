import { describe, expect, it } from "vitest";
import { eventStartText, eventTimeText } from "./event-time-text.js";

const options = {
  timeZone: "Europe/Berlin",
  locale: "en-GB",
  allDay: "all day",
  range: (start: string, end: string) => `${start} to ${end}`,
};
const textOf = (start: string, end: string, more = {}) =>
  eventTimeText({ id: "a", title: "A", start, end }, { ...options, ...more });

describe("eventTimeText", () => {
  it("says the day and both times in the calendar's zone", () => {
    expect(textOf("2026-12-24T11:00:00Z", "2026-12-24T12:00:00Z")).toBe(
      "Thursday 24 December, 12:00 to 13:00",
    );
  });

  it("says the days of an event without times", () => {
    expect(textOf("2026-12-24", "2026-12-24")).toBe("Thursday 24 December, all day");
    expect(textOf("2026-12-24", "2026-12-26")).toBe("Thursday 24 December to Saturday 26 December");
  });

  it("says both days of one that goes over midnight", () => {
    expect(textOf("2026-12-24T23:00", "2026-12-25T01:00")).toBe(
      "Thursday 24 December, 23:00 to Friday 25 December, 01:00",
    );
  });

  it("says one time for one that takes none, and midnight for one that ends there", () => {
    expect(textOf("2026-12-24T12:00", "2026-12-24T12:00")).toBe("Thursday 24 December, 12:00");
    expect(textOf("2026-12-24T22:00", "2026-12-25T00:00")).toBe(
      "Thursday 24 December, 22:00 to 00:00",
    );
  });

  it("follows the locale's clock", () => {
    expect(textOf("2026-12-24T13:00", "2026-12-24T14:00", { locale: "en-US" })).toMatch(
      /^Thursday, December 24, 1:00\sPM to 2:00\sPM$/,
    );
  });
});

it("writes only the start where there is little room, and nothing without a time", () => {
  const event = { id: "a", title: "A", start: "2026-12-24T09:30", end: "2026-12-24T10:00" };
  expect(eventStartText(event, options)).toBe("09:30");
  expect(eventStartText({ ...event, start: "2026-12-24", end: "2026-12-24" }, options)).toBe("");
});
