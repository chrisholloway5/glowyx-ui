import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { type ChartBox, ChartBoxes } from "./chart-boxes.js";
import { ChartFrame, ChartPlot } from "./chart-frame.js";

const box = (own: Partial<ChartBox> = {}): ChartBox => ({
  low: 0,
  q1: 40,
  median: 50,
  q3: 60,
  high: 100,
  outliers: [],
  dots: [],
  few: false,
  ...own,
});
const draw = (
  boxes: readonly (ChartBox | null)[],
  props: Partial<Parameters<typeof ChartBoxes>[0]> = {},
) =>
  render(
    <ChartFrame
      data={boxes.map((_, i) => ({ name: `Group ${i}`, value: 100 }))}
      index="name"
      series={[{ key: "value", label: "Value" }]}
      mode="band"
      max={100}
      label="Boxes"
      locale="en-US"
      animate="none"
    >
      <ChartPlot>
        <ChartBoxes
          boxes={[boxes]}
          points={false}
          mean={false}
          notch={false}
          byCount={false}
          {...props}
        />
      </ChartPlot>
    </ChartFrame>,
  );
/** The corners of each box: across it, and from the top. */
const corners = () =>
  Array.from(document.querySelectorAll('[data-slot="chart-frame-box"]'), (path) =>
    [...(path.getAttribute("d") ?? "").matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)].map(
      ([, x, y]) => [Number(x), Number(y)] as const,
    ),
  );

describe("ChartBoxes", () => {
  it("draws a box from quartile to quartile, and none for a missing one", () => {
    draw([box(), null]);
    expect(corners()).toEqual([
      [
        [0, 60],
        [0, 40],
        [100, 40],
        [100, 60],
      ],
    ]);
  });

  it("cuts a notch that is wider than its box at the quartiles", () => {
    // 1.57 boxes over the root of the count: 3.14 to either side, and 15.7.
    draw([box({ count: 100 }), box({ count: 4 })], { notch: true });
    const levels = corners().map((own) => [...new Set(own.map(([, y]) => y))]);
    expect(levels[0]).toEqual([60, 53.14, 50, 46.86, 40]);
    expect(levels[1]).toEqual([60, 50, 40]);
  });

  it("makes a box with four times the values twice as wide", () => {
    draw([box({ count: 400 }), box({ count: 100 })], { byCount: true });
    const widths = corners().map((own) => {
      const across = own.map(([x]) => x);
      return Math.max(...across) - Math.min(...across);
    });
    expect(widths).toEqual([100, 50]);
  });

  it("keeps all dots apart, however many have the same value", () => {
    draw([box({ dots: Array.from({ length: 12 }, () => 50) })], { points: true });
    const places = Array.from(
      document.querySelectorAll<HTMLElement>('[data-slot="chart-frame-dot"]'),
      (dot) => dot.style.left,
    );
    expect(new Set(places).size).toBe(12);
  });
});
