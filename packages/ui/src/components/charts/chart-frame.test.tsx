import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ChartGroupContext,
  type ChartGroupValue,
  useChartFrame,
} from "../../hooks/chart-context.js";
import { ChartFrame, type ChartFrameProps, ChartPlot } from "./chart-frame.js";

const rows = [
  { month: "Jan", sales: 40, cost: 25 },
  { month: "Feb", sales: 30, cost: null },
  { month: "Mar", sales: 50, cost: 30 },
];
type Row = (typeof rows)[number];

function Marks() {
  const { visible, series, values, x, y } = useChartFrame("Marks");
  return series
    .filter(({ hidden }) => !hidden)
    .map(({ key, index }) =>
      visible.map((row) => {
        const value = values[index]?.[row] ?? null;
        return value === null ? null : (
          <i key={`${key} ${row}`} data-testid={key} data-at={`${x(row)} ${y(value)}`} />
        );
      }),
    );
}
const chart = (props: Partial<ChartFrameProps<Row>> = {}) => (
  <ChartFrame
    data={rows}
    index="month"
    series={[
      { key: "sales", label: "Sales" },
      { key: "cost", label: "Cost" },
    ]}
    label="Shop"
    locale="en-US"
    animate="none"
    {...props}
  >
    <ChartPlot>
      <Marks />
    </ChartPlot>
  </ChartFrame>
);
const slider = (name = "Shop") => screen.getByRole("slider", { name });
const said = () => slider().getAttribute("aria-valuetext");
const slot = (name: string) => document.querySelector(`[data-slot="chart-frame-${name}"]`);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="chart-frame-${name}"]`));
const places = (key: string) => screen.queryAllByTestId(key).map((mark) => mark.dataset.at);
const view = () => slot("view") as HTMLElement;
/** jsdom lays nothing out: every box is 400px by 200px. */
const layOut = () =>
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 400, 200));

afterEach(() => vi.restoreAllMocks());

describe("ChartFrame", () => {
  it("places rows and values in percent, with ticks at round numbers", () => {
    render(chart());
    // From 0 to 60.
    expect(places("sales")[0]).toMatch(/^0 33\.3/);
    expect(places("cost")).toHaveLength(2);
    expect(slots("tick").map((tick) => tick.textContent)).toEqual(["0", "20", "40", "60"]);
  });

  it("has one Tab stop that says each row", () => {
    const { container } = render(chart());
    expect(container.querySelectorAll('input, button, a, [tabindex="0"]')).toHaveLength(1);
    expect(said()).toBe("Mar: Sales 50, Cost 30");
    fireEvent.change(slider(), { target: { value: "1" } });
    expect(said()).toBe("Feb: Sales 30, Cost No data");
    expect(slot("active-dot")).not.toBeNull();
    fireEvent.keyDown(slider(), { key: "Escape" });
    expect(document.querySelector('[data-slot="chart-tooltip"]')).toBeNull();
  });

  it("follows the pointer", () => {
    render(chart());
    layOut();
    fireEvent.pointerMove(view(), { clientX: 10, clientY: 50, pointerType: "mouse" });
    expect(document.querySelector('[data-slot="chart-tooltip-title"]')).toHaveTextContent("Jan");
    fireEvent.pointerLeave(view(), { pointerType: "mouse" });
    expect(document.querySelector('[data-slot="chart-tooltip"]')).toBeNull();
  });

  it("picks a row by a press, by Enter and by its button", () => {
    const change = vi.fn();
    render(chart({ onValueChange: change }));
    layOut();
    fireEvent.pointerDown(view(), { clientX: 200, clientY: 50, pointerType: "mouse" });
    fireEvent.click(view(), { clientX: 200, clientY: 50 });
    expect(change).toHaveBeenLastCalledWith("Feb");
    expect(slot("selected")).not.toBeNull();
    fireEvent.change(slider(), { target: { value: "2" } });
    fireEvent.keyDown(slider(), { key: "Enter" });
    expect(change).toHaveBeenLastCalledWith("Mar");
    expect(said()).toBe("Mar: Sales 50, Cost 30, selected");
    fireEvent.click(screen.getByRole("button", { name: "Deselect Mar" }));
    expect(change).toHaveBeenLastCalledWith(null);
  });

  it("leaves the picked row to the caller who holds it", () => {
    const { rerender } = render(chart({ value: "Jan" }));
    fireEvent.change(slider(), { target: { value: "2" } });
    fireEvent.keyDown(slider(), { key: "Enter" });
    expect(said()).not.toContain("selected");
    rerender(chart({ value: "Mar" }));
    expect(said()).toContain("selected");
  });

  it("fits the axis to the series that show", () => {
    const wide = rows.map((row) => ({ ...row, sales: row.sales * 100 }));
    render(chart({ data: wide, legend: "toggle" }));
    expect(slots("tick").at(-1)).toHaveTextContent("6K");
    fireEvent.click(screen.getByRole("button", { name: "Sales" }));
    expect(slots("tick").at(-1)).toHaveTextContent("30");
    expect(places("sales")).toHaveLength(0);
    expect(said()).toBe("Mar: Cost 30");
    // The table is of the data, whatever shows.
    expect(within(screen.getByRole("table")).getAllByText("Sales")).toHaveLength(1);
  });

  it("reaches a target that lies above all values", () => {
    render(
      chart({
        annotations: [
          { type: "line", axis: "value", at: 95, label: "Goal", tone: "good" },
        ] as never,
      }),
    );
    expect(slots("tick").at(-1)).toHaveTextContent("100");
    expect(screen.getByText("Goal: 95")).toBeInTheDocument();
  });

  it("gives 400 rows a full table and 600 one row for each series", () => {
    const many = (count: number) =>
      Array.from({ length: count }, (_, i) => ({ month: `Day ${i}`, sales: i, cost: 1 }));
    const { rerender } = render(chart({ data: many(400) }));
    expect(screen.getAllByRole("row")).toHaveLength(401);
    rerender(chart({ data: many(600) }));
    expect(screen.getAllByRole("row")).toHaveLength(3);
    expect(screen.getByRole("columnheader", { name: "Median" })).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: "Sales" })).toBeInTheDocument();
  });

  it("shows part of the rows", () => {
    const five = ["Jan", "Feb", "Mar", "Apr", "May"].map((month, i) => ({
      month,
      sales: i,
      cost: 1,
    }));
    render(chart({ data: five, range: [0, 2] }));
    expect(places("sales")).toHaveLength(3);
    expect(said()).toMatch(/^Mar/);
  });

  it("puts rows at their distance in time, and leaves out one without a date", () => {
    render(
      <ChartFrame
        data={[
          { day: "2026-01-11", n: 1 },
          { day: "2026-01-01", n: 2 },
          { day: null, n: 9 },
          { day: "2026-01-03", n: 3 },
        ]}
        index="day"
        indexScale="time"
        series={[{ key: "n", label: "N" }]}
        label="Shop"
        locale="en-US"
      >
        <ChartPlot>
          <Marks />
        </ChartPlot>
      </ChartFrame>,
    );
    const across = places("n").map((at) => Number(at?.split(" ")[0]));
    expect(across.map(Math.round)).toEqual([0, 20, 100]);
    expect(said()).toMatch(/^Jan 11, 2026: N 1$/);
  });

  it("runs from top to bottom in a horizontal chart", () => {
    render(chart({ orientation: "horizontal", mode: "band" }));
    expect(slots("index-text").map((text) => text.textContent)).toEqual(["Jan", "Feb", "Mar"]);
    expect(places("sales").map((at) => Number(at?.split(" ")[0]))).toEqual([
      expect.closeTo(16.667, 2),
      50,
      expect.closeTo(83.333, 2),
    ]);
  });

  it("gives a second axis the same zero", () => {
    render(
      chart({
        series: [
          { key: "sales", label: "Sales" },
          { key: "cost", label: "Cost", axis: "end" },
        ],
      }),
    );
    expect(slots("value-axis")).toHaveLength(2);
    const zeros = slots("tick").filter((tick) => tick.textContent === "0");
    expect(zeros).toHaveLength(2);
    expect(zeros[0]?.style.top).toBe(zeros[1]?.style.top);
  });

  it("shows the texts for no data and for loading", () => {
    const { rerender } = render(chart({ data: [], emptyLabel: "Nothing sold" }));
    expect(screen.getByText("Nothing sold")).toBeInTheDocument();
    expect(screen.queryByRole("slider")).toBeNull();
    rerender(chart({ data: [], loading: true }));
    expect(screen.getByText("Loading")).toBeInTheDocument();
  });

  it("speaks another language with `text`", () => {
    render(chart({ total: true, value: "Mar", text: { total: "Summe", selected: "gewählt" } }));
    expect(said()).toBe("Mar: Sales 50, Cost 30, Summe 80, gewählt");
  });

  it("follows the other charts of a group", () => {
    let listeners: (() => void)[] = [];
    let at: { chart: string; at: string | number } | null = null;
    const store: ChartGroupValue["store"] = {
      subscribe: (listener) => {
        listeners.push(listener);
        return () => {
          listeners = listeners.filter((each) => each !== listener);
        };
      },
      get: () => at,
      set: (name, next) => {
        at = next === null ? null : { chart: name, at: next };
        for (const listener of listeners) listener();
      },
    };
    render(
      <ChartGroupContext.Provider value={{ store }}>
        {chart()}
        {chart({ label: "Other" })}
      </ChartGroupContext.Provider>,
    );
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(slots("active-dot")).toHaveLength(4);
    expect(document.querySelectorAll('[data-slot="chart-tooltip"]')).toHaveLength(1);
  });

  it("is whole in the server's page, and hydrates in another locale and time zone", async () => {
    const visits = (
      <ChartFrame
        data={[
          { day: "2026-01-01T23:30:00Z", n: 1234.5 },
          { day: "2026-01-02T23:30:00Z", n: 2 },
        ]}
        index="day"
        indexScale="time"
        timeZone="Asia/Tokyo"
        series={[{ key: "n", label: "N" }]}
        label="Shop"
      >
        <ChartPlot>
          <Marks />
        </ChartPlot>
      </ChartFrame>
    );
    const html = renderToString(visits);
    expect(html).toContain('data-testid="n"');
    expect(html).toContain("<table>");
    expect(html).toContain("1,234.5");
    const container = document.createElement("div");
    document.body.append(container);
    container.innerHTML = html;
    vi.spyOn(navigator, "language", "get").mockReturnValue("de-DE");
    const onRecoverableError = vi.fn();
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    await act(async () => {
      hydrateRoot(container, visits, { onRecoverableError });
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(errors).not.toHaveBeenCalled();
    expect(slider().getAttribute("aria-valuetext")).toContain("2026");
    container.remove();
  });
});
