import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChartFrame, type ChartFrameProps, ChartPlot } from "./chart-frame.js";

const rows = [
  { month: "Jan", quarter: "Q1", sales: 12_345_678 },
  { month: "Feb", quarter: "Q1", sales: 4_000_000 },
  { month: "Mar", quarter: "Q1", sales: 9_000_000 },
  { month: "Apr", quarter: "Q2", sales: 7_000_000 },
];
type Row = (typeof rows)[number];
const chart = (props: Partial<ChartFrameProps<Row>> = {}) => (
  <ChartFrame
    data={rows}
    index="month"
    series={[{ key: "sales", label: "Sales" }]}
    label="Shop"
    locale="en-US"
    animate="none"
    {...props}
  >
    <ChartPlot />
  </ChartFrame>
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="chart-frame-${name}"]`));
const gutter = () => slots("stage-grid")[0]?.style.getPropertyValue("--chart-gutter");
const texts = (name: string) => slots(name).map((each) => each.textContent);

describe("chart axes", () => {
  it("makes room for a number that is written in full", () => {
    render(chart({ axisFormat: { notation: "standard" } }));
    expect(texts("tick").at(-1)).toBe("15,000,000");
    expect(gutter()).toBe("calc(11ch + 0.5rem)");
  });

  it("needs no gutter inside the plot, and none when hidden", () => {
    const { rerender } = render(chart({ valueAxis: { placement: "inside" } }));
    expect(gutter()).toBe("0px");
    expect(slots("tick").length).toBeGreaterThan(2);
    rerender(chart({ valueAxis: { hidden: true } }));
    expect(gutter()).toBe("0px");
    expect(slots("tick")).toHaveLength(0);
    expect(slots("grid-line").length).toBeGreaterThan(2);
  });

  it("stands at the right when asked", () => {
    render(chart({ valueAxis: { side: "end", title: "Dollars" } }));
    expect(gutter()).toBe("0px");
    expect(screen.getAllByText("Dollars").length).toBeGreaterThan(0);
  });

  it("puts a group's name over its own rows", () => {
    render(chart({ mode: "band", indexAxis: { group: "quarter" } }));
    const groups = slots("index-group");
    expect(groups.map((group) => [group.textContent, group.style.left])).toEqual([
      ["Q1", "0%"],
      ["Q2", "75%"],
    ]);
  });

  it("writes the first and the last alone, or none", () => {
    const { rerender } = render(chart({ indexAxis: { labels: "ends" } }));
    expect(texts("index-label")).toEqual(["Jan", "Apr"]);
    rerender(chart({ indexAxis: { labels: "none" } }));
    expect(slots("index-label")).toHaveLength(0);
  });

  it("draws the lines that are asked for", () => {
    const { rerender } = render(chart({ grid: { lines: "none" } }));
    expect(slots("grid-line")).toHaveLength(0);
    rerender(chart({ grid: { lines: "both", dashed: true } }));
    expect(slots("index-line").length).toBeGreaterThan(0);
  });

  it("shows the row and the value one is on", () => {
    render(chart({ guide: "both" }));
    fireEvent.change(screen.getByRole("slider"), { target: { value: "0" } });
    expect(slots("guide")).toHaveLength(1);
    expect(slots("value-guide")).toHaveLength(1);
    expect(texts("index-pill")).toEqual(["Jan"]);
    expect(texts("value-pill")[0]).toBe("12,345,678");
  });

  it("writes days below hours, once each", () => {
    render(
      <ChartFrame
        data={[0, 6, 12, 18, 24, 30, 36].map((hour) => ({
          at: Date.UTC(2026, 0, 5, hour),
          load: hour,
        }))}
        index="at"
        indexScale="time"
        series={[{ key: "load", label: "Load" }]}
        label="Load"
        locale="en-US"
      >
        <ChartPlot />
      </ChartFrame>,
    );
    const days = texts("index-major");
    expect(days.length).toBeGreaterThan(0);
    expect(new Set(days).size).toBe(days.length);
    // Their boxes go by the plot, which isn't mirrored; the words in them by the page.
    for (const day of slots("index-major")) {
      expect(day).toHaveAttribute("dir", "ltr");
      expect(day.querySelector("bdi")).not.toBeNull();
    }
  });
});
