import { fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ViolinChart, type ViolinChartProps } from "./violin-chart.js";

const rowsOf = (team: string, values: readonly number[], half = "old") =>
  values.map((hours) => ({ team, hours, half }));
const upTo = (count: number, start = 1) => Array.from({ length: count }, (_, i) => start + i);
type Row = ReturnType<typeof rowsOf>[number];
const teams = [...rowsOf("Red", upTo(21, 10)), ...rowsOf("Blue", upTo(41, 40))];
const split = {
  key: "half",
  series: [
    { key: "old", label: "Before" },
    { key: "new", label: "After" },
  ],
} as const;

const chart = (props: Partial<ViolinChartProps<Row>> = {}) => (
  <ViolinChart
    data={teams}
    index="team"
    valueKey="hours"
    label="Hours"
    locale="en-US"
    animate="none"
    // From 0 to 100, so that a place on the axis is read off.
    valueAxis={{ hidden: false }}
    {...props}
  />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="violin-chart-${name}"]`));
const slider = () => screen.getByRole("slider", { name: "Hours" });
const corners = (path: Element | undefined) =>
  (path?.getAttribute("d") ?? "")
    .split(/[MLZ]/)
    .filter(Boolean)
    .map((pair) => pair.split(" ").map(Number) as [number, number]);
const wide = (s: number) => {
  const across = corners(slots("shape")[s]).map(([x]) => x);
  return Math.max(...across) - Math.min(...across);
};
/** The value at a height of the plot, from the first and the last tick. */
const valueAt = (top: number) => {
  const ticks = slots("tick").map(({ textContent, style }) => ({
    value: Number(textContent),
    at: Number.parseFloat(style.top || style.left),
  }));
  const [first, last] = [ticks[0], ticks.at(-1)];
  if (!first || !last) throw new Error("There are no ticks");
  return first.value + ((top - first.at) / (last.at - first.at)) * (last.value - first.value);
};

describe("ViolinChart", () => {
  it("ends each shape at its lowest and highest value", () => {
    render(chart());
    const ends = slots("shape").map((shape) => {
      const levels = corners(shape).map(([, y]) => valueAt(y));
      return [Math.min(...levels), Math.max(...levels)].map((level) => Math.round(level * 10) / 10);
    });
    expect(ends).toEqual([
      [10, 30],
      [40, 80],
    ]);
  });

  it("runs on up to a limit, and not past it", () => {
    render(chart({ min: 5 }));
    const levels = corners(slots("shape")[0]).map(([, y]) => valueAt(y));
    expect(Math.min(...levels)).toBeGreaterThanOrEqual(5 - 0.01);
    expect(Math.min(...levels)).toBeLessThan(9);
    expect(Math.max(...levels)).toBeCloseTo(30, 1);
  });

  it("draws nine values one by one with their median, and no shape", () => {
    render(chart({ data: rowsOf("Red", upTo(9)) }));
    expect(slots("shape")).toHaveLength(0);
    expect(slots("points")[0]?.getAttribute("d")?.match(/M/g)).toHaveLength(9);
    expect(slots("median")).toHaveLength(1);
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "Red: Median 5, Middle half 3 to 7, Lowest 1, Highest 9, Values 9",
    );
  });

  it("smooths all groups by one width", () => {
    // Groups of the same shape look the same, wherever they are.
    render(chart({ data: [...rowsOf("Red", upTo(30)), ...rowsOf("Blue", upTo(30, 300))] }));
    const [red, blue] = slots("shape").map((shape) => corners(shape).map(([x]) => x));
    expect(red).toHaveLength(blue?.length ?? 0);
    red?.forEach((x, i) => {
      expect(x).toBeCloseTo(blue?.[i] ?? 0, 1);
    });
  });

  it("keeps its shape when one value lies far out", () => {
    const near = upTo(199).map((i) => 1000 + 40 * Math.log(i / (200 - i)));
    render(chart({ data: rowsOf("Red", [...near, 90_000]) }));
    const shape = corners(slots("shape")[0]);
    const top = Math.min(...shape.map(([, y]) => y));
    const across = shape.filter(([, y]) => y === top).map(([x]) => x);
    // One of 200 values is a hair's breadth, and not a second violin.
    expect(Math.max(...across) - Math.min(...across)).toBeLessThan(wide(0) / 10);
  });

  it("gives each half its own median", () => {
    const data = [...rowsOf("Red", upTo(21), "old"), ...rowsOf("Red", upTo(21, 11), "new")];
    render(chart({ data, split }));
    expect(slider().getAttribute("aria-valuetext")).toBe(
      "Red: Before Median 11, Middle half 6 to 16, After Median 21, Middle half 16 to 26",
    );
    const [before, after] = slots("shape").map((shape) => corners(shape).map(([x]) => x));
    expect(Math.max(...(before ?? []))).toBeLessThanOrEqual(50);
    expect(Math.min(...(after ?? []))).toBeGreaterThanOrEqual(50);
    expect(screen.getAllByRole("rowheader").map((head) => head.textContent)).toEqual([
      "Red, Before",
      "Red, After",
    ]);
  });

  it("makes all equally wide, or as large as their number of values", () => {
    const data = [
      ...rowsOf("Red", upTo(40)),
      ...rowsOf(
        "Blue",
        upTo(20).map((value) => value * 2),
      ),
    ];
    const { rerender } = render(chart({ data }));
    expect(wide(0)).toBeCloseTo(wide(1), 1);
    rerender(chart({ data, normalize: "area" }));
    expect(wide(1) / wide(0)).toBeCloseTo(1, 1);
    rerender(chart({ data, normalize: "count" }));
    expect(wide(1) / wide(0)).toBeCloseTo(0.5, 1);
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      /size of each violin follows how many values/,
    );
  });

  it("leaves out the points first when a group is narrow", () => {
    render(chart({ half: true }));
    expect(slots("points")[0]).toHaveClass("@max-[3rem]:hidden");
    expect(slots("box")[0]).toHaveClass("@max-[1.5rem]:hidden");
    // The shape is on one side, the values on the other.
    const shape = corners(slots("shape")[0]).map(([x]) => x);
    const dots = Array.from(
      slots("points")[0]
        ?.getAttribute("d")
        ?.matchAll(/M([\d.]+)/g) ?? [],
      ([, x]) => Number(x),
    );
    expect(dots).toHaveLength(21);
    expect(Math.max(...dots)).toBeLessThan(Math.min(...shape));
  });

  it("draws equal values as a line across", () => {
    render(chart({ data: rowsOf("Red", Array(12).fill(5)) }));
    const line = corners(slots("shape")[0]);
    expect(line).toHaveLength(2);
    expect(line[0]?.[1]).toBe(line[1]?.[1]);
    expect(slots("box")).toHaveLength(0);
  });

  it("draws quartiles, points or nothing in place of the box", () => {
    const { rerender } = render(chart({ inner: "quartiles" }));
    expect(slots("quartile")).toHaveLength(6);
    expect(slots("box")).toHaveLength(0);
    rerender(chart({ inner: "points" }));
    expect(slots("points")).toHaveLength(2);
    rerender(chart({ inner: "none" }));
    expect([...slots("points"), ...slots("quartile"), ...slots("box")]).toHaveLength(0);
  });

  it("marks the group one is on, and lists all in the table", () => {
    render(chart({ orientation: "horizontal", indexLabel: "Team" }));
    fireEvent.focus(slider());
    fireEvent.change(slider(), { target: { value: "1" } });
    expect(slider().getAttribute("aria-valuetext")).toMatch(/^Blue: Median 60, /);
    expect(slots("active-edge")).toHaveLength(1);
    const row = screen.getAllByRole("row")[1] as HTMLElement;
    expect(within(row).getByRole("rowheader")).toHaveTextContent("Red");
    expect(
      within(row)
        .getAllByRole("cell")
        .map((cell) => cell.textContent),
    ).toEqual(["21", "10", "20", "15 to 25", "30"]);
  });

  it("takes other words", () => {
    render(
      chart({
        middleLabel: "Mittlere Hälfte",
        text: { median: "Mitte", between: "{from} bis {to}" },
        groupText: ({ label, median }) => `${label}: ${median}.`,
      }),
    );
    expect(slider().getAttribute("aria-valuetext")).toContain(
      "Mitte 60, Mittlere Hälfte 50 bis 70",
    );
    expect(screen.getByRole("figure")).toHaveAccessibleDescription("Red: 20. Blue: 60.");
  });

  it("says so when there is nothing to draw", () => {
    render(chart({ data: [] }));
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.getAllByText("No data").length).toBeGreaterThan(0);
  });

  it("renders on a server", () => {
    expect(renderToString(chart({ split }))).toContain("violin-chart-shape");
  });
});
