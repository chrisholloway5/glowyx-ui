import { describe, expect, it } from "vitest";
import { controlLimits, controlSignals } from "./control-chart-signals.js";

const ten = [10, 12, 11, 13, 10, 12, 11, 13, 10, 12];

describe("controlLimits", () => {
  it("matches a case worked out by hand", () => {
    // The mean is 114 / 10 = 11.4. Neighbours differ by 2 1 2 3 2 1 2 3 2, which is 18 / 9 = 2 on average.
    const [first] = controlLimits(ten);
    expect(first?.center).toBeCloseTo(11.4, 10);
    expect(first?.high).toBeCloseTo(11.4 + 2.66 * 2, 10);
    expect(first?.low).toBeCloseTo(11.4 - 2.66 * 2, 10);
  });

  it("wants ten values, and doesn't count a missing one", () => {
    expect(controlLimits(ten.slice(0, 9)).every((limits) => limits === null)).toBe(true);
    expect(controlLimits([...ten.slice(0, 9), null])[0]).toBeNull();
    expect(controlLimits([null, ...ten])[0]).not.toBeNull();
  });

  it("isn't moved by rows after the baseline", () => {
    const drifting = [...ten, 30, 40, 50];
    expect(controlLimits(drifting, { baselineRows: 10 })[12]).toEqual(controlLimits(ten)[0]);
    expect(controlLimits(drifting)[12]).not.toEqual(controlLimits(ten)[0]);
  });

  it("gives a mean of more values narrower limits", () => {
    const counts = [4, 4, 4, 4, 4, 4, 4, 4, 4, 16];
    const limits = controlLimits(ten, { kind: "mean", counts });
    const widthAt = (row: number) => (limits[row]?.high ?? 0) - (limits[row]?.low ?? 0);
    expect(widthAt(0) / widthAt(9)).toBeCloseTo(2, 10);
    // With one count for all it is the case above.
    const even = controlLimits(ten, { kind: "mean", counts: ten.map(() => 5) });
    expect(even[0]?.high).toBeCloseTo(11.4 + 2.66 * 2, 10);
  });

  it("keeps the limits of a share within 0 and 1", () => {
    const shares = ten.map((_, i) => (i % 2 ? 0.02 : 0));
    const limits = controlLimits(shares, { kind: "share", counts: ten.map((_, i) => 50 + 50 * i) });
    // 0.02 of 100, 200 … 500: 50 × 0.02 × (2 + 4 + 6 + 8 + 10) = 30 of 2,750.
    const center = 30 / 2750;
    expect(limits[0]?.center).toBeCloseTo(center, 10);
    expect(limits[0]?.high).toBeCloseTo(center + 3 * Math.sqrt((center * (1 - center)) / 50), 10);
    expect(limits.every((own) => own?.low === 0)).toBe(true);
    const most = controlLimits(
      ten.map((_, i) => (i % 2 ? 0.99 : 1)),
      {
        kind: "share",
        counts: ten.map(() => 20),
      },
    );
    expect(most[0]?.high).toBe(1);
  });

  it("has no limits for a row without its count", () => {
    const counts = [...ten.map(() => 50), null];
    const limits = controlLimits([...ten.map(() => 0.1), 0.1], { kind: "share", counts });
    expect(limits[10]).toBeNull();
    expect(limits[9]).not.toBeNull();
  });
});

describe("controlSignals", () => {
  const limits = { center: 0, low: -3, high: 3 };

  it("marks what is beyond a limit, and not what is on it", () => {
    expect(controlSignals([0, 3, 3.1, -4], limits)).toEqual([[], [], ["outside"], ["outside"]]);
    expect(controlSignals([0.1 + 0.2], { center: 0, low: 0, high: 0.3 })).toEqual([[]]);
  });

  it("marks eight on one side, and not seven", () => {
    const seven = [-1, 1, 1, 1, 1, 1, 1, 1, -1];
    expect(controlSignals(seven, limits).flat()).toEqual([]);
    const eight = [-1, 1, 1, 1, null, 1, 1, 1, 1, 1, -1];
    const marked = controlSignals(eight, limits).map((list) => list.length);
    expect(marked).toEqual([0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0]);
    // One on the centre ends it.
    expect(controlSignals([1, 1, 1, 1, 0, 1, 1, 1, 1], limits).flat()).toEqual([]);
  });

  it("marks six in a row that rise or fall", () => {
    expect(controlSignals([0, 1, 2, 3, 4], null, ["trend"]).flat()).toEqual([]);
    const falling = controlSignals([1, 5, 4, 3, 2, 1, 0, 0], null, ["trend"]);
    expect(falling.map((list) => list.length)).toEqual([0, 1, 1, 1, 1, 1, 1, 0]);
  });

  it("gives a value all that is true of it", () => {
    const values = [1, 1, 1, 1, 1, 1, 1, 9];
    expect(controlSignals(values, limits)[7]).toEqual(["outside", "run"]);
    expect(controlSignals(values, limits, ["run"])[7]).toEqual(["run"]);
    expect(controlSignals(values, null)).toEqual(values.map(() => []));
  });
});
