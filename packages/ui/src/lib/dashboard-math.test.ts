import { describe, expect, it } from "vitest";
import {
  changeInPoints,
  changeOf,
  contributionOf,
  elapsedShare,
  median,
  paceOf,
  percentile,
  projectTotal,
  ratio,
  rollingSum,
  roundShares,
  sumBy,
  suppressSmall,
  weightedMean,
} from "./dashboard-math.js";
import { addDays } from "./date-utils.js";
import { seeded } from "./seeded-random.js";

const unknown = { kind: "unknown", value: null };
const same = { kind: "same", value: 0 };
const add = (values: readonly (number | null)[]) =>
  values.reduce<number>((sum, value) => sum + (value ?? 0), 0);

describe("changeOf", () => {
  it("gives a share of what was there before", () => {
    expect(changeOf(112, 100)).toEqual({ kind: "change", value: 0.12 });
    expect(changeOf(0, 100)).toEqual({ kind: "change", value: -1 });
  });

  it("calls 5 after 0 new, and 0 after 0 the same", () => {
    expect(changeOf(5, 0)).toEqual({ kind: "new", value: null });
    expect(changeOf(0, 0)).toEqual(same);
  });

  it("calls a change the same when it would be shown as 0", () => {
    expect(changeOf(100_049, 100_000)).toEqual(same);
    expect(changeOf(99_951, 100_000)).toEqual(same);
    expect(changeOf(100_050, 100_000).kind).toBe("change");
    expect(changeOf(99_950, 100_000).kind).toBe("change");
    expect(changeOf(100_300, 100_000, { digits: 0 })).toEqual(same);
  });

  it("says nothing of what isn't known, or of a share of a loss", () => {
    expect(changeOf(null, 5)).toEqual(unknown);
    expect(changeOf(5, undefined)).toEqual(unknown);
    expect(changeOf(5, Number.NaN)).toEqual(unknown);
    expect(changeOf(50, -100)).toEqual(unknown);
    expect(changeOf(-100, -100)).toEqual(same);
  });
});

describe("changeInPoints", () => {
  it("takes 2% to 3% for one point, not for half as much again", () => {
    expect(changeInPoints(0.03, 0.02)).toEqual({ kind: "change", value: 1 });
    expect(changeInPoints(0.02, 0.03)).toEqual({ kind: "change", value: -1 });
  });

  it("needs no word for a rate that was 0", () => {
    expect(changeInPoints(0.03, 0)).toEqual({ kind: "change", value: 3 });
    expect(changeInPoints(0.0303, 0.03)).toEqual(same);
    expect(changeInPoints(0.03, null)).toEqual(unknown);
  });
});

describe("ratio", () => {
  it("has no answer for a whole of 0, unless it is given one", () => {
    expect(ratio(3, 4)).toBe(0.75);
    expect(ratio(0, 0)).toBeNull();
    expect(ratio(0, 0, { empty: 0 })).toBe(0);
    expect(ratio(null, 4, { empty: 0 })).toBeNull();
    expect(ratio(3, undefined, { empty: 0 })).toBeNull();
  });
});

describe("weightedMean", () => {
  const branches = [
    { name: "Station", rate: 0.5, visits: 10 },
    { name: "Main street", rate: 0.1, visits: 990 },
  ];

  it("weighs each rate by what it counts", () => {
    const mean = weightedMean(
      branches,
      ({ rate }) => rate,
      ({ visits }) => visits,
    );
    expect(mean).toBeCloseTo(0.104, 10);
  });

  it("leaves out a row without its rate or its weight, and has no mean of nothing", () => {
    interface Branch {
      rate: number | null;
      visits: number | null;
    }
    const rate = (row: Branch) => row.rate;
    const visits = (row: Branch) => row.visits;
    const rows = [
      { rate: 0.2, visits: 5 },
      { rate: null, visits: 100 },
      { rate: 0.9, visits: null },
    ];
    expect(weightedMean(rows, rate, visits)).toBeCloseTo(0.2, 10);
    expect(weightedMean([{ rate: 0.2, visits: 0 }], rate, visits)).toBeNull();
    expect(weightedMean([], rate, visits)).toBeNull();
  });
});

describe("sumBy", () => {
  const amount = (row: { amount: number | null }) => row.amount;

  it("counts what it left out", () => {
    const rows = [{ amount: 3 }, { amount: null }, { amount: 4 }];
    expect(sumBy(rows, amount)).toEqual({ sum: 7, missing: 1 });
  });

  it("doesn't call it 0 when nothing is known", () => {
    expect(sumBy([{ amount: null }], amount)).toEqual({ sum: null, missing: 1 });
    expect(sumBy([], amount)).toEqual({ sum: 0, missing: 0 });
  });
});

describe("percentile and median", () => {
  it("reads between two values", () => {
    expect(percentile([10, 40, 20, 30], 50)).toBe(25);
    expect(percentile([0, 10], 90)).toBe(9);
    expect(percentile([3, 1, 2], 0)).toBe(1);
    expect(percentile([3, 1, 2], 100)).toBe(3);
    expect(median([9, 1, null, 2])).toBe(2);
  });

  it("gives one value for itself, and null for none", () => {
    expect(percentile([7], 95)).toBe(7);
    expect(percentile([], 50)).toBeNull();
    expect(median([null, undefined, Number.NaN])).toBeNull();
  });

  it("leaves the list as it was and refuses a place outside it", () => {
    const values = [3, 1, 2];
    median(values);
    expect(values).toEqual([3, 1, 2]);
    expect(() => percentile(values, 101)).toThrow(RangeError);
  });
});

describe("elapsedShare", () => {
  const june = { start: "2026-06-01", end: "2026-06-30" };

  it("counts the day itself, and stays from 0 to 1", () => {
    expect(elapsedShare("2026-06-15", june)).toBe(0.5);
    expect(elapsedShare("2026-06-30", june)).toBe(1);
    expect(elapsedShare("2026-05-31", june)).toBe(0);
    expect(elapsedShare("2026-01-01", june)).toBe(0);
    expect(elapsedShare("2026-12-01", june)).toBe(1);
  });

  it("counts working days when it is given their shares", () => {
    const working = [0, 1, 1, 1, 1, 1, 0] as const;
    // Monday to Friday of two weeks: Friday is half the way, and so is the Sunday after it.
    const twoWeeks = { start: "2026-06-01", end: "2026-06-14" };
    expect(elapsedShare("2026-06-05", twoWeeks, working)).toBe(0.5);
    expect(elapsedShare("2026-06-07", twoWeeks, working)).toBe(0.5);
    expect(paceOf(50, 100, elapsedShare("2026-06-05", twoWeeks, working))?.state).toBe("on-pace");
  });

  it("goes by days when the period has no working day", () => {
    const weekend = { start: "2026-06-06", end: "2026-06-07" };
    expect(elapsedShare("2026-06-06", weekend, [0, 1, 1, 1, 1, 1, 0])).toBe(0.5);
  });
});

describe("paceOf", () => {
  it("measures against the part of the target that is due", () => {
    expect(paceOf(60, 100, 0.5)).toEqual({ expected: 50, difference: 10, state: "ahead" });
    expect(paceOf(40, 100, 0.5)).toEqual({ expected: 50, difference: -10, state: "behind" });
    expect(paceOf(49, 100, 0.5)?.state).toBe("on-pace");
    expect(paceOf(49, 100, 0.5, { tolerance: 0 })?.state).toBe("behind");
  });

  it("has no answer without a figure or a target", () => {
    expect(paceOf(null, 100, 0.5)).toBeNull();
    expect(paceOf(5, undefined, 0.5)).toBeNull();
  });
});

describe("projectTotal", () => {
  const days = (values: readonly (number | null)[], from = "2026-06-01") =>
    values.map((value, i) => ({ at: addDays(from, i), value }));

  it("goes on at the mean, and says how far off that may be", () => {
    const total = projectTotal(days([8, 12, 8, 12, 8, 12, 8, 12, 8, 12]), { until: "2026-06-30" });
    expect(total?.middle).toBeCloseTo(300, 8);
    expect(total?.low).toBeLessThan(290);
    expect(total?.high).toBeGreaterThan(310);
    expect(total?.low).toBeGreaterThan(260);
  });

  it("holds the end in about 8 of 10 cases, from three days too", () => {
    const random = seeded(7);
    const day = () => 100 + 10 * (random() + random() + random() + random() + random() + random());
    const runs = 600;
    let held = 0;
    for (let run = 0; run < runs; run++) {
      const week = Array.from({ length: 7 }, day);
      const total = projectTotal(days(week.slice(0, 3)), { until: "2026-06-07" });
      const end = add(week);
      if (total && total.low <= end && end <= total.high) held++;
    }
    expect(held / runs).toBeGreaterThan(0.75);
    expect(held / runs).toBeLessThan(0.85);
  });

  it("knows the weekends when it goes by weekday", () => {
    // Two weeks from a Monday, 10 a day and nothing at the weekend, then a third week.
    const week = [10, 10, 10, 10, 10, 0, 0];
    const total = projectTotal(days([...week, ...week]), { until: "2026-06-19", by: "weekday" });
    expect(total).toEqual({ low: 150, middle: 150, high: 150 });
  });

  it("isn't sure of itself after one week of each day", () => {
    const total = projectTotal(days([10, 12, 9, 11, 10, 2, 1]), {
      until: "2026-06-30",
      by: "weekday",
    });
    expect((total?.high ?? 0) - (total?.low ?? 0)).toBeGreaterThan(10);
  });

  it("says nothing before a fifth of the period, or from one day", () => {
    expect(projectTotal(days([1, 2, 3, 4, 5]), { until: "2026-06-30" })).toBeNull();
    expect(projectTotal(days([1, 2, 3, 4, 5, 6]), { until: "2026-06-30" })).not.toBeNull();
    expect(projectTotal(days([5]), { until: "2026-06-02" })).toBeNull();
    expect(projectTotal([], { until: "2026-06-30" })).toBeNull();
    expect(projectTotal(days([null, null, null]), { until: "2026-06-05" })).toBeNull();
  });

  it("guesses a day that is missing rather than count it as 0", () => {
    const total = projectTotal(days([10, null, 10, 10]), { until: "2026-06-04" });
    expect(total?.middle).toBe(40);
  });

  it("is the sum once all is counted, and never less than what is counted already", () => {
    expect(projectTotal(days([1, 2, 3]), { until: "2026-06-03" })).toEqual({
      low: 6,
      middle: 6,
      high: 6,
    });
    const wild = projectTotal(days([0, 0, 90]), { until: "2026-06-10" });
    expect(wild?.low).toBe(90);
  });

  it("leaves out rows after the end", () => {
    expect(projectTotal(days([1, 2, 3, 50]), { until: "2026-06-03" })?.middle).toBe(6);
  });
});

describe("rollingSum", () => {
  it("starts when a whole span is there, and has no sum over a gap", () => {
    expect(rollingSum([1, 2, 3, 4], 3)).toEqual([null, null, 6, 9]);
    expect(rollingSum([1, null, 3, 4, 5], 2)).toEqual([null, null, null, 7, 9]);
    expect(rollingSum([1, 2], 1)).toEqual([1, 2]);
    expect(() => rollingSum([1], 0)).toThrow(RangeError);
  });
});

describe("contributionOf", () => {
  it("adds up to the rounded total", () => {
    const parts = [
      { key: "price", before: 0, now: 1.4 },
      { key: "amount", before: 0, now: 1.4 },
      { key: "mix", before: 0, now: 1.4 },
    ];
    const rows = contributionOf(parts);
    expect(rows.map(({ amount }) => amount)).toEqual([2, 1, 1]);
    expect(add(rows.map(({ share }) => share))).toBeCloseTo(1, 10);
  });

  it("gives equal causes equal shares, however the amounts are rounded", () => {
    const parts = ["price", "amount", "mix"].map((key) => ({ key, before: 0, now: 1.4 }));
    for (const { share } of contributionOf(parts)) expect(share).toBeCloseTo(1 / 3, 10);
    const pulling = contributionOf([
      { key: "more", before: 0, now: 30 },
      { key: "less", before: 10, now: 0 },
    ]);
    expect(pulling.map(({ share }) => share)).toEqual([1.5, -0.5]);
  });

  it("does so for falls, for halves and for hundreds", () => {
    const amounts = (changes: readonly number[], round?: number) =>
      contributionOf(
        changes.map((now, i) => ({ key: String(i), before: 0, now })),
        { round },
      ).map(({ amount }) => amount);
    expect(add(amounts([-1.4, -1.4, -1.4]))).toBe(-4);
    expect(add(amounts([-0.25, -0.25]))).toBe(-1);
    expect(amounts([0.1, 0.2, -0.3])).toEqual([0, 0, 0]);
    expect(amounts([140, 140, 140], -2)).toEqual([200, 100, 100]);
    expect(amounts([0.14, 0.14, 0.14], 1)).toEqual([0.2, 0.1, 0.1]);
  });

  it("shows causes that cancel each other, without a share of nothing", () => {
    const rows = contributionOf([
      { key: "more", before: 0, now: 40 },
      { key: "less", before: 40, now: 0 },
    ]);
    expect(rows).toEqual([
      { key: "more", amount: 40, share: null },
      { key: "less", amount: -40, share: null },
    ]);
  });

  it("gives no shares while a part isn't known", () => {
    const rows = contributionOf([
      { key: "a", before: 1, now: 3 },
      { key: "b", before: null, now: 3 },
    ]);
    expect(rows).toEqual([
      { key: "a", amount: 2, share: null },
      { key: "b", amount: null, share: null },
    ]);
  });
});

describe("roundShares", () => {
  it("adds up to 100", () => {
    expect(roundShares([1, 1, 1])).toEqual([34, 33, 33]);
    expect(roundShares([1, 1, 1], 1)).toEqual([33.4, 33.3, 33.3]);
    expect(roundShares([0.5, 0.25, 0.25])).toEqual([50, 25, 25]);
    expect(roundShares([0, 8])).toEqual([0, 100]);
  });

  it("has no shares without a whole", () => {
    expect(roundShares([0, 0])).toBeNull();
    expect(roundShares([])).toBeNull();
    expect(roundShares([5, -1])).toBeNull();
    expect(roundShares([5, null])).toBeNull();
  });
});

describe("suppressSmall", () => {
  const shown = (
    cells: readonly (number | null)[],
    options?: Parameters<typeof suppressSmall>[1],
  ) => suppressSmall(cells, options).map(({ value, hidden }) => (hidden ? "hidden" : value));

  it("hides a second cell, or the total would give the first away", () => {
    expect(shown([3, 20, 9, 14])).toEqual(["hidden", 20, "hidden", 14]);
    expect(shown([3, 20, 9, 14], { total: false })).toEqual(["hidden", 20, 9, 14]);
    expect(shown([3, 4, 9])).toEqual(["hidden", "hidden", 9]);
  });

  it("hides one more when the total leaves a single answer", () => {
    // 1 and 1 are the only two counts that make 2.
    expect(shown([1, 1, 9, 30])).toEqual(["hidden", "hidden", "hidden", 30]);
    expect(shown([4, 4, 4, 9])).toEqual(["hidden", "hidden", "hidden", "hidden"]);
  });

  it("leaves nobody and nothing known as they are", () => {
    expect(shown([0, 12, null])).toEqual([0, 12, null]);
    expect(shown([0, 3, 12])).toEqual([0, "hidden", "hidden"]);
    expect(shown([0, 3])).toEqual(["hidden", "hidden"]);
    expect(shown([])).toEqual([]);
  });

  it("takes another limit", () => {
    expect(shown([8, 20, 30], { below: 10 })).toEqual(["hidden", "hidden", 30]);
    expect(shown([3, 20, 30], { below: 3 })).toEqual([3, 20, 30]);
  });
});
