import { describe, expect, it } from "vitest";
import { type CohortRow, cohortSeries, readCohorts } from "./cohort-chart-math.js";

const data: CohortRow[] = [
  { label: "Jan", size: 100, values: [100, 50, 40, 30] },
  { label: "Feb", size: 300, values: [300, 210, 150] },
  { label: "Mar", size: 200, values: [200, 20] },
];
const kinds = (rows: readonly CohortRow[], options = {}) =>
  readCohorts(rows, options).cells.map((row) =>
    row.map(({ kind, running }) => (running ? "running" : kind)).join(" "),
  );

describe("readCohorts", () => {
  it("weighs the average by size, and counts only cohorts that got there", () => {
    const { average } = readCohorts(data);
    expect(average[0]).toBe(1);
    expect(average[1]).toBeCloseTo(280 / 600);
    expect(average[2]).toBeCloseTo(190 / 400);
    expect(average[3]).toBe(0.3);
  });

  it("leaves the running period out of the average, but for a cohort that has finished it", () => {
    const { average } = readCohorts(data, { partialLast: true });
    expect(average[1]).toBeCloseTo(260 / 400);
    expect(average[2]).toBe(0.4);
    expect(average[3]).toBeNull();
    expect(kinds(data, { partialLast: true })).toEqual([
      "value value value running",
      "value value running future",
      "value running future future",
    ]);
  });

  it("knows which period runs in a table that was cut off, in either order", () => {
    const cut = [
      { label: "Nov", size: 10, values: [10, 8, 7] },
      { label: "Dec", size: 10, values: [10, 8, 6] },
      { label: "Jan", size: 10, values: [10, 9] },
    ];
    const seen = ["value value value", "value value running", "value running future"];
    expect(kinds(cut, { partialLast: true })).toEqual(seen);
    expect(kinds([...cut].reverse(), { partialLast: true })).toEqual([...seen].reverse());
  });

  it("tells what is missing from what is still to come", () => {
    expect(
      kinds([
        { label: "A", size: 5, values: [5, null, 3, null, null] },
        { label: "B", size: 5, values: [5, Number.NaN, 2] },
        { label: "C", size: 5, values: [] },
      ]),
    ).toEqual(["value missing value", "value missing value", "future future future"]);
  });

  it("has no share of nobody, and passes 100% when people come back", () => {
    const view = readCohorts([
      { label: "A", size: 0, values: [0, 0] },
      { label: "B", size: 10, values: [10, 12] },
    ]);
    expect(view.cells[0]?.map(({ kind }) => kind)).toEqual(["none", "none"]);
    expect(view.average).toEqual([1, 1.2]);
  });

  it("takes the plain mean of counts", () => {
    expect(readCohorts(data, { show: "count" }).average).toEqual([200, 280 / 3, 95, 30]);
  });

  it("holds nothing of nothing", () => {
    expect(readCohorts([])).toEqual({ cells: [], average: [], oldestFirst: true });
  });
});

describe("cohortSeries", () => {
  it("gives the average and the newest cohorts, with gaps for the future", () => {
    const curves = cohortSeries(data, { newest: 2 });
    expect(curves.index).toBe("period");
    expect(curves.series).toEqual([
      { key: "average", label: "Average" },
      { key: "cohort-2", label: "Mar" },
      { key: "cohort-1", label: "Feb" },
    ]);
    expect(curves.data[2]).toEqual({
      period: 2,
      average: 190 / 400,
      "cohort-2": null,
      "cohort-1": 0.5,
    });
  });

  it("finds the newest ones at the other end, too, and ends before the running period", () => {
    const curves = cohortSeries([...data].reverse(), { newest: 1, partialLast: true });
    expect(curves.series[1]?.label).toBe("Mar");
    expect(curves.data.map((row) => row["cohort-0"])).toEqual([1, null, null, null]);
  });
});
