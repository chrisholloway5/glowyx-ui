import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DumbbellChart, type DumbbellChartProps } from "./dumbbell-chart.js";

interface Row {
  city: string;
  before: number | null;
  between: number | null;
  after: number | null;
}
const rows: Row[] = [
  { city: "Oslo", before: 50, between: 30, after: 40 },
  { city: "Bern", before: 34, between: 40, after: 51 },
  { city: "Rome", before: 20, between: 20, after: 20 },
  { city: "Bonn", before: 30, between: 35, after: null },
];
const two = [
  { key: "before", label: "2015" },
  { key: "after", label: "2025" },
] as const;
const three = [two[0], { key: "between", label: "2020" }, two[1]] as const;

const chart = (props: Partial<DumbbellChartProps<Row>> = {}) => (
  <DumbbellChart<Row>
    data={rows}
    index="city"
    series={two}
    label="Trips"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="dumbbell-chart-${name}"]`)).filter(
    (mark) => !mark.closest('[data-slot="dumbbell-chart-active"]'),
  );
const slider = () => screen.getByRole("slider", { name: "Trips" });
const chosen = (row: number) => {
  fireEvent.change(slider(), { target: { value: String(row) } });
  return slider().getAttribute("aria-valuetext");
};
const names = () => screen.getAllByRole("rowheader").map((header) => header.textContent);

describe("DumbbellChart", () => {
  it("says each value and the change with its sign", () => {
    render(chart());
    expect(chosen(1)).toBe("Bern: 2015 34, 2025 51, Change +17");
    expect(chosen(0)).toBe("Oslo: 2015 50, 2025 40, Change -10");
    expect(chosen(2)).toBe("Rome: 2015 20, 2025 20, Change 0");
    expect(screen.getByRole("columnheader", { name: "Change" })).toBeInTheDocument();
  });

  it("draws no line to a missing value, and says that it is missing", () => {
    render(chart({ data: rows.slice(3) }));
    expect(slots("dot")).toHaveLength(1);
    expect(slots("line")).toHaveLength(0);
    expect(slider()).toHaveAttribute("aria-valuetext", "Bonn: 2015 30, 2025 No data");
  });

  it("keeps both of two equal values in sight: the first grows", () => {
    render(chart({ data: [rows[2] as Row] }));
    const [first, last] = slots("dot");
    expect(first?.style.left).toBe(last?.style.left);
    expect(first?.style.width).toMatch(/clamp\(0px, .*, 8px\)/);
    expect(last?.style.width).toMatch(/^(calc\()?15px\)?$/);
  });

  it("joins the outermost of three dots", () => {
    render(chart({ series: three, data: [rows[0] as Row] }));
    const [line] = slots("line");
    const at = slots("dot").map((dot) => Number.parseFloat(dot.style.left));
    expect(Number.parseFloat(line?.style.left ?? "")).toBeCloseTo(Math.min(...at), 1);
    expect(Number.parseFloat(line?.style.width ?? "")).toBeCloseTo(
      Math.max(...at) - Math.min(...at),
      1,
    );
  });

  it("sorts by the change: falls after those that stayed, and missing ones last", () => {
    const { rerender } = render(chart({ sort: "gap" }));
    expect(names()).toEqual(["Bern", "Rome", "Oslo", "Bonn"]);
    rerender(chart({ sort: "first" }));
    expect(names()).toEqual(["Oslo", "Bern", "Bonn", "Rome"]);
    rerender(chart({ sort: "last" }));
    expect(names()).toEqual(["Bern", "Oslo", "Rome", "Bonn"]);
    rerender(chart());
    expect(names()).toEqual(["Oslo", "Bern", "Rome", "Bonn"]);
  });

  it("points from the first to the last, whichever is larger", () => {
    const { rerender } = render(chart({ direction: true }));
    expect(slots("head").map((head) => head.dataset.towards)).toEqual(["left", "right", "right"]);
    rerender(chart({ direction: true, orientation: "vertical" }));
    expect(slots("head").map((head) => head.dataset.towards)).toEqual(["down", "up", "down"]);
  });

  it("tells better from worse, whichever way is good", () => {
    const tones = () => slots("line").map((line) => line.style.getPropertyValue("--chart-color"));
    const { rerender } = render(chart({ goodWhen: "up" }));
    const [fall, rise, same] = tones();
    expect(fall).not.toBe(rise);
    expect(same).toBe("");
    rerender(chart({ goodWhen: "down" }));
    expect(tones()).toEqual([rise, fall, ""]);
  });

  it("writes the outer values, or the change", () => {
    const { rerender } = render(chart({ labels: "values", data: rows.slice(0, 1) }));
    expect(slots("value").map((value) => value.textContent)).toEqual(["50", "40"]);
    rerender(chart({ labels: "gap", data: rows.slice(0, 1) }));
    // On the line and beside it: the room decides which of them shows.
    expect(slots("gap").map((gap) => gap.textContent)).toEqual(["-10", "-10"]);
  });

  it("names the dots of the first row, and has a legend where it can't", () => {
    const legend = () => document.querySelector('[data-slot="chart-legend"]');
    const { rerender } = render(chart());
    expect(slots("head-label").map((name) => name.textContent)).toEqual(["2025", "2015"]);
    rerender(chart({ data: [...rows].reverse() }));
    expect(slots("heads")).toHaveLength(0);
    expect(legend()).toHaveTextContent("20152025");
    rerender(chart({ orientation: "vertical" }));
    expect(slots("heads")).toHaveLength(0);
    expect(legend()).not.toBeNull();
    rerender(chart({ legend: false }));
    expect(slots("heads")).toHaveLength(0);
    expect(legend()).toBeNull();
  });

  it("joins what is left when a series is switched off", async () => {
    render(chart({ series: three, legend: "toggle" }));
    await userEvent.click(screen.getByRole("button", { name: "2015" }));
    expect(chosen(1)).toBe("Bern: 2020 40, 2025 51, Change +11");
    expect(slots("line")).toHaveLength(3);
  });

  it("writes the change between the series that show, and names only those", () => {
    const data = rows.slice(1, 2);
    render(chart({ series: three, data, labels: "gap", hiddenSeries: ["after"] }));
    expect(slots("gap").map((gap) => gap.textContent)).toEqual(["+6", "+6"]);
    expect(slots("head-label").map((name) => name.textContent)).toEqual(["2015", "2020"]);
  });

  it("neither points nor judges where the first or the last value is missing", () => {
    render(chart({ series: three, data: rows.slice(3), direction: true, goodWhen: "up" }));
    expect(slots("line")).toHaveLength(1);
    expect(slots("line")[0]?.style.getPropertyValue("--chart-color")).toBe("");
    expect(slots("head")).toHaveLength(0);
  });

  it("writes the change in the widest stretch, and not over the dot between", () => {
    const data = [{ city: "Oslo", before: 0, between: 60, after: 100 }];
    render(chart({ series: three, data, labels: "gap", baseline: "zero" }));
    const [first, between] = slots("dot").map((dot) => Number.parseFloat(dot.style.left));
    const at = Number.parseFloat(slots("gap")[0]?.style.left ?? "");
    expect(at).toBeCloseTo(((first as number) + (between as number)) / 2, 1);
  });

  it("picks a sorted row by its name", async () => {
    const onValueChange = vi.fn();
    render(chart({ sort: "gap", onValueChange }));
    slider().focus();
    fireEvent.change(slider(), { target: { value: "0" } });
    await userEvent.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("Bern");
  });

  it("fits the axis to the data, or begins it at zero", () => {
    const ticks = () => slots("value-label").map((tick) => tick.textContent);
    const { rerender } = render(chart({ data: rows.slice(0, 2) }));
    expect(ticks()).not.toContain("0");
    rerender(chart({ data: rows.slice(0, 2), baseline: "zero" }));
    expect(ticks()).toContain("0");
  });

  it("renders on the server, empty too", () => {
    expect(renderToString(chart())).toContain("Oslo");
    expect(renderToString(chart({ data: [] }))).toContain("No data");
  });
});
