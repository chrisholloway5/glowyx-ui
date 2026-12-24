import { fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DensityChart, type DensityChartProps } from "./density-chart.js";

/** Whole numbers from 1 on, whose percentiles one works out by hand. */
const upTo = (count: number, group = "A") =>
  Array.from({ length: count }, (_, i) => ({ group, ms: i + 1 }));
type Row = ReturnType<typeof upTo>[number];

const chart = (props: Partial<DensityChartProps<Row>> = {}) => (
  <DensityChart
    data={upTo(100)}
    valueKey="ms"
    label="Times"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="density-chart-${name}"]`));
const slider = () => screen.getByRole("slider", { name: "Times" });
const texts = (name: string) => slots(name).map((slot) => slot.textContent);
/** The corners of a drawn line, in percent. */
const corners = (path: Element | undefined) =>
  (path?.getAttribute("d") ?? "")
    .split(/[MLHVZ]/)
    .filter(Boolean)
    .map((pair) => pair.split(" ").map(Number));
const cells = (row: number) =>
  within(screen.getAllByRole("row")[row] as HTMLElement)
    .getAllByRole("cell")
    .map((cell) => cell.textContent);

describe("DensityChart", () => {
  it("draws nothing below a limit, and ends the axis there", () => {
    render(chart({ min: 0, data: [...upTo(100), { group: "A", ms: -5 }] }));
    expect(corners(slots("path")[0])[0]?.[0]).toBe(0);
    expect(Number(slider().getAttribute("min"))).toBe(0);
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(slider().getAttribute("aria-valuetext")).toMatch(/^0 to /);
    // The value beyond the limit isn't counted.
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(/^100 values from 1 to 100/);
  });

  it("runs on past the last value without a limit", () => {
    render(chart());
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(slider().getAttribute("aria-valuetext")).toMatch(/^-/);
  });

  it("ends the cumulative form at exactly 100%", () => {
    render(chart({ type: "cumulative" }));
    expect(corners(slots("path")[0]).length).toBeGreaterThan(50);
    fireEvent.change(slider(), { target: { value: slider().getAttribute("max") } });
    expect(slider().getAttribute("aria-valuetext")).toMatch(/^At or below 1\d\d: .*100%$/);
    expect(texts("tick")).toContain("100%");
  });

  it("says the share at or below a value, and in the other form that around it", () => {
    const { rerender } = render(chart({ type: "cumulative", min: 0, max: 100 }));
    fireEvent.change(slider(), { target: { value: "25" } });
    expect(slider()).toHaveAttribute("aria-valuetext", "At or below 25: Share of values 25%");
    rerender(chart({ min: 0, max: 100 }));
    fireEvent.change(slider(), { target: { value: "50" } });
    // Ten to each side, both ends included.
    expect(slider()).toHaveAttribute("aria-valuetext", "40 to 60: Share of values 21%");
  });

  it("lists the percentiles in its table", () => {
    render(chart({ valueLabel: "Response time" }));
    expect(screen.getAllByRole("columnheader").map((head) => head.textContent)).toEqual([
      "Group",
      "Values",
      "5th percentile",
      "10th percentile",
      "25th percentile",
      "Median",
      "75th percentile",
      "90th percentile",
      "95th percentile",
      "99th percentile",
    ]);
    // Of 1 to 100 the 95th lies 0.95 x 99 steps after the first: 95.05.
    expect(cells(1)).toEqual(["100", "6", "10.9", "25.8", "50.5", "75.3", "90.1", "95.1", "99"]);
  });

  it("marks percentiles, and adds the mean to the table", () => {
    render(chart({ markers: ["median", "mean", "p95"], markerLabels: { mean: "Average" } }));
    expect(texts("marker-name").sort()).toEqual(["Average", "Median", "p95"]);
    // Median and mean are both 50.5: their names stand below each other.
    const [first, second] = slots("marker-name").map((name) => name.style.top);
    expect(first).not.toBe(second);
    expect(cells(1).at(-1)).toBe("50.5");
  });

  it("leaves out names that find no room, and keeps their lines", () => {
    const data = upTo(8).flatMap(({ ms: at }) =>
      upTo(12, `Team ${at}`).map((row) => ({ ...row, ms: row.ms + at / 10 })),
    );
    render(chart({ data, groupKey: "group", markers: ["median"] }));
    expect(slots("marker-line")).toHaveLength(8);
    expect(slots("marker-name")).toHaveLength(4);
  });

  it("draws nine values one by one, and no curve", () => {
    render(chart({ data: upTo(9) }));
    expect(slots("path").every((path) => !path.getAttribute("d"))).toBe(true);
    expect(slots("rug-ticks")[0]?.getAttribute("d")?.match(/M/g)).toHaveLength(9);
  });

  it("draws equal values as one upright line", () => {
    render(chart({ data: Array.from({ length: 20 }, () => ({ group: "A", ms: 7 })) }));
    const line = corners(slots("path")[0]);
    expect(line).toHaveLength(2);
    expect(line[0]?.[0]).toBe(line[1]?.[0]);
  });

  it("gives each group a curve, a name and a colour of its own", () => {
    const data = [...upTo(40, "a"), ...upTo(20, "b"), ...upTo(30, "c")];
    render(
      chart({
        data,
        groupKey: "group",
        series: [
          { key: "b", label: "New" },
          { key: "a", label: "Old", color: "red" },
        ],
      }),
    );
    expect(slots("path").map((line) => line.dataset.series)).toEqual(["b", "a"]);
    const names = Array.from(document.querySelectorAll('[data-slot="chart-legend-label"]'));
    expect(names.map((name) => name.textContent)).toEqual(["New", "Old"]);
    expect(slider().getAttribute("aria-valuetext")).toMatch(/New .*%, Old .*%/);
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      /New: 20 values from 1 to 20.*Old: 40 values/,
    );
    expect(screen.getAllByRole("row")).toHaveLength(3);
  });

  it("lets the area follow the number of values", () => {
    const data = [...upTo(100, "a"), ...upTo(50, "b").map((row) => ({ ...row, ms: row.ms * 2 }))];
    const top = (s: number) =>
      100 - Math.min(...corners(slots("path")[s]).map(([, y]) => y as number));
    const { rerender } = render(chart({ data, groupKey: "group" }));
    expect(top(1) / top(0)).toBeCloseTo(1, 1);
    rerender(chart({ data, groupKey: "group", normalize: "count" }));
    expect(top(1) / top(0)).toBeCloseTo(0.5, 1);
  });

  it("takes other words", () => {
    render(
      chart({
        type: "cumulative",
        min: 0,
        max: 100,
        shareLabel: "Anteil",
        belowText: "Bis {value}",
        groupText: ({ countText }) => `${countText} Werte.`,
        percentileText: (percent) => `${percent} %`,
        groupLabel: "Gruppe",
      }),
    );
    fireEvent.change(slider(), { target: { value: "10" } });
    expect(slider()).toHaveAttribute("aria-valuetext", "Bis 10: Anteil 10%");
    expect(screen.getByRole("figure")).toHaveAccessibleDescription("100 Werte.");
    expect(screen.getByRole("columnheader", { name: "99 %" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Gruppe" })).toBeInTheDocument();
  });

  it("says so when there is nothing to draw", () => {
    render(chart({ data: [] }));
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.getAllByText("No data").length).toBeGreaterThan(0);
  });

  it("renders on a server", () => {
    expect(renderToString(chart({ rug: true, markers: ["p99"] }))).toContain("density-chart-rug");
  });
});
