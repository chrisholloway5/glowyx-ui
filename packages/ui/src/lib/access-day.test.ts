import { describe, expect, it } from "vitest";
import { accessDay } from "./access-day.js";

const words = { until: (day: string) => `until ${day}`, ended: (day: string) => `ended on ${day}` };
const at = (timeZone: string, today: string | null = null) => ({
  locale: "en-US",
  timeZone,
  today,
});

describe("accessDay", () => {
  it("keeps a written day in every zone, with its year", () => {
    expect(accessDay("2027-05-03", at("America/Anchorage"), words)).toBe("until May 3, 2027");
    expect(accessDay("2027-05-03", at("Pacific/Auckland"), words)).toBe("until May 3, 2027");
  });

  it("moves a moment to the reader's day", () => {
    const moment = "2027-05-03T23:00:00Z";
    expect(accessDay(moment, at("Pacific/Auckland"), words)).toBe("until May 4, 2027");
    expect(accessDay(moment, at("Pacific/Auckland", "2027-05-04"), words)).toMatch(/^until/);
    expect(accessDay(moment, at("UTC", "2027-05-04"), words)).toBe("ended on May 3, 2027");
  });

  it("holds on its last day, and has ended on the next", () => {
    expect(accessDay("2027-05-03", at("UTC", "2027-05-03"), words)).toMatch(/^until/);
    expect(accessDay("2027-05-03", at("UTC", "2027-05-04"), words)).toMatch(/^ended/);
    // A step of the past is told as it was.
    expect(accessDay("2027-05-03", at("UTC", "2027-05-04"), { until: words.until })).toBe(
      "until May 3, 2027",
    );
  });

  it("leaves what is no day as it is", () => {
    expect(accessDay("the audit", at("UTC", "2027-05-04"), words)).toBe("until the audit");
    expect(accessDay("2027-02-31", at("UTC"), words)).toBe("until 2027-02-31");
  });
});
