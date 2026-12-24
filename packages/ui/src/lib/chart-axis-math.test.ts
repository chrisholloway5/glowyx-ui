import { describe, expect, it } from "vitest";
import {
  alignedScales,
  axisTexts,
  centredInside,
  firstLabels,
  fitLabels,
  footHeight,
  labelRoom,
  longestText,
} from "./chart-axis-math.js";

describe("axisTexts", () => {
  it("gives even steps the same digits, and powers their own", () => {
    expect(axisTexts([0, 0.5, 1], "linear", "en-US")).toEqual(["0", "0.5", "1"]);
    expect(axisTexts([0.001, 1, 1000], "log", "en-US")).toEqual(["0.001", "1", "1K"]);
  });
});

describe("longestText", () => {
  it("counts full-width characters twice", () => {
    expect(longestText(["12,345", "東京都庁"])).toBe(8);
    expect(longestText([])).toBe(0);
  });
});

describe("alignedScales", () => {
  it("puts both zeros on one line, with the same number of ticks", () => {
    const [money, share] = alignedScales([1200, 4100], [-4, 12], 4);
    expect(money.at(0)).toBeCloseTo(share.at(0), 9);
    expect(money.ticks).toHaveLength(share.ticks.length);
    for (const [scale, values] of [
      [money, [1200, 4100]],
      [share, [-4, 12]],
    ] as const) {
      expect(scale.domain[0]).toBeLessThanOrEqual(Math.min(0, ...values));
      expect(scale.domain[1]).toBeGreaterThanOrEqual(Math.max(...values));
    }
  });

  it("copes without values and with zeros alone", () => {
    for (const scale of alignedScales([], [null, 0], 4)) {
      expect(scale.ticks.every(Number.isFinite)).toBe(true);
    }
  });
});

describe("fitLabels", () => {
  const places = [0, 20, 40, 60, 80, 100];

  it("never lets two labels touch, and always shows the last", () => {
    for (const axis of [60, 120, 250, 700]) {
      const widths = [40, 90, 30, 60, 45, 70];
      const shown = fitLabels(places, widths, axis) ?? [];
      expect(shown.at(-1)).toBe(5);
      const spans = shown.map((i) => {
        const width = widths[i] as number;
        const left = Math.max(
          0,
          Math.min(axis - width, ((places[i] as number) / 100) * axis - width / 2),
        );
        return [left, left + width] as const;
      });
      for (let n = 1; n < spans.length; n++) {
        expect(spans[n]?.[0]).toBeGreaterThanOrEqual((spans[n - 1]?.[1] as number) + 8);
      }
    }
    expect(fitLabels(places, Array(6).fill(20), 700)).toHaveLength(6);
  });

  it("waits for an axis with a width", () => {
    expect(fitLabels(places, Array(6).fill(20), 0)).toBeNull();
    expect(fitLabels([], [], 100)).toEqual([]);
  });

  it("shows six at most before a browser has measured", () => {
    expect(firstLabels(4)).toEqual([0, 1, 2, 3]);
    expect(firstLabels(365).length).toBeLessThanOrEqual(6);
    expect(firstLabels(365).at(-1)).toBe(364);
  });
});

describe("labelRoom", () => {
  it("shares the least gap between two labels", () => {
    expect(labelRoom([0, 30, 100], [0, 1, 2])).toBe(20);
    expect(labelRoom([50], [0])).toBe(100);
  });
});

describe("centredInside", () => {
  it("writes the shift that keeps a label in its box", () => {
    expect(centredInside(25)).toBe("max(100cqi * -0.25, min(-50%, 100cqi * 0.75 - 100%))");
    expect(centredInside(100, "20rem")).toBe("max(20rem * -1, min(-50%, 20rem * 0 - 100%))");
  });
});

describe("footHeight", () => {
  it("adds up what stands below a plot", () => {
    expect(footHeight({})).toBe(1.5);
    expect(footHeight({ labels: "none" })).toBe(0);
    expect(footHeight({ labels: "all", icons: true, groups: true, title: true })).toBe(6);
    expect(footHeight({ majors: true })).toBe(2.5);
    expect(footHeight({ angle: 45 })).toBe(4);
  });
});
