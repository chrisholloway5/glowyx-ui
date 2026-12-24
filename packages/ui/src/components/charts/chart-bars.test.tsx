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

  it("lies in a horizontal chart", () => {
    render(chart({}, { orientation: "horizontal" }));
    expect(bars()[0]?.style.width).toBe("66.667%");
    expect(bars()[0]?.style.left).toBe("33.333%");
  });
});
