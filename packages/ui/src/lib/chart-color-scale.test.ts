import { type Color, clampRgb, parse, wcagContrast } from "culori";
import { describe, expect, expectTypeOf, it } from "vitest";
import { type ColorScaleOptions, colorSteps, noValueFill } from "./chart-color-scale.js";

const upTo = (last: number) => Array.from({ length: last + 1 }, (_, i) => i);
const seven = [1, 2, 3, 4, 5, 6, 7];
/** The numbers of the theme's colours that a scale takes. */
const picks = (colors: readonly string[]) =>
  colors.map((color) => Number(/-(\d),/.exec(color)?.[1]));

/** The milliseconds of the fastest of five runs: the others also measure what else the machine does. */
function fastest(run: () => void): number {
  const times = Array.from({ length: 5 }, () => {
    const before = performance.now();
    run();
    return performance.now() - before;
  });
  return Math.min(...times);
}

describe("colorSteps", () => {
  it("makes five steps of the same width from the least to the most", () => {
    const scale = colorSteps([0, 100, 20]);
    expect(scale.edges).toEqual([0, 20, 40, 60, 80, 100]);
    expect(scale.colors).toHaveLength(5);
    expect(scale.onColors).toHaveLength(5);
    expect(scale.colors[0]).toBe("var(--chart-scale-2, oklch(0.838 0.079 265))");
    expect(scale.onColors[0]).toBe("var(--chart-scale-on-2, oklch(0 0 0))");
  });

  it("meets at the edges with no gap: a value on one belongs to the step above", () => {
    const { stepOf } = colorSteps([0, 100]);
    expect([0, 19.999, 20, 39.9, 40, 80, 100].map(stepOf)).toEqual([0, 0, 1, 1, 2, 4, 4]);
  });

  it("keeps a value past an end in that end's step", () => {
    const { stepOf } = colorSteps([0, 100]);
    expect([-50, 900].map(stepOf)).toEqual([0, 4]);
  });

  it("gives no step to what is missing", () => {
    const { stepOf, edges } = colorSteps([
      null,
      0,
      undefined,
      Number.NaN,
      10,
      Number.POSITIVE_INFINITY,
    ]);
    expect([null, undefined, Number.NaN, Number.NEGATIVE_INFINITY].map(stepOf)).toEqual([
      null,
      null,
      null,
      null,
    ]);
    expect(edges).toEqual([0, 2, 4, 6, 8, 10]);
  });

  it.each([[[7]], [[7, 7, 7]], [[0, 0]], [[-3, null, -3]]])(
    "gives equal values one step: %j",
    (values) => {
      for (const method of ["equal", "quantile", "sqrt"] as const) {
        const scale = colorSteps(values, { method });
        expect(scale.colors).toHaveLength(1);
        expect(scale.edges).toEqual([values[0], values[0]]);
        expect(scale.stepOf(values[0])).toBe(0);
      }
    },
  );

  it.each([[[]], [[null, undefined, Number.NaN]]])(
    "has one step and nothing to write for %j",
    (values) => {
      for (const type of ["sequential", "diverging"] as const) {
        const scale = colorSteps(values, { type });
        expect(scale.colors).toHaveLength(1);
        expect(scale.edges).toEqual([]);
        expect(scale.stepOf(5)).toBe(0);
      }
    },
  );

  it("writes borders without float noise", () => {
    expect(colorSteps([0, 1]).edges).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
    expect(colorSteps([-100, 150]).edges).toEqual([-100, -50, 0, 50, 100, 150]);
    const { stepOf } = colorSteps([0, 1]);
    // 0.1 + 0.2 is a hair past 0.3, and 0.6 may be a hair before 3 * 0.2.
    expect([0.2, 0.6, 1 - 0.4, 0.8].map(stepOf)).toEqual([1, 3, 3, 4]);
  });

  it("makes low steps narrow with sqrt, for counts", () => {
    expect(colorSteps([0, 100], { method: "sqrt" }).edges).toEqual([0, 4, 16, 36, 64, 100]);
  });

  describe("by quantile", () => {
    it("gives each step about as many values", () => {
      const { edges, stepOf } = colorSteps(upTo(99), { method: "quantile" });
      expect(edges).toEqual([0, 20, 40, 60, 80, 99]);
      expect(stepOf(20)).toBe(1);
    });

    it("doesn't let one outlier leave all others in one step", () => {
      const values = [...upTo(19), 1_000_000];
      const used = (method: "equal" | "quantile") => {
        const { stepOf } = colorSteps(values, { method });
        return new Set(values.map(stepOf)).size;
      };
      expect(used("equal")).toBe(2);
      expect(used("quantile")).toBe(5);
    });

    it("keeps equal values together, and still tells the others apart", () => {
      const values = [...Array.from({ length: 90 }, () => 0), 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const { stepOf, edges } = colorSteps(values, { method: "quantile" });
      expect(new Set(values.map(stepOf)).size).toBe(5);
      expect(edges[1]).toBe(1);
      const lots = [1, 2, ...Array.from({ length: 90 }, () => 3)];
      expect(new Set(lots.map(colorSteps(lots, { method: "quantile" }).stepOf)).size).toBe(3);
    });

    it("makes a step for each value when there are few", () => {
      const { edges, colors, stepOf } = colorSteps([3, 1, 3, 2], { method: "quantile" });
      expect(edges).toEqual([1, 2, 3, 3]);
      expect(picks(colors)).toEqual([2, 4, 6]);
      expect([1, 2, 3].map(stepOf)).toEqual([0, 1, 2]);
    });
  });

  describe("with thresholds", () => {
    it("takes them for the borders, in order, in place of steps and method", () => {
      const scale = colorSteps([0, 35], { thresholds: [30, 10, 20, 10], steps: 7, method: "sqrt" });
      expect(scale.edges).toEqual([0, 10, 20, 30, 35]);
      expect(scale.colors).toHaveLength(4);
      expect([9, 10, 30].map(scale.stepOf)).toEqual([0, 1, 3]);
    });

    it("leaves a step without values open, and keeps its place in the scale", () => {
      const scale = colorSteps([12, 15], { thresholds: [10, 20] });
      expect(scale.edges).toEqual([Number.NEGATIVE_INFINITY, 10, 20, Number.POSITIVE_INFINITY]);
      expect(scale.stepOf(12)).toBe(1);
      expect(colorSteps([], { thresholds: [10] }).edges).toEqual([
        Number.NEGATIVE_INFINITY,
        10,
        Number.POSITIVE_INFINITY,
      ]);
    });

    it("takes six at most, and none that isn't a number", () => {
      const scale = colorSteps(upTo(100), { thresholds: [...upTo(20).slice(1), Number.NaN] });
      expect(scale.edges).toEqual([0, 1, 2, 3, 4, 5, 6, 100]);
      expect(picks(scale.colors)).toEqual(seven);
      expect(colorSteps([0, 100], { thresholds: [Number.NaN] }).edges).toHaveLength(6);
    });

    it("gives the step around the midpoint the neutral colour", () => {
      const colorsOf = (...thresholds: number[]) =>
        picks(colorSteps([-50, 50], { type: "diverging", thresholds }).colors);
      expect(colorsOf(-10, 10)).toEqual([2, 4, 6]);
      expect(colorsOf(0)).toEqual([2, 6]);
      expect(colorsOf(-10, 0, 10)).toEqual([1, 3, 5, 7]);
      expect(colorsOf(-10, 10, 20, 30)).toEqual([3, 4, 5, 6, 7]);
      expect(colorsOf(10, 20, 30, 40, 45)).toEqual([4, 5, 6, 7]);
      expect(colorsOf(-9, -8, 0, 8, 9, 10)).toEqual([1, 2, 3, 5, 6, 7]);
    });
  });

  describe("diverging", () => {
    it("reaches equally far on both sides of the midpoint", () => {
      const { edges, colors } = colorSteps([-10, 50], { type: "diverging" });
      expect(edges).toEqual([-50, -30, -10, 10, 30, 50]);
      expect(picks(colors)).toEqual([2, 3, 4, 5, 6]);
      expect(colorSteps([90, 120], { type: "diverging", midpoint: 100, steps: 3 }).edges).toEqual([
        77.5, 92.5, 107.5, 122.5,
      ]);
    });

    it("weighs the same distance the same, also on a border", () => {
      for (const method of ["equal", "quantile", "sqrt"] as const) {
        for (const midpoint of [0, 0.1, 40]) {
          for (const steps of [3, 5, 7] as const) {
            const values = [-7, -3, -1, 0, 0.5, 2, 5, 10].map((value) => value + midpoint);
            const { stepOf, edges, colors } = colorSteps(values, {
              type: "diverging",
              method,
              midpoint,
              steps,
            });
            const strength = (distance: number) => {
              const step = stepOf(midpoint + distance) as number;
              return Math.abs((picks(colors)[step] as number) - 4);
            };
            for (const distance of [...values, ...edges.map((edge) => edge - midpoint)]) {
              expect(strength(distance)).toBe(strength(-distance));
            }
            expect(strength(0)).toBe(0);
          }
        }
      }
    });

    it("never calls a value away from the midpoint neutral for want of others", () => {
      for (const method of ["equal", "quantile", "sqrt"] as const) {
        const { stepOf, colors } = colorSteps([5, -5], { type: "diverging", method });
        const [up, down] = [5, -5].map((value) => picks(colors)[stepOf(value) as number]);
        expect(up).toBeGreaterThan(4);
        expect(down).toBeLessThan(4);
      }
      expect(picks(colorSteps([0, 0], { type: "diverging" }).colors)).toEqual([4]);
    });
  });

  describe("without a domain", () => {
    it("meets at round numbers, so that a legend can be read", () => {
      expect(colorSteps([0, 98]).edges).toEqual([0, 20, 40, 60, 80, 100]);
      expect(colorSteps([3.27, 97.81]).edges).toEqual([0, 20, 40, 60, 80, 100]);
      expect(colorSteps([-3, -1]).edges).toEqual([-3, -2.5, -2, -1.5, -1, -0.5]);
      expect(colorSteps([-10, 47], { type: "diverging" }).edges).toEqual([
        -50, -30, -10, 10, 30, 50,
      ]);
    });

    it("keeps the ends with sqrt, whose narrow steps they would swallow", () => {
      expect(colorSteps([0, 1234], { method: "sqrt" }).edges).toEqual([0, 50, 200, 440, 790, 1234]);
    });

    it("keeps every step and every value in it, whatever the range", () => {
      for (let i = 1; i < 300; i++) {
        const values = [((i * 37.7) % 91) - 40, ((i * 37.7) % 91) - 40 + 1.1 ** (i % 150)];
        for (const steps of [3, 5, 7] as const) {
          for (const method of ["equal", "sqrt"] as const) {
            const { edges, colors, stepOf } = colorSteps(values, { steps, method });
            expect(colors).toHaveLength(steps);
            for (const value of values) {
              const step = stepOf(value) as number;
              expect(value).toBeGreaterThanOrEqual(edges[step] as number);
              expect(value).toBeLessThanOrEqual(edges[step + 1] as number);
            }
          }
        }
      }
    });
  });

  it("keeps a domain as it is given", () => {
    expect(colorSteps([5], { domain: [0, 98] }).edges).toEqual([0, 19.6, 39.2, 58.8, 78.4, 98]);
  });

  it("keeps its edges in order when the furthest value is a border itself", () => {
    const { edges } = colorSteps([75.50990370751089, 4.364034460734615], {
      type: "diverging",
      method: "quantile",
      steps: 3,
    });
    expect([...edges].sort((a, b) => a - b)).toEqual(edges);
  });

  it("takes a domain in place of the values' own ends, and shows where values go past it", () => {
    expect(colorSteps([0.2], { type: "diverging", domain: [-1, 1] }).edges).toEqual([
      -1, -0.6, -0.2, 0.2, 0.6, 1,
    ]);
    const cohort = colorSteps([0.4, 1.3], { domain: [1, 0] });
    expect(cohort.edges).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1.3]);
    expect(cohort.stepOf(1.3)).toBe(4);
    expect(colorSteps([], { domain: [0, 10] }).edges).toHaveLength(6);
    expect(colorSteps([0, 5], { domain: [Number.NaN, 10] }).edges.at(-1)).toBe(5);
  });

  it("holds for huge, tiny and nearly equal numbers", () => {
    expect(colorSteps([-1.7e308, 1.7e308]).edges[3]).toBeCloseTo(3.4e307, -300);
    for (const values of [
      [-1.7e308, 1.7e308],
      [1e-300, 5e-300],
      [1e15, 1e15 + 1],
      [0.1 + 0.2, 0.3],
    ]) {
      for (const method of ["equal", "quantile", "sqrt"] as const) {
        const { edges, colors, stepOf } = colorSteps(values, { method });
        expect(edges).toHaveLength(colors.length + 1);
        for (let i = 1; i < edges.length; i++) {
          expect(edges[i]).toBeGreaterThanOrEqual(edges[i - 1] as number);
        }
        expect(stepOf(values[0])).not.toBeNull();
      }
    }
  });

  it("measures and sorts 100,000 values in a moment, by any method", () => {
    const values = Array.from({ length: 100_000 }, (_, i) => (i * 7919) % 10_007);
    for (const method of ["equal", "quantile", "sqrt"] as const) {
      const time = fastest(() => {
        const { stepOf } = colorSteps(values, { method });
        for (const value of values) stepOf(value);
      });
      // 3 ms measured, and 23 by quantile, which sorts.
      expect(time).toBeLessThan(1000);
    }
  });

  it("refuses a number of steps that has no colours", () => {
    expectTypeOf<4>().not.toExtend<ColorScaleOptions["steps"]>();
    expectTypeOf<"log">().not.toExtend<ColorScaleOptions["method"]>();
  });
});

/** The dark theme's values. The fallbacks are the light ones. */
const dark = {
  sequential: [
    "0.302 0.082 265",
    "0.402 0.116 265",
    "0.501 0.14 265",
    "0.601 0.15 265",
    "0.701 0.14 265",
    "0.8 0.099 265",
    "0.9 0.048 265",
  ],
  diverging: [
    "0.82 0.103 38",
    "0.651 0.105 38",
    "0.481 0.052 38",
    "0.312 0.004 265",
    "0.481 0.052 265",
    "0.651 0.105 265",
    "0.82 0.089 265",
  ],
};

describe.each(["sequential", "diverging"] as const)("the %s colours", (type) => {
  const { colors, onColors } = colorSteps([-1, 1], { type, steps: 7 });
  const fallback = (color: string) =>
    clampRgb(parse(color.replace(/^var\([^,]+, (.+)\)$/, "$1")) as Color);
  const lightness = (color: string) => Number(/oklch\(([\d.]+)/.exec(color)?.[1]);

  it("read their text at 4.5:1 or better on every step", () => {
    expect(colors).toHaveLength(7);
    colors.forEach((color, i) => {
      expect(wcagContrast(fallback(color), fallback(onColors[i] as string))).toBeGreaterThanOrEqual(
        4.5,
      );
    });
    // In dark mode the theme gives black or white too, whichever reads.
    for (const color of dark[type]) {
      const rgb = clampRgb(parse(`oklch(${color})`) as Color);
      expect(
        Math.max(wcagContrast(rgb, "white"), wcagContrast(rgb, "black")),
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("differ by lightness alone, on each side of the middle", () => {
    const light = colors.map(lightness);
    const night = dark[type].map((color) => Number.parseFloat(color));
    const from = type === "diverging" ? 3 : 0;
    for (let i = from + 1; i < 7; i++) {
      expect((light[i - 1] as number) - (light[i] as number)).toBeGreaterThan(0.09);
      expect((night[i] as number) - (night[i - 1] as number)).toBeGreaterThan(0.09);
    }
    if (type === "diverging") {
      expect(light).toEqual([...light].reverse());
      expect(night).toEqual([...night].reverse());
    }
  });

  it("each name their own token", () => {
    const name = type === "diverging" ? "chart-diverging" : "chart-scale";
    seven.forEach((n) => {
      expect(colors[n - 1]).toContain(`var(--${name}-${n},`);
      expect(onColors[n - 1]).toContain(`var(--${name}-on-${n},`);
    });
  });
});

describe("noValueFill", () => {
  it("is hatched in forced colours too, where backgrounds go", () => {
    expect(noValueFill).toContain("forced-colors:forced-color-adjust-none");
  });
});
