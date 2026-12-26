import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CombinedChart, type CombinedChartProps } from "./combined-chart.js";

const data = [
  { month: "Jan", orders: 100, returns: -20, rate: 0.02, plan: 90 },
  { month: "Feb", orders: 200, returns: -10, rate: 0.04, plan: 150 },
  { month: "Mar", orders: null, returns: -30, rate: null, plan: 180 },
  { month: "Apr", orders: 150, returns: 0, rate: 0.03, plan: 200 },
];
type Row = (typeof data)[number];
const orders = { key: "orders", label: "Orders", type: "bar" } as const;
const plan = { key: "plan", label: "Plan", type: "line" } as const;
const rate = {
  key: "rate",
  label: "Rate",
  type: "line",
  axis: "end",
  format: { style: "percent" },
} as const;

const chart = (props: Partial<CombinedChartProps<Row>> = {}) => (
  <CombinedChart
    data={data}
    index="month"
    series={[orders, plan]}
    label="Shop"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="combined-chart-${name}"]`));
const said = (row: number) => {
  const slider = screen.getByRole("slider", { name: "Shop" });
  fireEvent.change(slider, { target: { value: `${row}` } });
  return slider.getAttribute("aria-valuetext");
};
/** The places of a line's corners, in percent of the plot. */
const corners = (key: string) =>
  Array.from(
    (
      document
        .querySelector(`[data-slot="combined-chart-line"][data-series="${key}"]`)
        ?.getAttribute("d") ?? ""
    ).matchAll(/[ML]([\d.]+) ([\d.]+)/g),
    ([, x, y]) => ({ x: Number(x), y: Number(y) }),
  );
/** The numbers beside the plot, by the side they stand on: each with its place from the top. */
const ticks = (side: "start" | "end") =>
  new Map(
    slots("value-axis")
      .filter((axis) => axis.dataset.side === side)
      .flatMap((axis) =>
        Array.from(
          axis.querySelectorAll<HTMLElement>('[data-slot="combined-chart-tick"]'),
          (tick) => [tick.textContent, tick.style.top] as const,
        ),
      ),
  );

describe("CombinedChart", () => {
  it("puts the corners of a line on the middle of its rows' bands", () => {
    render(chart());
    expect(corners("plan").map(({ x }) => x)).toEqual([12.5, 37.5, 62.5, 87.5]);
  });

  it("runs from edge to edge without bars", () => {
    render(chart({ series: [plan] }));
    expect(corners("plan").map(({ x }) => Math.round(x))).toEqual([0, 33, 67, 100]);
  });

  it("draws areas behind bars, and bars behind lines and points, in any order of the series", () => {
    render(
      chart({
        series: [
          { key: "rate", label: "Rate", type: "points" },
          plan,
          orders,
          { key: "returns", label: "Returns", type: "area" },
        ],
      }),
    );
    const order = ["areas", "bar", "edges", "dots"].map((name) => slots(name)[0] as HTMLElement);
    const line = document.querySelector('[data-series="plan"][data-slot="combined-chart-line"]');
    order.splice(3, 0, line as HTMLElement);
    order.slice(1).forEach((part, i) => {
      expect(order[i]?.compareDocumentPosition(part)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });
  });

  it("writes each value in its own format, with a gap for a missing one", () => {
    render(chart({ series: [orders, rate] }));
    expect(said(1)).toBe("Feb: Orders 200, Rate 4%");
    expect(said(2)).toBe("Mar: Orders No data, Rate No data");
    expect(slots("bar")).toHaveLength(3);
  });

  it("has both zeros on one line, also with values below", () => {
    render(chart({ series: [orders, { ...orders, key: "returns", label: "Returns" }, rate] }));
    const [start, end] = [ticks("start"), ticks("end")];
    expect(start.get("0")).toMatch(/^\d.*%$/);
    expect(end.get("0%")).toBe(start.get("0"));
    expect(end.size).toBe(start.size);
  });

  it("lays bars of one name on each other, those below zero downwards", () => {
    render(
      chart({
        series: [
          { ...orders, stack: "a" },
          { key: "plan", label: "Plan", type: "bar", stack: "a" },
          { key: "returns", label: "Returns", type: "bar", stack: "a" },
          rate,
        ],
      }),
    );
    expect(slots("bar")).toHaveLength(11);
    // The highest sum is 350 in February and in April.
    expect([...ticks("start").keys()].map(Number).at(-1)).toBeGreaterThanOrEqual(350);
    expect(said(0)).toBe("Jan: Orders 100, Plan 90, Returns -20, Rate 2%");
  });

  it("never lays bars of two axes on each other, whatever their stack is called", () => {
    render(
      chart({
        series: [
          { ...orders, stack: "a" },
          { ...rate, type: "bar", stack: "a" },
        ],
      }),
    );
    // Not above 4%, and so not on top of the orders.
    expect([...ticks("end").keys()].at(-1)).toBe("4%");
    const [zero, ...rest] = slots("bar").map((bar) => bar.style.bottom);
    expect(rest.every((bottom) => bottom === zero)).toBe(true);
  });

  it("shows above each axis the samples of the series that are read on it", () => {
    const { rerender } = render(chart({ series: [orders, plan, rate] }));
    const titles = () => slots("axis-title").map((title) => title.textContent);
    const samples = () =>
      slots("axis-title").map(
        (title) => title.querySelectorAll('[data-slot="chart-swatch"]').length,
      );
    expect(titles()).toEqual(["", ""]);
    expect(samples()).toEqual([2, 1]);
    rerender(
      chart({
        series: [orders, plan, rate],
        valueAxis: { title: "Pieces" },
        endAxis: { title: "Share" },
        hiddenSeries: ["plan"],
      }),
    );
    expect(titles()).toEqual(["Pieces", "Share"]);
    expect(samples()).toEqual([1, 1]);
    rerender(chart({ series: [orders, plan] }));
    expect(slots("axis-title")).toHaveLength(0);
    rerender(chart({ series: [orders, plan, rate], valueAxis: { hidden: true } }));
    expect(slots("axis-title")).toHaveLength(0);
  });

  it("writes each axis like the first of its series", () => {
    const euro = { style: "currency", currency: "EUR" } as const;
    render(chart({ series: [{ ...orders, format: euro }, plan, rate] }));
    expect(ticks("start").has("€200")).toBe(true);
    expect(ticks("end").has("4%")).toBe(true);
    // The line has no format of its own, and keeps the chart's.
    expect(said(1)).toBe("Feb: Orders €200.00, Plan 150, Rate 4%");
  });

  it("lets the first axis go with the last of its series", () => {
    const { rerender } = render(chart({ series: [orders, rate], hiddenSeries: ["orders"] }));
    expect(ticks("start").size).toBe(0);
    expect(ticks("end").has("4%")).toBe(true);
    const samples = document.querySelectorAll(
      '[data-slot="combined-chart-axis-title"] [data-slot="chart-swatch"]',
    );
    expect(samples).toHaveLength(1);
    // The gridlines are those of the axis that is left.
    expect(slots("grid-line").map((line) => `${line.getAttribute("y1")}%`)).toEqual([
      ...ticks("end").values(),
    ]);
    rerender(chart({ series: [rate], endAxis: { align: "free", max: 0.1 } }));
    expect(ticks("start").size).toBe(0);
    expect(slots("grid-line")).toHaveLength(ticks("end").size);
  });

  it("sets a stack beside a bar alone", () => {
    render(
      chart({
        series: [
          { ...orders, stack: "a" },
          { key: "returns", label: "Returns", type: "bar", stack: "a" },
          { key: "plan", label: "Plan", type: "bar" },
        ],
      }),
    );
    expect(new Set(slots("bar").map((bar) => bar.dataset.series)).size).toBe(3);
  });

  it("lets the second axis go with the last of its series", async () => {
    const onHiddenSeriesChange = vi.fn();
    render(chart({ series: [orders, rate], legend: "toggle", onHiddenSeriesChange }));
    expect(ticks("end").has("4%")).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: /Rate/ }));
    expect(onHiddenSeriesChange).toHaveBeenCalledWith(["rate"]);
    expect(ticks("end").size).toBe(0);
    expect(slots("line")).toHaveLength(0);
  });

  it("picks a row", async () => {
    const onValueChange = vi.fn();
    render(chart({ onValueChange }));
    said(1);
    fireEvent.keyDown(screen.getByRole("slider"), { key: "Enter" });
    expect(onValueChange).toHaveBeenCalledWith("Feb");
  });

  it("has a table with every series, and passes its ref and class on", () => {
    const ref = vi.fn();
    render(
      <CombinedChart
        data={data}
        index="month"
        series={[orders, rate]}
        label="Shop"
        locale="en-US"
        ref={ref}
        className="own"
      />,
    );
    const rows = within(screen.getByRole("table", { name: "Shop" })).getAllByRole("row");
    expect(Array.from(rows[2]?.children ?? [], (cell) => cell.textContent)).toEqual([
      "Feb",
      "200",
      "4%",
    ]);
    const figure = screen.getByRole("figure", { name: "Shop" });
    expect(ref).toHaveBeenCalledWith(figure);
    expect(figure).toHaveClass("own");
  });

  it("is whole on the server, and says so without rows", () => {
    expect(renderToString(chart())).toContain('data-slot="combined-chart-line"');
    render(chart({ data: [], emptyLabel: "Nothing yet" }));
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();
  });
});
