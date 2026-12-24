import { describe, expect, it } from "vitest";
import {
  raceBars,
  raceRanks,
  raceReach,
  raceResults,
  steadyFormat,
} from "./bar-race-chart-ranks.js";

const fields = { index: "year", nameKey: "city", valueKey: "people" } as const;
/** One list of values for each city, one for each year from 2000 on. */
const rowsOf = (cities: Record<string, readonly (number | null)[]>) =>
  Object.entries(cities).flatMap(([city, values]) =>
    values.map((people, i) => ({ city, year: 2000 + i, people })),
  );
const race = (cities: Record<string, readonly (number | null)[]>) =>
  raceRanks(rowsOf(cities), fields);
/** The names from the first place to the last at a position. */
const order = (of: ReturnType<typeof race>, position: number, parts = 4) =>
  raceBars(of, position, 10, parts)
    .sort((a, b) => a.place - b.place)
    .map(({ name }) => of.names[name]);

describe("raceRanks", () => {
  it("sorts numbers and dates, and keeps texts in the order in which they come", () => {
    const rows = ["2010", "1990", "2000"].map((year) => ({ year, city: "Oslo", people: 1 }));
    const steps = (indexScale: "label" | "time" | "number") =>
      raceRanks(rows, { ...fields, indexScale }).steps;
    expect(steps("label")).toEqual(["2010", "1990", "2000"]);
    expect(steps("number")).toEqual([1990, 2000, 2010]);
    const numbers = rows.map((row) => ({ ...row, year: Number(row.year) }));
    expect(raceRanks(numbers, fields).steps).toEqual([1990, 2000, 2010]);
    expect(steps("time")).toEqual([1990, 2000, 2010].map((year) => Date.UTC(year, 0)));
  });

  it("leaves out what has no time or no value, and takes the last of two for one time", () => {
    const { names, steps, values } = raceRanks(
      [
        { year: 2000, city: "Oslo", people: 1 },
        { year: 2000, city: "Oslo", people: 3 },
        { year: 2001, city: "Oslo", people: null },
        { year: null, city: "Rome", people: 5 },
      ],
      { ...fields, indexScale: "number" },
    );
    expect([names, steps, values]).toEqual([["Oslo"], [2000], [[3]]]);
  });

  it("names everybody by first appearance, and at one time by place", () => {
    expect(race({ Late: [null, 90], Small: [1, 1], Large: [5, 5] }).names).toEqual([
      "Large",
      "Small",
      "Late",
    ]);
  });

  it("lets the one that was in front stay there when values are equal", () => {
    const { places } = race({ A: [1, 4, 4, 9], B: [2, 4, 4, 9] });
    expect(places).toEqual([
      [0, 1],
      [0, 1],
      [0, 1],
      [0, 1],
    ]);
  });

  it("counts a missing value as out of the ranking, and not as 0", () => {
    const { names, places, most } = race({ A: [-5, -5], B: [3, null] });
    expect(names).toEqual(["B", "A"]);
    expect(places[1]).toEqual([Number.POSITIVE_INFINITY, 0]);
    expect(most).toBe(2);
  });

  it("knows how many digits the data has", () => {
    expect(race({ A: [1, 2.25, 3.1] }).digits).toBe(2);
    expect(race({ A: [1e-7] }).digits).toBe(7);
    expect(race({ A: [1e21] }).digits).toBe(0);
    expect(race({ A: [0.1 + 0.2, 7] }).digits).toBe(1);
  });

  it("is empty without rows", () => {
    const none = raceRanks([], fields);
    expect(none).toMatchObject({ names: [], steps: [], most: 0 });
    expect(raceBars(none, 0, 10, 4)).toEqual([]);
    expect(raceReach(none, 0, 10)).toEqual([0, 0]);
    expect(raceResults(none)).toEqual([]);
  });
});

describe("raceBars", () => {
  it("stands on whole places at a time that there is", () => {
    const bars = raceBars(race({ A: [1, 9], B: [2, 3] }), 1, 10, 4);
    expect(bars.map(({ place, value }) => [place, value])).toEqual([
      [1, 3],
      [0, 9],
    ]);
  });

  it("changes places near the time at which the values cross", () => {
    // They cross at 0.9 of the way.
    const cities = race({ A: [10, 10], B: [1, 11] });
    expect(raceBars(cities, 0.7, 10, 4).map(({ place }) => place)).toEqual([0, 1]);
    expect(order(cities, 0.99)).toEqual(["B", "A"]);
    const [a, b] = raceBars(cities, 0.875, 10, 4).map(({ place }) => place);
    expect([a, b]).toEqual([0.5, 0.5]);
  });

  it("brings one in from below the last place with its own value, and never grows it from 0", () => {
    const cities = race({ A: [5, 5], B: [null, 8] });
    expect(raceBars(cities, 0.5, 10, 4)).toHaveLength(1);
    const coming = raceBars(cities, 0.9, 2, 4).find(({ name }) => cities.names[name] === "B");
    expect(coming?.value).toBe(8);
    expect(coming?.place).toBeGreaterThan(0);
    expect(coming?.place).toBeLessThan(2);
  });

  it("draws nobody beyond the places there are", () => {
    const many = race(Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`C${i}`, [i]])));
    expect(raceBars(many, 0, 10, 4)).toHaveLength(10);
  });
});

describe("raceReach", () => {
  it("only grows, and is never short of a bar in sight", () => {
    const cities = race({ A: [4, 20, 2, 30], B: [6, 3, -5, 1] });
    let [low, high] = [0, 0];
    for (let position = 0; position <= 3; position += 0.05) {
      const now = raceReach(cities, position, 10);
      expect(now[0]).toBeLessThanOrEqual(low + 1e-9);
      expect(now[1]).toBeGreaterThanOrEqual(high - 1e-9);
      for (const { value } of raceBars(cities, position, 10, 4)) {
        expect(value).toBeLessThanOrEqual(now[1] + 1e-9);
        expect(value).toBeGreaterThanOrEqual(now[0] - 1e-9);
      }
      [low, high] = now;
    }
    expect(low).toBeCloseTo(-5);
    expect(high).toBeCloseTo(30);
  });
});

describe("raceResults", () => {
  it("lists the last ranking with each best place, and those who left at the end", () => {
    const cities = race({ Gone: [9, null], Up: [1, 7], Down: [5, 2] });
    expect(
      raceResults(cities).map(({ name, value, place, best, bestStep }) => [
        cities.names[name],
        value,
        place,
        best,
        bestStep,
      ]),
    ).toEqual([
      ["Up", 7, 0, 0, 1],
      ["Down", 2, 1, 1, 0],
      ["Gone", null, null, 0, 0],
    ]);
  });
});

describe("steadyFormat", () => {
  it("writes the digits of the data, and leaves money, shares and compact numbers their own", () => {
    const write = (value: number, digits: number, format?: Intl.NumberFormatOptions) =>
      steadyFormat(new Intl.NumberFormat("en-US", format), digits, "en-US", format).format(value);
    expect(write(8, 1)).toBe("8.0");
    expect(write(8, 0)).toBe("8");
    expect(write(0.4, 2, { style: "percent" })).toBe("40%");
    expect(write(8, 1, { style: "currency", currency: "USD" })).toBe("$8.00");
    expect(write(8, 0, { style: "currency", currency: "USD", maximumFractionDigits: 0 })).toBe(
      "$8",
    );
    expect(write(1250, 1, { notation: "compact" })).toBe("1.3K");
  });
});
