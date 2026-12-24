import { describe, expect, it } from "vitest";
import {
  besideTicks,
  type CandlestickPrices,
  candlesOfRows,
  candlestickFault,
  candlestickReach,
  candlestickView,
  candleWidth,
  gatherCandles,
  lastOf,
  periodTicks,
  priceDigits,
  rowOfPlace,
  rowsOfCandles,
} from "./candlestick-rows.js";

const row = (
  open: number | null,
  high: number | null,
  low: number | null,
  close: number | null,
  volume: number | null = null,
): CandlestickPrices => ({ open, high, low, close, volume });

describe("candlestickFault", () => {
  it("names what keeps a row out of the drawing", () => {
    expect(candlestickFault(row(2, 4, 1, 3))).toBeNull();
    expect(candlestickFault(row(2, 1, 4, 3))).toBe("order");
    expect(candlestickFault(row(2, null, 1, 3))).toBe("missing");
  });

  it("asks a line of closing prices for no more than those", () => {
    expect(candlestickFault(row(null, null, null, 3), true)).toBeNull();
    expect(candlestickFault(row(2, 4, 1, null), true)).toBe("missing");
  });
});

describe("gatherCandles", () => {
  it("takes the first open, the highest high, the lowest low, the last close and all volume", () => {
    const rows = [row(5, 9, 4, 6, 10), row(6, 12, 5, 7, 20), row(7, 8, 1, 2, 30), row(2, 3, 2, 3)];
    expect(gatherCandles(rows, 3)).toEqual([
      { ...row(5, 12, 1, 2, 60), from: 0, to: 2, fault: null },
      { ...row(2, 3, 2, 3), from: 3, to: 3, fault: null },
    ]);
  });

  it("passes over a row with a fault, and keeps one that stands alone", () => {
    const wrong = row(5, 1, 90, 6, 10);
    expect(gatherCandles([wrong, row(6, 7, 5, 6)], 2)[0]).toMatchObject({ open: 6, low: 5 });
    expect(gatherCandles([wrong, wrong], 2)[0]).toMatchObject({ close: null, fault: "missing" });
    expect(gatherCandles([wrong])[0]).toMatchObject({ ...wrong, fault: "order" });
  });
});

describe("priceDigits", () => {
  it("has as many digits as the data writes", () => {
    expect(priceDigits([1.0842, 1.086, null], 0.01)).toBe(4);
    expect(priceDigits([41, 39], 40)).toBe(0);
    expect(priceDigits([0.00001234], 0)).toBe(8);
  });

  it("has as many as the ticks need", () => {
    expect(priceDigits([1, 2], 1)).toBe(2);
    expect(priceDigits([41, 43], 7)).toBe(0);
    expect(priceDigits([], 0.05)).toBe(2);
    expect(priceDigits([], 0.03, 3)).toBe(2);
  });

  it("isn't led by a computed price without an end", () => {
    expect(priceDigits([0.1 + 0.2, 0.4], 40)).toBe(1);
    expect(priceDigits([100 / 3, 200 / 3], 40)).toBe(1);
    // One in ten of them ends in a zero by chance, and looks as if it had seven digits.
    expect(priceDigits([100 / 3, 200 / 3, 58.5339722], 40)).toBe(1);
  });
});

const day = (text: string) => Date.parse(`${text}T00:00Z`);

describe("periodTicks", () => {
  it("names the first row of each week, a Tuesday after a holiday too", () => {
    // Two weeks of weekdays, without Monday the 9th.
    const times = ["02", "03", "04", "05", "06", "10", "11", "12", "13", "16"].map((of) =>
      day(`2026-02-${of}`),
    );
    const ticks = periodTicks(times, "day", "en-US", "UTC");
    for (const [place, text] of ticks) {
      expect(text).toBe(`Feb ${new Date(times[place] as number).getUTCDate()}`);
    }
    expect(new Set(ticks.keys()).size).toBe(ticks.size);
  });

  it("tells the same month of two years apart", () => {
    const times = Array.from({ length: 30 }, (_, i) => Date.UTC(2024, i, 1));
    const texts = [...periodTicks(times, "month", "en-US", "UTC").values()];
    expect(new Set(texts).size).toBe(texts.length);
  });

  it("has none without rows", () => {
    expect(periodTicks([], "day", "en-US", "UTC").size).toBe(0);
  });
});

describe("rowOfPlace", () => {
  const names = ["2026-02-06", "2026-02-09"];
  const times = names.map(day);

  it("finds a row by its name, and a day off by the next row", () => {
    expect(rowOfPlace("2026-02-09", names, times, "UTC")).toBe(1);
    expect(rowOfPlace("2026-02-07", names, times, "UTC")).toBe(1);
  });

  it("finds nothing after the last, and only names where rows have no time", () => {
    expect(rowOfPlace("2026-03-01", names, times, "UTC")).toBe(-1);
    expect(rowOfPlace("2026-02-07", names, null, "UTC")).toBe(-1);
  });
});

describe("ranges of gathered rows", () => {
  it("comes back from candles to the same candles, shares of one too", () => {
    for (const range of [[10, 50] as const, [10.4, 50.7] as const, [0, 299] as const]) {
      const again = candlesOfRows(rowsOfCandles(range, 3, 899), 3, 899);
      expect(again?.[0]).toBeCloseTo(range[0]);
      expect(again?.[1]).toBeCloseTo(range[1]);
    }
    expect(candlesOfRows(null, 3, 899)).toBeNull();
    expect(rowsOfCandles(null, 3, 899)).toBeNull();
  });

  it("leaves out a candle with rows from before the range, and keeps the latest", () => {
    expect(candlesOfRows([4, 898], 3, 899)).toEqual([4 / 3, 299]);
    expect(rowsOfCandles([2, 299], 3, 899)).toEqual([6, 898]);
    // A range of rows alone is one of candles.
    expect(candlesOfRows([20.5, 40.5], 1, 899)).toEqual([20.5, 40.5]);
  });
});

describe("candlestickView", () => {
  const view = (count: number, range: [number, number] | null = null) => {
    const names = Array.from({ length: count }, (_, i) =>
      new Date(Date.UTC(2020, 0, 1 + i)).toISOString().slice(0, 10),
    );
    const times = names.map(day);
    return candlestickView({
      prices: names.map(() => row(2, 4, 1, 3)),
      names,
      read: times,
      times,
      byName: true,
      closeOnly: false,
      range,
      annotations: [
        { type: "event", at: "2020-01-05", label: "Report" },
        { type: "line", axis: "value", at: 3 },
        { type: "band", from: "2020-01-05", to: "2020-01-07" },
      ],
      gatheredLabel: "{from} to {to}, {count} rows",
      locale: "en-US",
      timeZone: "UTC",
    });
  };

  it("gathers by what shows, from the first row of the data on", () => {
    expect(view(400)).toMatchObject({ size: 1 });
    const { size, periods, labels } = view(1000);
    expect([size, periods.length]).toEqual([3, 334]);
    expect(labels[0]).toBe("Jan 1, 2020 to Jan 3, 2020, 3 rows");
    expect(view(1000, [900, 999])).toMatchObject({ size: 1 });
  });

  it("moves annotations to the candle that has their row, and leaves values alone", () => {
    const { placed, labels } = view(1000);
    expect(placed).toEqual([
      { type: "event", at: labels[1], label: "Report" },
      { type: "line", axis: "value", at: 3 },
      { type: "band", from: labels[1], to: labels[2] },
    ]);
  });

  it("reckons with the neighbours of a range of one row", () => {
    expect(view(20, [10, 10]).shown).toEqual([8, 9, 10, 11, 12]);
  });
});

describe("candlestickReach", () => {
  const options = { closeOnly: false, prices: [], ticks: 4 } as const;
  const periods = gatherCandles([row(5, 9, 4, 6, 1), row(5, 1, 90, 6, 1)]);

  it("leaves room below for the volume, but none below zero", () => {
    const of = (volume: boolean, baseline: "data" | "zero" = "data") =>
      Math.min(...candlestickReach(periods, { ...options, volume, baseline }).reach);
    expect(of(false)).toBe(4);
    expect(of(true)).toBe(2);
    expect(of(true, "zero")).toBe(4);
    const low = gatherCandles([row(1, 9, 1, 6, 1)]);
    expect(
      Math.min(...candlestickReach(low, { ...options, volume: true, baseline: "data" }).reach),
    ).toBe(0);
  });

  it("goes by the closing prices alone for a line of them", () => {
    const closes = { ...options, closeOnly: true, volume: false, baseline: "data" } as const;
    expect(candlestickReach([periods[0] as (typeof periods)[0]], closes).reach).toEqual([6]);
    expect(candlestickReach([], closes)).toEqual({ reach: [], digits: 0 });
  });
});

describe("the places of candles", () => {
  it("has a width for CSS that grows by whole pixels", () => {
    expect(candleWidth(10)).toMatch(/^calc\(1px \+ clamp\(0px, \(7cqi - 3px\) \* 9999, 2px\)/);
  });

  it("moves a price off a number of the axis, to the side it lies on", () => {
    expect(besideTicks(24, [0, 25, 50])).toMatch(/^calc\(24% - clamp\(0px, \(1% - 3px\)/);
    expect(besideTicks(26, [0, 25, 50])).toMatch(/^calc\(26% \+ .*12\.5%/);
  });

  it("finds the last value there is", () => {
    expect(lastOf([1, 2, null])).toBe(2);
    expect(lastOf([null])).toBeNull();
  });
});
