import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { stackValues } from "../../lib/chart-shapes.js";
import { ChartBars, type ChartBarsProps } from "./chart-bars.js";
import { ChartFrame, type ChartFrameProps, ChartPlot } from "./chart-frame.js";

const rows = [
  { month: "Jan", a: 1000, b: -200 },
  { month: "Feb", a: 0.1, b: 0 },
  { month: "Mar", a: null, b: 500 },
];
type Row = (typeof rows)[number];
const chart = (bars: ChartBarsProps = {}, props: Partial<ChartFrameProps<Row>> = {}) => (
  <ChartFrame
    data={rows}
    index="month"
    series={[
      { key: "a", label: "A" },
      { key: "b", label: "B" },
    ]}
    mode="band"
    swatch="bar"
    label="Shop"
    locale="en-US"
    animate="none"
    {...props}
  >
    <ChartPlot>
      <ChartBars {...bars} />
    </ChartPlot>
  </ChartFrame>
);
const bars = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-slot="chart-frame-bar"]'));
const labels = () =>
  Array.from(
    document.querySelectorAll<HTMLElement>('[data-slot="chart-frame-bar-label"]'),
    (label) => label.textContent,
  );

describe("ChartBars", () => {
  it("draws a tiny value at 2px, and a zero not at all", () => {
    render(chart());
    const [, , tiny, zero, last] = bars();
    expect(tiny?.style.minHeight).toBe("2px");
    expect(zero?.style.minHeight).toBe("");
    expect(zero?.style.height).toBe("0%");
    expect(last?.dataset.series).toBe("b");
    expect(bars()).toHaveLength(5);
  });

  it("grows down from the baseline below zero", () => {
    render(chart());
    const [up, down] = bars();
    expect(up?.dataset.sign).toBe("positive");
    expect(down?.dataset.sign).toBe("negative");
    // The axis is from -500 to 1,000, so zero is at a third from below.
    expect(up?.style.bottom).toBe("33.333%");
    expect(down?.style.top).toBe("66.667%");
  });

  it("draws a span across zero as one bar", () => {
    render(
      chart({
        keys: ["a"],
        spans: [[{ from: -400, to: 800 }, null, null]],
      }),
    );
    expect(bars()).toHaveLength(1);
    expect(bars()[0]?.style.height).toBe("80%");
  });

  it("stacks what the frame spans, up and down", () => {
    render(
      chart(
        { layout: "stacked", labels: "auto" },
        {
          spans: (shown) =>
            stackValues(
              shown.map((s) => rows.map((row) => (s === 0 ? row.a : row.b))),
              { offset: "sign" },
            ),
        },
      ),
    );
    const [up, down] = bars();
    expect(up?.style.bottom).toBe(down ? `${100 - Number.parseFloat(down.style.top)}%` : "");
    expect(labels()).toEqual(["1,000", "-200", "0.1", "500"]);
  });

  it("writes labels, tones and rows that stand back", () => {
    render(
      chart({
        labels: "outside",
        toneAt: (series) => (series === 1 ? "down" : null),
        dim: (row) => row === 0,
      }),
    );
    expect(labels()).toEqual(["1,000", "-200", "0.1", "0", "500"]);
    expect(bars()[1]?.dataset.tone).toBe("down");
    expect(document.querySelectorAll('[data-slot="chart-frame-group"].opacity-30')).toHaveLength(1);
  });

  it("lays them over each other in one place", () => {
    render(chart({ layout: "overlaid", fill: "soft", labels: "outside" }));
    const [first] = document.querySelectorAll<HTMLElement>('[data-slot="chart-frame-group"]');
    expect(first?.querySelectorAll(".col-start-1.row-start-1")).toHaveLength(2);
    // Both from zero, and each with its own value.
    expect(bars()[0]?.style.bottom).toBe("33.333%");
    expect(labels()).toEqual(["1,000", "-200", "0.1", "0", "500"]);
  });

  it("fills them with their pattern, or with one look for all", () => {
    const looks = () =>
      new Set(bars().map((bar) => bar.className.match(/bg-\S+/g)?.join(" "))).size;
    const above = { data: rows.slice(0, 1) };
    const { rerender } = render(chart({}, above));
    expect(looks()).toBe(2);
    rerender(chart({ fill: "solid" }, above));
    expect(looks()).toBe(1);
  });

  it("fills a stretch of its own, but for a seam", () => {
    const uneven = {
      index: "from" as never,
      data: [
        { from: 0, a: 1, b: 2 },
        { from: 10, a: 3, b: 4 },
      ] as never,
      indexScale: "number",
      extents: [
        [0, 10],
        [10, 40],
      ],
    } as const;
    const { rerender } = render(chart({ barSize: "full" }, uneven));
    const groups = () =>
      Array.from(
        document.querySelectorAll<HTMLElement>('[data-slot="chart-frame-group"]'),
        ({ style }) => [style.left, style.width],
      );
    expect(groups()[1]).toEqual([
      "calc(25% + (0.5 * min(1px, 18.75%)))",
      "calc(75% - min(1px, 18.75%))",
    ]);
    rerender(chart({ barSize: "full", gap: 0 }, uneven));
    expect(groups()).toEqual([
      ["0%", "25%"],
      ["25%", "75%"],
    ]);
  });

  it("lies in a horizontal chart", () => {
    render(chart({}, { orientation: "horizontal" }));
    expect(bars()[0]?.style.width).toBe("66.667%");
    expect(bars()[0]?.style.left).toBe("33.333%");
  });
});
