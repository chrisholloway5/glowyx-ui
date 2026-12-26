import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clockOffset, deliveryDays, deliveryMoment } from "./delivery-estimate-time.js";

const zone = "Europe/Vienna";
const at = (text: string) => Date.parse(text);

describe("deliveryDays", () => {
  it("takes a day as it is, and reads a moment in the zone", () => {
    expect(deliveryDays("2027-01-06", "Pacific/Auckland")).toEqual(["2027-01-06", "2027-01-06"]);
    expect(deliveryDays("2027-01-05T23:30:00Z", zone)).toEqual(["2027-01-06", "2027-01-06"]);
    expect(deliveryDays(new Date("2027-01-05T23:30:00Z"), "America/New_York")).toEqual([
      "2027-01-05",
      "2027-01-05",
    ]);
  });

  it("puts the first of two days first", () => {
    expect(deliveryDays(["2027-01-08", "2027-01-06"], zone)).toEqual(["2027-01-06", "2027-01-08"]);
  });
});

describe("clockOffset", () => {
  const start = at("2027-01-04T10:00:00Z");
  beforeEach(() => {
    vi.useFakeTimers({ now: start });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("is that of the moment in which the time came", () => {
    expect(clockOffset(start + 90_000)).toBe(90_000);
    vi.setSystemTime(start + 60_000);
    expect(clockOffset(start + 90_000)).toBe(90_000);
    expect(clockOffset(start + 60_000)).toBe(0);
  });

  it("forgets the oldest one day, so that a page left open doesn't grow", () => {
    for (let one = 1; one <= 100; one++) clockOffset(start + one);
    vi.setSystemTime(start + 60_000);
    expect(clockOffset(start + 100)).toBe(100);
    expect(clockOffset(start + 1)).toBe(1 - 60_000);
  });
});

describe("deliveryMoment", () => {
  const orderBy = "2027-01-04T14:00:00+01:00";
  const read = (now: string, last = "2027-01-05") =>
    deliveryMoment({ at: at(now), orderBy, last, zone });

  it("counts full minutes, and never more than there are", () => {
    expect(read("2027-01-04T10:47:30+01:00")).toEqual({
      today: "2027-01-04",
      isOver: false,
      minutesLeft: 192,
      next: 30_001,
    });
    expect(read("2027-01-04T10:48:00.001+01:00").minutesLeft).toBe(191);
  });

  it("is 1 in the last minute, and over at the moment itself", () => {
    expect(read("2027-01-04T13:59:50+01:00")).toMatchObject({ minutesLeft: 1, next: 10_000 });
    expect(read("2027-01-04T14:00:00+01:00")).toMatchObject({ isOver: true, minutesLeft: null });
    expect(read("2027-01-05T09:00:00+01:00")).toMatchObject({ isOver: true });
  });

  it("has no minutes with a day or more to go, and changes at the day or at midnight", () => {
    const far = read("2027-01-03T13:59:00+01:00");
    expect(far).toMatchObject({ isOver: false, minutesLeft: null, next: 60_001 });
    expect(read("2027-01-03T14:00:00.001+01:00").minutesLeft).toBe(1439);
    expect(read("2027-01-02T23:00:00+01:00").next).toBe(3_600_000);
  });

  it("is over once the last day has passed, also without a time to order by", () => {
    const without = (now: string) => deliveryMoment({ at: at(now), last: "2027-01-05", zone });
    expect(without("2027-01-05T23:59:59+01:00")).toMatchObject({ isOver: false, next: 1000 });
    expect(without("2027-01-06T00:00:00+01:00")).toMatchObject({
      today: "2027-01-06",
      isOver: true,
    });
    expect(deliveryMoment({ at: at("2027-01-06T00:00:00Z"), zone }).isOver).toBe(false);
  });
});
