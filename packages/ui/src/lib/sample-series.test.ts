import { describe, expect, it } from "vitest";
import { makeRows, makeSeries, sampleNow } from "./sample-series.js";

/** Nothing but the level: what a test adds to it is all that can move a figure. */
const flat = { seed: 1, from: "2026-03-02", count: 7, step: "day", level: 100 } as const;
const values = (rows: readonly { value: number }[]) => rows.map(({ value }) => value);
const places = (rows: readonly { at: string }[]) => rows.map(({ at }) => at);

describe("makeSeries", () => {
  it("gives the same rows for the same seed, and others for another", () => {
    const year = { ...flat, count: 365, noise: 0.2 };
    expect(makeSeries(year)).toEqual(makeSeries(year));
    expect(makeSeries({ ...year, seed: "orders" })).toEqual(
      makeSeries({ ...year, seed: "orders" }),
    );
    expect(makeSeries({ ...year, seed: 2 })).not.toEqual(makeSeries(year));
    // Written down, so that a change of the sums can't move every template's figures unseen.
    expect(values(makeSeries({ ...flat, noise: 0.2 }))).toEqual([
      108, 101, 113, 111, 114, 114, 103,
    ]);
  });

  it("gives neighbouring seeds noise of their own", () => {
    const off = (seed: number) =>
      values(makeSeries({ ...flat, seed, count: 1000, level: 1000, noise: 0.2 })).map(
        (value) => value - 1000,
      );
    const [one, two] = [off(1), off(2)];
    const product = (a: number[], b: number[]) => a.reduce((sum, x, i) => sum + x * (b[i] ?? 0), 0);
    const likeness = product(one, two) / Math.sqrt(product(one, one) * product(two, two));
    expect(Math.abs(likeness)).toBeLessThan(0.15);
  });

  it("keeps the noise inside its share", () => {
    const noisy = values(makeSeries({ ...flat, count: 500, level: 1000, noise: 0.1 }));
    expect(Math.min(...noisy)).toBeGreaterThanOrEqual(900);
    expect(Math.max(...noisy)).toBeLessThanOrEqual(1100);
    expect(new Set(noisy).size).toBeGreaterThan(50);
  });

  it("holds the start and the count across a change of clocks", () => {
    // Europe's clocks go forward on 29 March 2026: one hour doesn't exist there.
    const hours = makeSeries({ ...flat, from: "2026-03-28T22:00", count: 30, step: "hour" });
    expect(hours).toHaveLength(30);
    expect(places(hours).slice(0, 6)).toEqual([
      "2026-03-28T22:00",
      "2026-03-28T23:00",
      "2026-03-29T00:00",
      "2026-03-29T01:00",
      "2026-03-29T02:00",
      "2026-03-29T03:00",
    ]);
    expect(new Set(places(hours)).size).toBe(30);
    const days = makeSeries({ ...flat, from: "2026-03-28", count: 3 });
    expect(places(days)).toEqual(["2026-03-28", "2026-03-29", "2026-03-30"]);
  });

  it("writes moments when it starts from one", () => {
    const minutes = makeSeries({ ...flat, from: "2026-06-18T23:59:00Z", count: 2, step: "minute" });
    expect(places(minutes)).toEqual(["2026-06-18T23:59Z", "2026-06-19T00:00Z"]);
    expect(places(makeSeries({ ...flat, from: sampleNow, count: 1 }))).toEqual(["2026-06-18"]);
  });

  it("counts weeks, and months from the day it started on", () => {
    expect(places(makeSeries({ ...flat, count: 3, step: "week" }))).toEqual([
      "2026-03-02",
      "2026-03-09",
      "2026-03-16",
    ]);
    const months = makeSeries({ ...flat, from: "2025-12-31", count: 4, step: "month" });
    expect(places(months)).toEqual(["2025-12-31", "2026-01-31", "2026-02-28", "2026-03-31"]);
  });

  it("dips on the weekdays and at the hours it is told", () => {
    const weekday = [0.5, 1, 1, 1, 1, 1, 0.8] as const;
    // 2 March 2026 is a Monday.
    expect(values(makeSeries({ ...flat, weekday }))).toEqual([100, 100, 100, 100, 100, 80, 50]);
    const hours = Array.from({ length: 24 }, (_, hour) => (hour < 6 ? 0 : 1));
    const night = makeSeries({ ...flat, from: "2026-03-02T04:30", count: 3, step: "hour", hours });
    expect(values(night)).toEqual([0, 0, 100]);
    // A week or a month holds every weekday, so there is nothing to dip.
    expect(values(makeSeries({ ...flat, count: 2, step: "week", weekday }))).toEqual([100, 100]);
  });

  it("grows evenly by its trend from the first row to the last", () => {
    expect(values(makeSeries({ ...flat, count: 5, trend: 0.2 }))).toEqual([
      100, 105, 110, 115, 120,
    ]);
    expect(values(makeSeries({ ...flat, count: 1, trend: 0.2 }))).toEqual([100]);
  });

  it("changes only the span of an event", () => {
    const year = { ...flat, count: 60, noise: 0.3, trend: 0.5 };
    const calm = values(makeSeries(year));
    const events = [{ at: "2026-03-12", factor: 0, for: 3 }];
    const shaken = values(makeSeries({ ...year, events }));
    expect(shaken.slice(10, 13)).toEqual([0, 0, 0]);
    expect(shaken.slice(0, 10)).toEqual(calm.slice(0, 10));
    expect(shaken.slice(13)).toEqual(calm.slice(13));
  });

  it("finds an event in the step that holds it, also one that began before the first row", () => {
    const at = (event: string, step: "hour" | "day" | "week" | "month", from = "2026-03-02") =>
      values(
        makeSeries({ ...flat, from, count: 4, step, events: [{ at: event, factor: 2, for: 2 }] }),
      );
    expect(at("2026-03-12", "week")).toEqual([100, 200, 200, 100]);
    expect(at("2026-04-01", "month", "2026-03-15")).toEqual([200, 200, 100, 100]);
    expect(at("2026-04-15", "month", "2026-03-15")).toEqual([100, 200, 200, 100]);
    expect(at("2026-03-02T01:40", "hour")).toEqual([100, 200, 200, 100]);
    expect(at("2026-03-01", "day")).toEqual([200, 100, 100, 100]);
    expect(at("2027-01-01", "day")).toEqual([100, 100, 100, 100]);
  });

  it("rounds to digits after the point, or before it", () => {
    const one = { ...flat, count: 1, level: 1234.567 };
    expect(values(makeSeries(one))).toEqual([1235]);
    expect(values(makeSeries({ ...one, round: 1 }))).toEqual([1234.6]);
    expect(values(makeSeries({ ...one, round: -2 }))).toEqual([1200]);
    expect(Object.is(values(makeSeries({ ...one, level: -0.2 }))[0], 0)).toBe(true);
  });

  it("gives no rows for a count of 0, and refuses what is no count or date", () => {
    expect(makeSeries({ ...flat, count: 0 })).toEqual([]);
    expect(() => makeSeries({ ...flat, count: 1.5 })).toThrow(RangeError);
    expect(() => makeSeries({ ...flat, from: "2026-02-30" })).toThrow(RangeError);
    expect(() => makeSeries({ ...flat, from: "2026-03-02T10:00+02:00" })).toThrow(RangeError);
  });

  it("tells a shop's year: weekends, a sale and a day without power", () => {
    const orders = makeSeries({
      seed: "orders",
      from: "2025-06-19",
      count: 365,
      step: "day",
      level: 80,
      trend: 0.15,
      weekday: [0.5, 1, 1, 1, 1.1, 1.3, 1.2],
      noise: 0.12,
      events: [
        { at: "2025-11-27", factor: 2.4, for: 5 },
        { at: "2026-02-10", factor: 0, for: 1 },
      ],
    });
    const on = (day: string) => orders.find(({ at }) => at === day)?.value ?? Number.NaN;
    expect(orders.at(-1)?.at).toBe(sampleNow.slice(0, 10));
    expect(on("2025-11-28")).toBeGreaterThan(1.5 * on("2025-11-21"));
    expect(on("2026-02-10")).toBe(0);
    expect(on("2026-03-01")).toBeLessThan(on("2026-03-06"));
  });
});

describe("makeRows", () => {
  const shop = makeSeries({ ...flat, seed: "shop", noise: 0.2 });
  const web = makeSeries({ ...flat, seed: "web", noise: 0.2 });

  it("joins series and works out the rest from them, so parts add up", () => {
    const rows = makeRows({ shop, web }, (row) => ({ all: row.shop + row.web }));
    expect(rows).toHaveLength(7);
    expect(rows[2]).toEqual({
      at: "2026-03-04",
      shop: shop[2]?.value,
      web: web[2]?.value,
      all: (shop[2]?.value ?? 0) + (web[2]?.value ?? 0),
    });
  });

  it("joins without anything to work out", () => {
    expect(makeRows({ shop })[0]).toEqual({ at: "2026-03-02", shop: shop[0]?.value });
    expect(makeRows({})).toEqual([]);
  });

  it("refuses series that don't stand side by side", () => {
    expect(() => makeRows({ shop, web: web.slice(1) })).toThrow('"web"');
    expect(() => makeRows({ shop, web: web.slice(0, -1) })).toThrow('"web"');
  });
});

describe("sampleNow", () => {
  it("is on one day for nearly every reader", () => {
    const day = (timeZone: string) =>
      new Intl.DateTimeFormat("en-CA", { timeZone, dateStyle: "short" }).format(
        new Date(sampleNow),
      );
    expect(day("Pacific/Honolulu")).toBe("2026-06-18");
    expect(day("Pacific/Auckland")).toBe("2026-06-18");
  });
});
