import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ChartGroupContext,
  type ChartGroupValue,
  useChartActive,
  useChartFrame,
} from "../../hooks/chart-context.js";
import { ChartFrame, type ChartFrameProps, ChartPlot } from "./chart-frame.js";
import { ChartLines } from "./chart-lines.js";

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
const chart = (props: Partial<ChartFrameProps<Row>> = {}, marks: ReactNode = <Marks />) => (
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
    <ChartPlot>{marks}</ChartPlot>
  </ChartFrame>
);
/** Which series of the row is meant, at every step. */
function Meant({ seen }: { seen: (number | null)[] }) {
  seen.push(useChartActive("Meant").series);
  return null;
}
function At({ time }: { time: string }) {
  const { readLevel, y } = useChartFrame("At");
  return <i data-testid="first" data-at={y(readLevel(time) ?? 0)} />;
}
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

  it("says what is read on which of two axes, and drops one that nothing is read on", () => {
    const props = {
      series: [
        { key: "sales", label: "Sales" },
        { key: "cost", label: "Cost", axis: "end" },
      ],
      valueAxis: { title: "Euro" },
      secondAxis: { title: "" },
    } as const;
    const samples = () =>
      slots("axis-title").map(
        (title) => title.querySelectorAll('[data-slot="chart-swatch"]').length,
      );
    const { rerender } = render(chart(props));
    expect(slots("axis-title").map((title) => title.textContent)).toEqual(["Euro", ""]);
    expect(samples()).toEqual([1, 1]);
    rerender(chart({ ...props, hiddenSeries: ["sales"] }));
    expect(samples()).toEqual([0, 1]);
    expect(slots("value-axis").map((axis) => axis.dataset.side)).toEqual(["end"]);
    // A goal is still read on the first axis.
    rerender(
      chart({
        ...props,
        hiddenSeries: ["sales"],
        annotations: [{ type: "line", axis: "value", at: 95, label: "Goal" }],
      }),
    );
    expect(slots("value-axis")).toHaveLength(2);
    // One axis alone keeps a plain title.
    rerender(chart({ valueAxis: { title: "Euro" } }));
    expect(samples()).toEqual([0, 0]);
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

  it("lets no series fade when the one pointed at in the legend is switched off or gone", () => {
    const faded = () => document.querySelectorAll('[data-slot="chart-frame-line"].opacity-20');
    const lines = <ChartLines />;
    const { rerender } = render(chart({ legend: "toggle" }, lines));
    fireEvent.pointerEnter(screen.getByRole("button", { name: "Sales" }), { pointerType: "mouse" });
    expect(faded()).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Sales" }));
    expect(faded()).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Sales" }));
    expect(faded()).toHaveLength(1);
    rerender(
      chart(
        {
          legend: "toggle",
          series: [
            { key: "cost", label: "Cost" },
            { key: "tax" as never, label: "Tax" },
          ],
        },
        lines,
      ),
    );
    expect(faded()).toHaveLength(0);
  });

  it("writes small numbers alike on the axis, in the slider and in the table", () => {
    const small = rows.map((row, i) => ({ ...row, sales: (i + 1) / 10_000, cost: 1234.56 }));
    const { rerender } = render(chart({ data: small }));
    expect(said()).toBe("Mar: Sales 0.0003, Cost 1,234.56");
    expect(screen.getByRole("row", { name: /Jan/ })).toHaveTextContent("0.0001");
    rerender(
      chart({
        data: small.map((row) => ({ ...row, sales: row.sales * 5, cost: null })),
        format: { style: "percent" },
      }),
    );
    expect(said()).toBe("Mar: Sales 0.15%, Cost No data");
    // Whoever asks for digits gets those.
    rerender(chart({ data: small, format: { maximumFractionDigits: 1 } }));
    expect(said()).toBe("Mar: Sales 0, Cost 1,234.6");
    rerender(
      chart({ data: [{ month: "Jan", sales: 0.2534, cost: 0.9 }], format: { style: "percent" } }),
    );
    expect(said()).toBe("Jan: Sales 25%, Cost 90%");
  });

  it("puts an axis inside the plot in front of the marks", () => {
    render(chart({ valueAxis: { placement: "inside" } }));
    const [axis, marks] = [slot("value-axis"), slot("marks")] as [Element, Element];
    expect(marks.compareDocumentPosition(axis) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("adds up the whole table, whatever shows, and never a single series", () => {
    const { rerender } = render(
      chart({
        total: true,
        defaultHiddenSeries: ["sales"],
        noteAt: (_, __, shown) => `of ${shown.length}`,
      }),
    );
    expect(said()).toBe("Mar: Cost 30 of 1");
    expect(screen.getByRole("row", { name: /Mar/ })).toHaveTextContent("Mar50 (of 2)30 (of 2)80");
    rerender(chart({ total: true, series: [{ key: "sales", label: "Sales" }] }));
    expect(screen.queryByRole("columnheader", { name: "Total" })).toBeNull();
  });

  it("says so when every series is switched off, and makes up no axis", () => {
    render(chart({ hiddenSeries: ["sales", "cost"] }));
    expect(slots("tick")).toHaveLength(0);
    expect(slot("all-hidden")).toHaveTextContent("Every series is switched off");
    expect(said()).toBe("Mar: Every series is switched off");
  });

  it("keeps the reader's place and focus while the rows are away for a moment", () => {
    const { rerender } = render(chart());
    act(() => slider().focus());
    fireEvent.change(slider(), { target: { value: "0" } });
    rerender(chart({ data: [], loading: true }));
    expect(slot("empty")).toHaveFocus();
    rerender(chart());
    expect(slider()).toHaveFocus();
    expect(said()).toMatch(/^Jan/);
  });

  it("takes no focus that was somewhere else", () => {
    const { rerender } = render(chart());
    rerender(chart({ data: [], loading: true }));
    rerender(chart());
    expect(document.body).toHaveFocus();
  });

  it("goes down with Arrow Down where the rows run down", () => {
    render(chart({ orientation: "horizontal", mode: "band" }));
    fireEvent.change(slider(), { target: { value: "0" } });
    fireEvent.keyDown(slider(), { key: "ArrowDown" });
    expect(said()).toMatch(/^Feb/);
    fireEvent.keyDown(slider(), { key: "ArrowUp" });
    expect(said()).toMatch(/^Jan/);
  });

  it("keeps the smallest in the tooltip and the summary of an axis that is turned round", () => {
    const teams = Array.from({ length: 11 }, (_, i) => ({ key: `t${i + 1}`, label: `T${i + 1}` }));
    const data = ["Jan", "Feb"].map((month, m) => ({
      month,
      ...Object.fromEntries(teams.map(({ key }, i) => [key, i + 1 + (i === 0 ? m : 0)])),
    }));
    render(
      <ChartFrame
        data={data}
        index="month"
        series={teams as never}
        valueAxis={{ reverse: true }}
        label="Shop"
        locale="en-US"
      >
        <ChartPlot />
      </ChartFrame>,
    );
    fireEvent.change(slider(), { target: { value: "0" } });
    const names = [...document.querySelectorAll('[data-slot="chart-tooltip-label"]')];
    expect(names.map((name) => name.textContent)).toEqual(teams.slice(0, 8).map((t) => t.label));
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      /^T1: from 1 to 2, highest 1 at Jan, lowest 2 at Feb\. T2: 2 throughout/,
    );
  });

  it("tells lines of your own which series show, and gives them their look", () => {
    const details: ChartFrameProps<Row>["details"] = (row, shown) =>
      [0, 1].map((s) => ({
        key: `${s}`,
        label: `No ${s}`,
        value: s,
        text: `${row}/${shown.length}`,
        series: s,
      }));
    render(
      chart({
        details,
        defaultHiddenSeries: ["sales"],
        summaryText: (shown) => `${shown.length} show.`,
      }),
    );
    // The line of a hidden series goes by itself.
    expect(said()).toBe("Mar: No 1 2/1");
    expect(screen.getByRole("figure")).toHaveAccessibleDescription("1 show.");
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(
      document.querySelectorAll('[data-slot="chart-tooltip"] [data-slot="chart-swatch"]'),
    ).toHaveLength(1);
  });

  describe("rows that go from one number to another", () => {
    const bins = [
      { from: 0, count: 4 },
      { from: 10, count: 9 },
      { from: 20, count: 2 },
    ];
    const edges = [0, 10, 20, 50];
    const histogram = (props: Partial<ChartFrameProps<(typeof bins)[number]>> = {}) => (
      <ChartFrame
        data={bins}
        index="from"
        indexScale="number"
        extents={bins.map((_, i) => [edges[i] as number, edges[i + 1] as number])}
        indexTicks={[...edges, 99]}
        series={[{ key: "count", label: "Trips" }]}
        mode="band"
        label="Shop"
        locale="en-US"
        {...props}
      >
        <ChartPlot />
      </ChartFrame>
    );

    it("takes all of their stretch, and has its ticks at the edges", () => {
      layOut();
      render(histogram());
      expect(slots("index-label").map((label) => label.textContent)).toEqual([
        "0",
        "10",
        "20",
        "50",
      ]);
      // From 20 to 50, which is the right half and more.
      fireEvent.pointerMove(view(), { clientX: 170, clientY: 20 });
      expect(slot("band")).toHaveStyle({ left: "40%", width: "60%" });
      expect(said()).toBe("20 to 50: Trips 2");
      fireEvent.pointerMove(view(), { clientX: 150, clientY: 20 });
      expect(slot("band")).toHaveStyle({ left: "20%", width: "20%" });
    });

    it("has a name for people beside the one on the axis", () => {
      render(
        histogram({
          rowText: (row) => `${edges[row]} up to ${edges[row + 1]} km`,
          defaultValue: "10",
        }),
      );
      expect(said()).toBe("10 up to 20 km: Trips 9, selected");
      expect(screen.getByRole("row", { name: /20 up to 50 km/ })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Deselect 10 up to 20 km" })).toBeInTheDocument();
      expect(slot("selected")).toHaveStyle({ left: "20%", width: "20%" });
    });
  });

  describe("one series of a row", () => {
    const seen: (number | null)[] = [];
    const lines = (
      <>
        <ChartLines />
        <Meant seen={seen} />
      </>
    );
    const faded = () =>
      slots("line").flatMap((line) =>
        line.classList.contains("opacity-20") ? line.dataset.series : [],
      );

    it("is the one of the mark under the pointer", () => {
      layOut();
      render(chart({ pointer: "mark" }, lines));
      // Sales are 40 of 60 in January, a third from the top.
      fireEvent.pointerMove(view(), { clientX: 4, clientY: 66 });
      expect(seen.at(-1)).toBe(0);
      expect(slots("active-dot").map((dot) => dot.dataset.series)).toEqual(["sales"]);
      fireEvent.pointerLeave(view());
      expect(seen.at(-1)).toBeNull();
    });

    it("is walked by the keys that go up and down, and back to all of them", () => {
      const onPick = vi.fn();
      render(chart({ cursor: { series: true, onPick } }, lines));
      act(() => slider().focus());
      expect(said()).toBe("Mar: Sales 50, Cost 30");
      fireEvent.keyDown(slider(), { key: "ArrowDown" });
      expect(said()).toBe("Mar: Sales 50");
      expect(faded()).toEqual(["cost"]);
      fireEvent.keyDown(slider(), { key: "ArrowDown" });
      expect(said()).toBe("Mar: Cost 30");
      fireEvent.keyDown(slider(), { key: "Enter" });
      expect(onPick).toHaveBeenLastCalledWith(2, 1);
      // It stays on its line from row to row, also where that has no value.
      fireEvent.change(slider(), { target: { value: "1" } });
      expect(said()).toBe("Feb: Cost No data");
      fireEvent.change(slider(), { target: { value: "0" } });
      fireEvent.keyDown(slider(), { key: "ArrowDown" });
      expect(said()).toBe("Jan: Sales 40, Cost 25");
      expect(faded()).toEqual([]);
      fireEvent.keyDown(slider(), { key: "ArrowUp" });
      expect(faded()).toEqual(["sales"]);
      act(() => slider().blur());
      expect(faded()).toEqual([]);
    });

    it("stands out when the page says so", () => {
      const { rerender } = render(chart({ emphasis: "cost" }, lines));
      expect(faded()).toEqual(["sales"]);
      rerender(chart({ emphasis: "cost", hiddenSeries: ["cost"] }, lines));
      expect(faded()).toEqual([]);
    });
  });

  describe("marks of its own", () => {
    /** Two shifts on Monday, one below the other, and one on Wednesday. */
    const shifts = [
      { id: "early", row: 0, series: 0, x: 0, y: 20, title: "Early shift" },
      { id: "late", row: 0, series: 1, x: 0, y: 80, title: "Late shift" },
      {
        id: "night",
        row: 2,
        x: 100,
        y: 70,
        width: 20,
        height: 10,
        title: "Night shift",
        details: [{ key: "who", label: "Nurse", value: null, text: "Ada" }],
      },
    ];
    const marks = () => shifts;
    const key = (name: string) => fireEvent.keyDown(slider(), { key: name });

    it("are what the slider walks: along the rows, and within one", () => {
      render(chart({ marks, cursor: { start: 0 } }));
      expect(slider()).toHaveAttribute("max", "2");
      expect(said()).toBe("Early shift: Sales 40");
      key("ArrowDown");
      expect(said()).toBe("Late shift: Cost 25");
      key("ArrowDown");
      expect(said()).toBe("Late shift: Cost 25");
      key("ArrowRight");
      expect(said()).toBe("Night shift: Nurse Ada");
      expect(document.querySelector('[data-slot="chart-tooltip"]')).toHaveTextContent(
        "Night shiftNurseAda",
      );
      // Back to the nearer of the two.
      key("ArrowLeft");
      expect(said()).toMatch(/^Late/);
      key("ArrowUp");
      expect(said()).toMatch(/^Early/);
    });

    it("are met by the pointer on their box or near it, and picked by their id", () => {
      layOut();
      const onValueChange = vi.fn();
      render(chart({ marks, onValueChange, defaultHiddenSeries: ["cost"] }));
      // The box of the night shift goes from 360 to 440 and from 130 to 150.
      const press = (x: number, y: number) => {
        fireEvent.pointerDown(view(), { clientX: x, clientY: y });
        fireEvent.click(view(), { clientX: x, clientY: y });
      };
      press(340, 145);
      expect(onValueChange).toHaveBeenLastCalledWith("night");
      expect(said()).toBe("Night shift: Nurse Ada, selected");
      expect(screen.getByRole("button", { name: "Deselect Night shift" })).toBeInTheDocument();
      press(200, 100);
      // That of a hidden series isn't there.
      press(0, 160);
      expect(onValueChange).toHaveBeenCalledTimes(1);
    });
  });

  it("has times on the value axis, from the first to the last", () => {
    const deploys = [
      { month: "Jan", sales: "2026-03-02T09:00:00Z", cost: null },
      { month: "Feb", sales: "2026-03-03T17:30:00Z", cost: null },
    ];
    render(
      <ChartFrame
        data={deploys}
        index="month"
        series={[{ key: "sales" as never, label: "Release" }]}
        valueScale="time"
        annotations={[{ type: "line", axis: "value", at: "2026-03-03", label: "Freeze" }]}
        label="Shop"
        locale="en-GB"
      >
        <ChartPlot>
          <At time="2026-03-02T09:00:00Z" />
        </ChartPlot>
      </ChartFrame>,
    );
    expect(places("first")).toEqual(["100"]);
    expect(said()).toMatch(/^Feb: Release 3 Mar.* 2026, 17:30$/);
    expect(
      slots("tick")
        .map((tick) => tick.textContent)
        .join(),
    ).toMatch(/3 Mar/);
    expect(slot("annotations")).toHaveTextContent("Freeze: 3 Mar");
  });

  it("gives rows the height that the chart asks for", () => {
    const stage = () => (slot("stage") as HTMLElement).style.flexBasis;
    const level = { orientation: "horizontal", mode: "band" } as const;
    const { rerender } = render(chart({ ...level, rowHeight: 2 }));
    // Three rows, 1.5rem of axis and 0.5rem of air.
    expect(stage()).toBe("8rem");
    expect(places("sales")[0]).toMatch(/^16\.6/);
    rerender(chart({ ...level, rowHeight: (row) => (row === 0 ? 4 : 1) }));
    expect(stage()).toBe("8rem");
    expect(places("sales")[0]).toMatch(/^33\.3/);
  });

  it("leaves its dots out for a chart that marks the row itself", () => {
    const { rerender } = render(chart());
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(slots("active-dot")).toHaveLength(2);
    rerender(chart({ activeDots: false }));
    expect(slots("active-dot")).toHaveLength(0);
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
