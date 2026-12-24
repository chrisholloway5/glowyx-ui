import { describe, expect, it } from "vitest";
import { type ChartSummaryText, fillTemplate, summarizeSeries } from "./chart-summary.js";

const days = ["Mon", "Tue", "Wed", "Thu"];
const plain = { formatValue: (value: number) => String(value) };
const visitors = [{ label: "Visitors" }];

describe("a summary of places in a ranking", () => {
  it("takes the smallest for the highest, and speaks of those that end first", () => {
    const say = (series: string[], values: (number | null)[][]) =>
      summarizeSeries(
        ["Jan", "Feb"],
        series.map((label) => ({ label })),
        values,
        { formatValue: String, reverse: true },
      );
    expect(say(["Oak"], [[3, 1]])).toBe("Oak: from 3 to 1, highest 1 at Feb, lowest 3 at Jan.");
    expect(
      say(
        ["Ash", "Oak", "Elm", "Yew", "Fir"],
        [
          [5, 5],
          [4, 4],
          [3, 3],
          [null, null],
          [1, 1],
        ],
      ),
    ).toBe("Oak: 4 throughout. Elm: 3 throughout. Fir: 1 throughout. 2 more series.");
  });
});

describe("summarizeSeries", () => {
  it("names first, last, highest and lowest with their labels", () => {
    expect(summarizeSeries(days, visitors, [[12, 30, 8, 20]], plain)).toBe(
      "Visitors: from 12 to 20, highest 30 at Tue, lowest 8 at Wed.",
    );
  });

  it("writes values as the chart does, and tells the format which series it is", () => {
    const formatValue = (value: number, series: number) =>
      series === 1 ? `${value}%` : `$${value}`;
    expect(
      summarizeSeries(["Mon"], [{ label: "Sales" }, { label: "Share" }], [[5], [40]], {
        formatValue,
      }),
    ).toBe("Sales: $5 at Mon. Share: 40% at Mon.");
  });

  it("counts missing values and never reads NaN", () => {
    expect(summarizeSeries(days, visitors, [[null, 30, Number.NaN, 20]], plain)).toBe(
      "Visitors: from 30 to 20, highest 30 at Tue, lowest 20 at Thu. 2 of 4 values missing.",
    );
    // A list that ends early, and holes.
    expect(summarizeSeries(days, visitors, [[1, 2]], plain)).toMatch(/2 of 4 values missing\.$/);
    const holed: number[] = [1, 2, 3];
    holed[4] = 4;
    expect(summarizeSeries([...days, "Fri"], visitors, [holed], plain)).toMatch(
      /1 of 5 values missing\.$/,
    );
    expect(summarizeSeries(days, visitors, [[Infinity, 1, 2, -Infinity]], plain)).not.toMatch(
      /Infinity|NaN/,
    );
  });

  it("reads one value, equal values and no value as sentences", () => {
    expect(summarizeSeries(["Mon"], visitors, [[7]], plain)).toBe("Visitors: 7 at Mon.");
    expect(summarizeSeries(days, visitors, [[null, 7, null, null]], plain)).toBe(
      "Visitors: 7 at Tue. 3 of 4 values missing.",
    );
    expect(summarizeSeries(days, visitors, [[7, 7, 7, 7]], plain)).toBe("Visitors: 7 throughout.");
    expect(summarizeSeries(days, visitors, [[null, null, null, null]], plain)).toBe(
      "Visitors: no data.",
    );
    expect(summarizeSeries([], visitors, [[]], plain)).toBe("Visitors: no data.");
    expect(summarizeSeries(days, visitors, [], plain)).toBe("Visitors: no data.");
    expect(summarizeSeries(days, [], [], plain)).toBe("");
  });

  it("names the first of several equal extremes", () => {
    expect(summarizeSeries(days, visitors, [[1, 9, 9, 1]], plain)).toBe(
      "Visitors: from 1 to 1, highest 9 at Tue, lowest 1 at Mon.",
    );
  });

  it("writes minus zero as zero, and negative, huge and tiny numbers as they are", () => {
    const formatValue = new Intl.NumberFormat("en-US", { notation: "scientific" }).format;
    expect(summarizeSeries(["a"], visitors, [[-0]], { formatValue })).toBe("Visitors: 0E0 at a.");
    expect(summarizeSeries(["a", "b"], visitors, [[-1e300, 1e-300]], { formatValue })).toBe(
      "Visitors: from -1E300 to 1E-300, highest 1E-300 at b, lowest -1E300 at a.",
    );
  });

  it("gives a row without a name its number", () => {
    expect(summarizeSeries(["", ""], visitors, [[1, 2]], plain)).toBe(
      "Visitors: from 1 to 2, highest 2 at 2, lowest 1 at 1.",
    );
  });

  it("speaks about four series, and of five about the largest three by their last value", () => {
    const series = ["A", "B", "C", "D", "E"].map((label) => ({ label }));
    const values = [[1], [5], [null], [9], [3]];
    expect(summarizeSeries(["Mon"], series.slice(0, 4), values, plain)).toBe(
      "A: 1 at Mon. B: 5 at Mon. C: no data. D: 9 at Mon.",
    );
    // In the order of the legend.
    expect(summarizeSeries(["Mon"], series, values, plain)).toBe(
      "B: 5 at Mon. D: 9 at Mon. E: 3 at Mon. 2 more series.",
    );
    const equal = series.map(() => [4]);
    expect(summarizeSeries(["Mon"], series, equal, plain)).toBe(
      "A: 4 at Mon. B: 4 at Mon. C: 4 at Mon. 2 more series.",
    );
    const none = series.map(() => [null]);
    expect(summarizeSeries(["Mon"], series, none, plain)).toBe(
      "A: no data. B: no data. C: no data. 2 more series.",
    );
  });

  it("lets another language order the words its own way", () => {
    const text = {
      change: "Am {highestAt} war {series} mit {highest} am höchsten, zuletzt {last} ({lastAt}).",
      missing: "Es fehlen {count} von {total}.",
      none: undefined,
    } satisfies { [K in keyof ChartSummaryText]?: string | undefined };
    expect(summarizeSeries(days, visitors, [[1, 5, null, 2]], { ...plain, text })).toBe(
      "Am Tue war Visitors mit 5 am höchsten, zuletzt 2 (Thu). Es fehlen 1 von 4.",
    );
    expect(summarizeSeries([], visitors, [[]], { ...plain, text })).toBe("Visitors: no data.");
  });

  it("leaves a sentence out whose template is empty", () => {
    expect(
      summarizeSeries(days, visitors, [[1, 5, null, 2]], { ...plain, text: { missing: "" } }),
    ).toBe("Visitors: from 1 to 2, highest 5 at Tue, lowest 1 at Mon.");
  });

  it("knows no other template", () => {
    const wrong = () =>
      // @ts-expect-error the template is called none
      summarizeSeries(days, visitors, [[1]], { ...plain, text: { empty: "-" } });
    expect(wrong).toBeTypeOf("function");
  });

  it("reads 5 series of 100,000 rows in a few milliseconds", () => {
    const rows = Array.from({ length: 100_000 }, (_, i) => String(i));
    const values = Array.from({ length: 5 }, (_, s) => rows.map((_, i) => (i * (s + 3)) % 1009));
    const series = values.map((_, s) => ({ label: String(s) }));
    const times = Array.from({ length: 5 }, () => {
      const start = performance.now();
      summarizeSeries(rows, series, values, plain);
      return performance.now() - start;
    });
    expect(Math.min(...times)).toBeLessThan(50);
  });
});

describe("fillTemplate", () => {
  it("fills every place once, and leaves what a name holds alone", () => {
    expect(fillTemplate("{a} and {b}, {a}", { a: "{b}", b: "$&" })).toBe("{b} and $&, {b}");
    expect(fillTemplate("{count} of {total}", { count: 0, total: 3 })).toBe("0 of 3");
  });

  it("leaves a place it doesn't know as written, so the mistake shows", () => {
    expect(fillTemplate("{nobody} {toString} {}", { a: 1 })).toBe("{nobody} {toString} {}");
  });
});
