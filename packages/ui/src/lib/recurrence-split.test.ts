import { describe, expect, it } from "vitest";
import { splitRecurrence } from "./recurrence-split.js";

describe("splitRecurrence", () => {
  const start = "2026-12-24";

  it("ends the old series on the day before, and goes on with the new one", () => {
    expect(splitRecurrence("FREQ=WEEKLY;BYDAY=TH", { start, at: "2027-01-14" })).toEqual({
      before: "FREQ=WEEKLY;BYDAY=TH;UNTIL=20270113",
      after: "FREQ=WEEKLY;BYDAY=TH",
    });
    expect(
      splitRecurrence("FREQ=WEEKLY;BYDAY=TH;UNTIL=20271231", { start, at: "2027-01-14" }),
    ).toEqual({
      before: "FREQ=WEEKLY;BYDAY=TH;UNTIL=20270113",
      after: "FREQ=WEEKLY;BYDAY=TH;UNTIL=20271231",
    });
  });

  it("gives the new series what is left of a number of times", () => {
    // 24 and 31 December and 7 January have been.
    expect(splitRecurrence("FREQ=WEEKLY;BYDAY=TH;COUNT=10", { start, at: "2027-01-14" })).toEqual({
      before: "FREQ=WEEKLY;BYDAY=TH;UNTIL=20270113",
      after: "FREQ=WEEKLY;BYDAY=TH;COUNT=7",
    });
  });

  it("leaves nothing of the old series when the first time changes", () => {
    expect(splitRecurrence("FREQ=DAILY;COUNT=3", { start, at: start })).toEqual({
      before: null,
      after: "FREQ=DAILY;COUNT=3",
    });
  });

  it("writes the end of a series of moments as a moment, by the event's own clock", () => {
    expect(
      splitRecurrence("FREQ=DAILY", {
        // In New York it is still the 24th.
        start: "2026-12-25T01:00:00Z",
        at: "2026-12-26",
        timeZone: "America/New_York",
      }),
    ).toEqual({ before: "FREQ=DAILY;UNTIL=20261226T045959Z", after: "FREQ=DAILY" });
  });

  it("keeps an earlier end, and cuts no rule that it doesn't know", () => {
    expect(splitRecurrence("FREQ=DAILY;UNTIL=20261226", { start, at: "2027-01-14" })?.before).toBe(
      "FREQ=DAILY;UNTIL=20261226",
    );
    expect(splitRecurrence("FREQ=DAILY;BYHOUR=9", { start, at: "2027-01-14" })).toBeNull();
  });
});
