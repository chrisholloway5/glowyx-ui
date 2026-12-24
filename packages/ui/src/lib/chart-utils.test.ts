import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, expectTypeOf, it } from "vitest";
import {
  areaPath,
  barFills,
  chartColors,
  exactFormat,
  fitStride,
  indexAt,
  type LabelKey,
  labelledIndices,
  labelOf,
  labelSlot,
  lineDashes,
  linePath,
  type NumericKey,
  niceTicks,
  type Point,
  readValue,
  ringDashes,
  seriesColor,
  serverStride,
  shares,
  smoothSegments,
  tickFormat,
  tickTexts,
  valueFormat,
  valueRuns,
  xPercent,
  yPercent,
} from "./chart-utils.js";

/** A small seeded generator, so the random rows are the same on every run. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("exactFormat", () => {
  const write = (values: (number | null)[], format?: Intl.NumberFormatOptions) =>
    values.map((value) =>
      value === null ? "" : exactFormat(values, "en-US", format).format(value),
    );
  it("takes the digits that tell small numbers apart", () => {
    expect(write([0.0001, 0.0002, null, 0.0003])).toEqual(["0.0001", "0.0002", "", "0.0003"]);
    expect(write([0.0015, 0.0005], { style: "percent" })).toEqual(["0.15%", "0.05%"]);
    expect(write([0.0001])).toEqual(["0.0001"]);
    expect(write([100.0001, 100.0003])).toEqual(["100.0001", "100.0003"]);
    expect(write([0.0001, 0.0004], { style: "currency", currency: "USD" })).toEqual([
      "$0.0001",
      "$0.0004",
    ]);
  });
  it("leaves ordinary numbers and a format with digits of its own alone", () => {
    expect(write([0.2534, 0.9], { style: "percent" })).toEqual(["25%", "90%"]);
    expect(write([1234.5678, 2])).toEqual(["1,234.568", "2"]);
    expect(write([0, 0])).toEqual(["0", "0"]);
    expect(write([0.0001, 0.0002], { maximumFractionDigits: 2 })).toEqual(["0", "0"]);
    expect(write([5_000_000], { notation: "compact" })).toEqual(["5M"]);
  });
});

describe("niceTicks", () => {
  it.each([
    [0, 30, [0, 10, 20, 30]],
    [0, 48_920, [0, 20_000, 40_000, 60_000]],
    [0, 1_840, [0, 500, 1_000, 1_500, 2_000]],
    [-30, 50, [-40, -20, 0, 20, 40, 60]],
    [-50, -10, [-60, -40, -20, 0]],
    [7, 7, [0, 2, 4, 6, 8]],
    [0, 0, [0, 0.25, 0.5, 0.75, 1]],
    [0, 4.2e9, [0, 2e9, 4e9, 6e9]],
    [0, 0.003, [0, 0.001, 0.002, 0.003]],
  ])("picks nice ticks from %d to %d that include zero", (min, max, ticks) => {
    expect(niceTicks(min, max)).toEqual(ticks);
  });

  it("never picks fewer than three ticks or more than six", () => {
    const random = seeded(7);
    for (let i = 0; i < 500; i++) {
      const a = (random() - 0.5) * 10 ** Math.floor(random() * 12 - 4);
      const b = (random() - 0.5) * 10 ** Math.floor(random() * 12 - 4);
      const min = Math.min(a, b);
      const max = Math.max(a, b);
      const ticks = niceTicks(min, max);
      const context = `${min} to ${max}: ${ticks.join(", ")}`;
      expect(ticks.length, context).toBeGreaterThanOrEqual(3);
      expect(ticks.length, context).toBeLessThanOrEqual(6);
      expect(ticks, context).toContain(0);
      const first = ticks[0] ?? Number.NaN;
      const last = ticks[ticks.length - 1] ?? Number.NaN;
      const step = (last - first) / (ticks.length - 1);
      const slack = step * 1e-9;
      expect(first, context).toBeLessThanOrEqual(Math.min(0, min) + slack);
      expect(last, context).toBeGreaterThanOrEqual(Math.max(0, max) - slack);
    }
  });
});

describe("readValue", () => {
  it("treats null, undefined, a missing field, NaN, Infinity and non-numbers as missing", () => {
    expect(readValue({ a: 3 }, "a")).toBe(3);
    expect(readValue({ a: 0 }, "a")).toBe(0);
    expect(readValue({ a: 3 }, "b")).toBeNull();
    expect(readValue({ a: null }, "a")).toBeNull();
    expect(readValue({ a: undefined }, "a")).toBeNull();
    expect(readValue({ a: Number.NaN }, "a")).toBeNull();
    expect(readValue({ a: Number.POSITIVE_INFINITY }, "a")).toBeNull();
    expect(readValue({ a: Number.NEGATIVE_INFINITY }, "a")).toBeNull();
    expect(readValue({ a: "3" }, "a")).toBeNull();
  });
});

describe("valueRuns", () => {
  it("splits runs at missing values", () => {
    expect(valueRuns([1, null, 2, 3, null, null, 4])).toEqual([
      { start: 0, values: [1] },
      { start: 2, values: [2, 3] },
      { start: 6, values: [4] },
    ]);
  });

  it("splits runs at a hole in the array", () => {
    const holed: number[] = [1, 2];
    holed[3] = 3;
    expect(valueRuns(holed)).toEqual([
      { start: 0, values: [1, 2] },
      { start: 3, values: [3] },
    ]);
  });

  it("gives no runs for no values", () => {
    expect(valueRuns([])).toEqual([]);
    expect(valueRuns([null, null])).toEqual([]);
  });
});

describe("smoothSegments", () => {
  it("draws a smooth curve through every point that never overshoots", () => {
    const random = seeded(11);
    for (let run = 0; run < 200; run++) {
      const count = 2 + Math.floor(random() * 11);
      const points: Point[] = [];
      let x = 0;
      for (let i = 0; i < count; i++) {
        x += 1 + random() * 20;
        points.push({ x, y: random() * 100 });
      }
      const segments = smoothSegments(points);
      expect(segments).toHaveLength(count - 1);
      segments.forEach((segment, i) => {
        const from = points[i] as Point;
        const to = points[i + 1] as Point;
        expect(segment.from).toEqual(from);
        expect(segment.to).toEqual(to);
        const lo = Math.min(from.y, to.y) - 1e-9;
        const hi = Math.max(from.y, to.y) + 1e-9;
        for (const control of [segment.c1, segment.c2]) {
          expect(control.x).toBeGreaterThanOrEqual(from.x - 1e-9);
          expect(control.x).toBeLessThanOrEqual(to.x + 1e-9);
          expect(control.y).toBeGreaterThanOrEqual(lo);
          expect(control.y).toBeLessThanOrEqual(hi);
        }
      });
    }
  });

  it("gives no segments for fewer than two points", () => {
    expect(smoothSegments([])).toEqual([]);
    expect(smoothSegments([{ x: 1, y: 1 }])).toEqual([]);
  });
});

describe("linePath and areaPath", () => {
  const points: Point[] = [
    { x: 0, y: 50 },
    { x: 50, y: 20 },
    { x: 100, y: 60 },
  ];

  it("writes straight or smooth paths, and closes areas to the baseline", () => {
    const linear = linePath(points, "linear");
    expect(linear.match(/M/g)).toHaveLength(1);
    expect(linear.match(/L/g)).toHaveLength(2);
    expect(linear).not.toContain("C");
    const smooth = linePath(points, "smooth");
    expect(smooth.match(/M/g)).toHaveLength(1);
    expect(smooth.match(/C/g)).toHaveLength(2);
    expect(smooth).not.toContain("L");
    for (const curve of ["linear", "smooth"] as const) {
      const area = areaPath(points, curve, 100);
      expect(area.startsWith(linePath(points, curve))).toBe(true);
      expect(area).toMatch(/L\s*100[ ,]100\s*L\s*0[ ,]100\s*Z$/);
    }
  });

  it("draws a lone point as a bare move", () => {
    expect(linePath([{ x: 5, y: 6 }], "linear")).toBe("M5 6");
  });
});

describe("ringDashes", () => {
  it("closes the circle with arcs plus gaps", () => {
    const dashes = ringDashes([1, 1, 2], 100, 1);
    expect(dashes.map((d) => d.length)).toEqual([24, 24, 49]);
    expect(dashes.map((d) => d.offset)).toEqual([0, 25, 50]);
    const total = dashes.reduce((sum, d) => sum + d.length, 0) + 3;
    expect(total).toBe(100);
    expect(ringDashes([5], 100, 1)).toEqual([{ length: 100, offset: 0 }]);
  });

  it("never loses more than half of an arc to its gap", () => {
    // Each of 400 equal values has a quarter of a unit, which is less than the gap.
    const dashes = ringDashes(Array(400).fill(1), 100, 1);
    for (const [i, dash] of dashes.entries()) {
      expect(dash.length).toBeCloseTo(0.125, 9);
      expect(dash.offset).toBeCloseTo(i / 4, 9);
    }
    expect(ringDashes([0, 1, 1], 100, 1)[0]).toEqual({ length: 0, offset: 0 });
  });
});

describe("shares", () => {
  it("rounds shares to add up to 100", () => {
    expect(shares([1, 1, 1])).toEqual([34, 33, 33]);
    expect(shares([2, 1])).toEqual([67, 33]);
    expect(shares([50, 30, 20])).toEqual([50, 30, 20]);
    expect(shares([0, 0])).toEqual([0, 0]);
    expect(shares([])).toEqual([]);
  });

  it("treats near-equal remainders as ties, which go to the earlier row", () => {
    expect(shares([4200, 2600, 1500, 700])).toEqual([47, 29, 16, 8]);
    // 66.6…, 16.6… and 16.6…: one remainder three times, though as floats the later two come out larger.
    expect(shares([4, 1, 1])).toEqual([67, 17, 16]);
  });

  it("puts near-equal remainders in one order, however they chain", () => {
    // Remainders of 0.3333333327, 0.3333333333 and 0.3333333339: each within a billionth of the next, but the
    // ends further apart. To nine decimals only the third differs, and it is the largest.
    expect(shares([333_333_333_330, 333_333_333_336, 333_333_333_342])).toEqual([33, 33, 34]);
  });
});

describe("label strides", () => {
  it("keeps the latest point labelled at every stride", () => {
    expect(serverStride(30)).toBe(5);
    expect(serverStride(7)).toBe(2);
    expect(serverStride(6)).toBe(1);
    expect(serverStride(1)).toBe(1);
    expect(serverStride(0)).toBe(1);
    expect(labelledIndices(30, 5)).toEqual([4, 9, 14, 19, 24, 29]);
    expect(labelledIndices(7, 2)).toEqual([0, 2, 4, 6]);
    expect(labelledIndices(8, 3)).toEqual([1, 4, 7]);
  });

  it("labels every row at a stride below 1", () => {
    expect(labelledIndices(5, 0)).toEqual([0, 1, 2, 3, 4]);
    expect(labelledIndices(5, -2)).toEqual([0, 1, 2, 3, 4]);
    expect(labelledIndices(5, 0.5)).toEqual([0, 1, 2, 3, 4]);
  });

  it("fits labels with 8px between neighbours", () => {
    expect(fitStride(Array(11).fill(40), 500, "point")).toBe(2);
    // Ten bands are 50px wide each.
    expect(fitStride(Array(10).fill(42), 500, "band")).toBe(1);
    expect(fitStride(Array(10).fill(43), 500, "band")).toBe(2);
    expect(labelSlot(1, 1, "point")).toBe(1);
    expect(fitStride([600, 600], 500, "point")).toBe(2);
  });

  it("gives each label a slot its neighbours never reach into", () => {
    // Eleven points sit a tenth of the axis apart. The first label starts at the axis's edge and the second is
    // centred, so one and a half labels share that tenth.
    expect(labelSlot(11, 1, "point")).toBeCloseTo(0.1 / 1.5, 6);
    // Of two points, each label starts or ends at an edge.
    expect(labelSlot(2, 1, "point")).toBe(0.5);
  });

  it("keeps every label inside the axis and clear of its neighbours, however many show", () => {
    for (const mode of ["point", "band"] as const) {
      for (let count = 2; count <= 60; count++) {
        for (let stride = 1; stride <= count; stride++) {
          const width = labelSlot(count, stride, mode);
          // As the axis places them: centred, but stopped at its edges.
          const starts = labelledIndices(count, stride).map((i) =>
            Math.max(0, Math.min(xPercent(i, count, mode) / 100 - width / 2, 1 - width)),
          );
          const gaps = starts.slice(1).map((start, i) => start - (starts[i] as number) - width);
          expect(Math.min(0, ...gaps), `${count} ${mode}s, every ${stride}`).toBeCloseTo(0, 9);
        }
      }
    }
  });

  it("keeps the server's labels on an axis with no width", () => {
    expect(fitStride(Array(11).fill(40), 0, "point")).toBeNull();
  });
});

describe("positions", () => {
  it("maps the pointer to the nearest point or band", () => {
    expect(indexAt(0.49, 5, "point")).toBe(2);
    expect(indexAt(1, 5, "point")).toBe(4);
    expect(indexAt(0.26, 4, "band")).toBe(1);
    expect(indexAt(1, 4, "band")).toBe(3);
    expect(indexAt(0.7, 1, "point")).toBe(0);
    expect(indexAt(0.7, 1, "band")).toBe(0);
    expect(indexAt(-0.2, 5, "point")).toBe(0);
  });

  it("places points edge to edge and bands at their centres", () => {
    expect(xPercent(0, 5, "point")).toBe(0);
    expect(xPercent(4, 5, "point")).toBe(100);
    expect(xPercent(0, 4, "band")).toBe(12.5);
    expect(xPercent(0, 1, "point")).toBe(50);
  });

  it("measures percent from the top of the axis", () => {
    expect(yPercent(0, 0, 100)).toBe(100);
    expect(yPercent(100, 0, 100)).toBe(0);
    expect(yPercent(25, 0, 100)).toBe(75);
  });
});

describe("number formats", () => {
  const currency = { style: "currency", currency: "USD" } as const;
  const percent = { style: "percent" } as const;
  const celsius = { style: "unit", unit: "celsius" } as const;

  it("formats compact ticks in the given locale", () => {
    expect(tickFormat(2_500, "en-US", currency).format(12_500)).toBe("$12.5K");
    const fixed = { ...currency, minimumFractionDigits: 2 } as const;
    expect(tickFormat(2_500, "en-US", fixed).format(12_500)).toBe("$12.5K");
    // Intl takes an increment only with as many digits at least as at most, which the ticks' digits aren't.
    const to5Cents = { ...currency, roundingIncrement: 5, minimumFractionDigits: 2 } as const;
    expect(
      tickFormat(2_500, "en-US", { ...to5Cents, maximumFractionDigits: 2 }).format(5_000),
    ).toBe("$5K");
    const german = tickFormat(2_500, "de-DE", currency).resolvedOptions();
    expect(german.locale).toBe("de-DE");
    expect(german.notation).toBe("compact");
  });

  it("writes a unit in the notation its format asks for", () => {
    const short = { ...celsius, notation: "compact" } as const;
    expect(tickFormat(500, "en-US", short).format(1_500)).toBe("1.5K°C");
  });

  it("writes ticks by axisFormat alone when it is given", () => {
    const own = { style: "percent" } as const;
    expect(tickFormat(0.25, "en-US", currency, own).format(0.5)).toBe("50%");
    // Whole, even where it rounds: the caller's word is the last.
    expect(tickFormat(0.0025, "en-US", currency, own).format(0.0025)).toBe("0%");
  });

  const printed = (max: number, format?: Intl.NumberFormatOptions, min = 0) =>
    tickTexts(niceTicks(min, max), "en-US", format);

  it.each([
    ["cents", 0.05, currency, ["$0.00", "$0.02", "$0.04", "$0.06"]],
    [
      "hundredths of a percent",
      0.0009,
      percent,
      ["0.000%", "0.025%", "0.050%", "0.075%", "0.100%"],
    ],
    ["zeros", 0, undefined, ["0.00", "0.25", "0.50", "0.75", "1.00"]],
    ["ten-thousandths", 0.0003, undefined, ["0.0000", "0.0001", "0.0002", "0.0003"]],
    // As they were: a step of one digit or none.
    ["halves", 2, undefined, ["0", "0.5", "1", "1.5", "2"]],
    ["two and a halves", 10, undefined, ["0", "2.5", "5", "7.5", "10"]],
    ["dollars", 30, currency, ["$0", "$10", "$20", "$30"]],
    ["thousands", 1_840, currency, ["$0", "$500", "$1K", "$1.5K", "$2K"]],
    ["quarters of a thousand", 1_000, undefined, ["0", "250", "500", "750", "1K"]],
    ["millions", 9_800_000, undefined, ["0", "2.5M", "5M", "7.5M", "10M"]],
    ["percentages", 0.9, percent, ["0%", "25%", "50%", "75%", "100%"]],
    // Compact is for plain numbers and money: a unit is written out.
    ["thousands of percent", 95, percent, ["0%", "2,500%", "5,000%", "7,500%", "10,000%"]],
    ["degrees", 1_400, celsius, ["0°C", "500°C", "1,000°C", "1,500°C"]],
    ["half degrees", 2, celsius, ["0°C", "0.5°C", "1°C", "1.5°C", "2°C"]],
  ] as const)("writes ticks for %s", (_, max, format, texts) => {
    expect(printed(max, format)).toEqual(texts);
  });

  it("writes every tick exactly, whatever the size, sign and unit", () => {
    const scales: Record<string, number> = { K: 1e3, M: 1e6, B: 1e9, T: 1e12, "%": 0.01 };
    const parse = (text: string) => {
      let value = Number(text.replace(/[^\d.-]/g, ""));
      for (const letter of text.match(/[KMBT%]/g) ?? []) value *= scales[letter] as number;
      return value;
    };
    const random = seeded(3);
    const check = (min: number, max: number) => {
      const ticks = niceTicks(min, max);
      const step = (ticks[1] as number) - (ticks[0] as number);
      const context = `${min} to ${max}`;
      for (const format of [
        undefined,
        currency,
        percent,
        celsius,
        { maximumSignificantDigits: 1 },
      ]) {
        const texts = printed(max, format, min);
        expect(new Set(texts).size, `${context}: ${texts}`).toBe(ticks.length);
        texts.forEach((text, i) => {
          const off = Math.abs(parse(text) - (ticks[i] as number));
          expect(off, `${context}: ${text} for ${ticks[i]}`).toBeLessThan(step * 1e-6);
        });
      }
    };
    check(0, 0);
    for (let exponent = -4; exponent <= 7; exponent++) {
      for (const mantissa of [1, 1.7, 2, 3.4, 5, 6, 8, 9.9]) {
        const size = mantissa * 10 ** exponent;
        check(0, size);
        check(-size, 0);
        check(-size * random(), size);
        check(-size, size * random());
      }
    }
  });

  it("writes steps smaller than any format reaches without throwing", () => {
    expect(() => printed(1e-30)).not.toThrow();
  });

  it("builds a value format in the given locale", () => {
    expect(valueFormat("en-US").format(1_840)).toBe("1,840");
    expect(valueFormat("de-DE").format(1_840)).toBe("1.840");
  });

  it("builds a new formatter for every call, in the locale it was given", () => {
    const ticks = (locale: string) => tickFormat(0.5, locale);
    for (const build of [valueFormat, ticks]) {
      const english = build("en-US");
      const german = build("de-DE");
      expect(build("en-US")).not.toBe(english);
      // The second call left the first formatter as it was.
      expect(english.format(1.5)).toBe("1.5");
      expect(german.format(1.5)).toBe("1,5");
    }
  });
});

describe("colours and styles", () => {
  it("falls back to the theme's light values", () => {
    const css = readFileSync(join(import.meta.dirname, "..", "styles", "tokens.css"), "utf8");
    const root = /:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";
    chartColors.forEach((color, i) => {
      const n = i + 1;
      const value = new RegExp(`--chart-${n}:\\s*([^;]+);`).exec(root)?.[1];
      expect(value, `--chart-${n} in :root`).toBeDefined();
      expect(color).toBe(`var(--chart-${n}, ${value})`);
    });
  });

  it("picks a series colour, repeating past five", () => {
    expect(seriesColor(undefined, 0)).toBe(chartColors[0]);
    expect(seriesColor(undefined, 7)).toBe(chartColors[2]);
    expect(seriesColor("red", 0)).toBe("red");
  });

  it("lists the dashes and bar fills", () => {
    expect(lineDashes).toEqual(["", "6 4", "2 3", "12 4", "8 3 2 3"]);
    expect(barFills).toEqual([
      "bg-(--chart-color) forced-colors:bg-[CanvasText]",
      "border-[1.5px] border-(--chart-color) bg-card bg-[linear-gradient(color-mix(in_oklch,var(--chart-color)_30%,transparent)_0_0)]",
      "border-[1.5px] border-(--chart-color) bg-card bg-[repeating-linear-gradient(135deg,var(--chart-color)_0_2px,transparent_2px_6px)] forced-colors:forced-color-adjust-none forced-colors:bg-[Canvas] forced-colors:bg-[repeating-linear-gradient(135deg,CanvasText_0_2px,transparent_2px_6px)]",
    ]);
  });
});

describe("labelOf", () => {
  it("writes a name as it is, and a missing one as nothing", () => {
    const row = { day: "Mon", week: 7, none: null, unset: undefined };
    expect(["day", "week", "none", "unset", "typo"].map((key) => labelOf(row, key))).toEqual([
      "Mon",
      "7",
      "",
      "",
      "",
    ]);
  });
});

describe("types", () => {
  it("keeps only text and number fields as the names of the rows", () => {
    interface Row {
      name: string;
      week: number;
      note?: string | null;
      plan: "free" | "pro";
      at: Date;
      paid: boolean;
      owner: { name: string };
    }
    expectTypeOf<LabelKey<Row>>().toEqualTypeOf<"name" | "week" | "note" | "plan">();
    expectTypeOf<LabelKey<Record<string, string | number>>>().toEqualTypeOf<string>();
  });

  it("keeps only number fields as series keys", () => {
    expectTypeOf<NumericKey<{ a: number; b: string; c?: number | null }>>().toEqualTypeOf<
      "a" | "c"
    >();
  });

  it("takes any key of rows whose fields are known only at run time, if numbers may be among them", () => {
    type Pivoted = { month: string; [team: string]: string | number };
    expectTypeOf<NumericKey<Pivoted>>().toEqualTypeOf<string>();
    expectTypeOf<LabelKey<Pivoted>>().toEqualTypeOf<string>();
    expectTypeOf<NumericKey<Record<string, unknown>>>().toEqualTypeOf<string>();
    expectTypeOf<NumericKey<Record<string, string>>>().toEqualTypeOf<never>();
  });
});
