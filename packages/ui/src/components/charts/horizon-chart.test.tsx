import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChartZoom } from "./chart-zoom.js";
import { HorizonChart, type HorizonChartProps } from "./horizon-chart.js";

interface Row {
  time: string;
  a: number | null;
  b: number | null;
  c: number | null;
}
const rows: Row[] = [
  { time: "09:00", a: 10, b: 90, c: 0 },
  { time: "10:00", a: 20, b: 60, c: null },
  { time: "11:00", a: 75, b: 30, c: 0 },
];
const series = [
  { key: "a", label: "db-1" },
  { key: "b", label: "db-2" },
  { key: "c", label: "db-3" },
] as const;

const chart = (props: Partial<HorizonChartProps<Row>> = {}) => (
  <HorizonChart
    data={rows}
    index="time"
    series={series}
    label="Load"
    locale="en-US"
    format={{ style: "unit", unit: "percent" }}
    {...props}
  />
);
const slots = (name: string, within: ParentNode = document) =>
  Array.from(within.querySelectorAll<HTMLElement>(`[data-slot="horizon-chart-${name}"]`));
const texts = (name: string) => slots(name).map((element) => element.textContent);
const slider = () => screen.getByRole("slider", { name: "Load" });
const lane = (key: string) =>
  slots("lane").find((element) => element.dataset.series === key) as HTMLElement;
const layersOf = (key: string) => slots("layer", lane(key));
const shapeOf = (key: string) => lane(key).querySelector("path")?.getAttribute("d") ?? "";
const movesOf = (key: string) => layersOf(key).map((layer) => layer.getAttribute("transform"));
/** The ranges of the key, as a screen reader hears them. */
const ranges = () => texts("key-range");

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("HorizonChart", () => {
  it("folds a value into as many layers as it has bands", () => {
    // Bands of 30: 75 is two and a half.
    render(chart({ data: rows.map((row) => ({ ...row, a: 75 })) }));
    expect(layersOf("a")).toHaveLength(3);
    expect(shapeOf("a")).toBe("M0 100L0 -150L50 -150L100 -150L100 100Z");
    expect(movesOf("a")).toEqual(["translate(0 0)", "translate(0 100)", "translate(0 200)"]);
    // Each row has a shape of its own, which its layers refer to.
    const ids = Array.from(document.querySelectorAll("path[id]"), ({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(layersOf("a")[2]).toHaveAttribute("href", `#${lane("a").querySelector("path")?.id}`);
  });

  it("has round limits in its key, equal for all rows", () => {
    render(chart());
    expect(ranges()).toEqual(["0% to 30%", "30% to 60%", "60% to 90%"]);
    expect(screen.getByText(/^Each row is folded/)).toBeInTheDocument();
  });

  it("keeps the limits it is given, and leaves the last band open past them", () => {
    render(chart({ bandSize: 25, bands: 2 }));
    expect(ranges()).toEqual(["0% to 25%", "25% and over"]);
  });

  it("gives each row bands of its own", () => {
    render(chart({ scale: "own", data: rows.map((row) => ({ ...row, a: 3, b: 90 })) }));
    // Both are full to the third band, whatever their size.
    expect(shapeOf("a")).toBe(shapeOf("b"));
    expect(texts("key-word")).toEqual(["Low", "High"]);
    expect(screen.getByText(/bands of its own size/)).toBeInTheDocument();
  });

  it("tells a gap from zero", () => {
    render(chart());
    const [base] = slots("base", lane("c"));
    // A little at 9 and a little at 11, and nothing for the hour between them.
    expect(base?.style.clipPath).toBe(
      "polygon(-0.25% 100%, -0.25% 0%, 0.25% 0%, 0.25% 100%, 99.75% 100%, 99.75% 0%, 100.25% 0%, 100.25% 100%)",
    );
    expect(layersOf("c")).toHaveLength(0);
    expect(slots("base", lane("a"))).toHaveLength(1);
  });

  it("draws a row without any value blank", () => {
    render(chart({ data: rows.map((row) => ({ ...row, c: null })) }));
    expect(lane("c")).toBeInTheDocument();
    expect(lane("c")).toBeEmptyDOMElement();
  });

  it.each([
    ["mirror", ["matrix(1 0 0 -1 0 200)", "matrix(1 0 0 -1 0 300)", "matrix(1 0 0 -1 0 400)"]],
    ["offset", ["translate(0 -100)", "translate(0 -200)", "translate(0 -300)"]],
  ] as const)("draws what is below the center in a second colour, %s", (negative, moves) => {
    render(chart({ negative, data: rows.map((row) => ({ ...row, a: -90 })) }));
    expect(slots("side", lane("a"))).toHaveLength(1);
    expect(slots("side", lane("a"))[0]).toHaveAttribute("data-below");
    expect(movesOf("a")).toEqual(moves);
    expect(ranges()).toEqual([
      "-90% to -60%",
      "-60% to -30%",
      "-30% to 0%",
      "0% to 30%",
      "30% to 60%",
      "60% to 90%",
    ]);
    expect(screen.getByText(/[Ss]tripes (are values|is) below 0%\./)).toBeInTheDocument();
  });

  it("counts from another center", () => {
    render(chart({ center: 50, bands: 2 }));
    expect(ranges()).toEqual(["0% to 25%", "25% to 50%", "50% to 75%", "75% to 100%"]);
    expect(slots("side", lane("a"))).toHaveLength(2);
  });

  it("keeps one spike among 5,000 moments", () => {
    const data = Array.from({ length: 5000 }, (_, i) => ({
      time: String(i),
      a: i === 2345 ? 90 : 5,
      b: 5,
      c: 5,
    }));
    render(chart({ data }));
    expect(layersOf("a")).toHaveLength(3);
    expect(shapeOf("a").split("L").length).toBeLessThan(600);
    expect(shapeOf("a")).toMatch(/L46\.9\d* -200L/);
    expect(layersOf("b")).toHaveLength(1);
  });

  it("sorts by the latest value and by the peak, and leaves rows without one at the end", () => {
    const { rerender } = render(chart({ sort: "last" }));
    expect(texts("name-text")).toEqual(["db-1", "db-2", "db-3"]);
    rerender(chart({ sort: "peak" }));
    expect(texts("name-text")).toEqual(["db-2", "db-1", "db-3"]);
    expect(slots("lane").map(({ dataset }) => dataset.series)).toEqual(["b", "a", "c"]);
    rerender(chart({ sort: "last", data: [...rows, { time: "12:00", a: null, b: 1, c: null }] }));
    expect(texts("name-text")).toEqual(["db-2", "db-1", "db-3"]);
  });

  it("takes the latest moment of a time axis, whatever the order of the data", () => {
    const at = (time: string, a: number) => ({ time: `2026-03-01T${time}`, a, b: 40, c: null });
    render(
      chart({
        indexScale: "time",
        sort: "last",
        data: [at("12:00", 80), at("09:00", 1), at("10:00", 2)],
      }),
    );
    expect(texts("name-text")).toEqual(["db-1", "db-2", "db-3"]);
    expect(texts("value")).toEqual(["80%", "40%", "–"]);
  });

  it("writes the latest values at the ends, and those of the moment one is on", () => {
    render(chart());
    expect(texts("value")).toEqual(["75%", "30%", "0%"]);
    act(() => slider().focus());
    fireEvent.change(slider(), { target: { value: "1" } });
    expect(texts("value")).toEqual(["20%", "60%", "–"]);
  });

  it("says the highest and the lowest at a moment, and with Up and Down one row", async () => {
    render(chart());
    expect(slider()).toHaveAttribute("aria-valuetext", "11:00: Highest db-1 75%, Lowest db-3 0%");
    act(() => slider().focus());
    await userEvent.keyboard("{ArrowDown}");
    expect(slider()).toHaveAttribute("aria-valuetext", "db-1, 11:00: 75%");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(slider()).toHaveAttribute("aria-valuetext", "db-3, 11:00: 0%");
    fireEvent.change(slider(), { target: { value: "1" } });
    expect(slider()).toHaveAttribute("aria-valuetext", "db-3, 10:00: No data");
    expect(slots("row")[2]).toHaveAttribute("data-active");
    await userEvent.keyboard("{ArrowUp}");
    expect(slider()).toHaveAttribute("aria-valuetext", "db-2, 10:00: 60%");
  });

  it("goes down through the rows as they are sorted", async () => {
    render(chart({ sort: "peak" }));
    act(() => slider().focus());
    await userEvent.keyboard("{ArrowDown}");
    expect(slider()).toHaveAttribute("aria-valuetext", "db-2, 11:00: 30%");
  });

  it("shows the true value of the row under the pointer", () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 200, 90),
    );
    render(chart());
    const view = slots("view")[0] as HTMLElement;
    fireEvent.pointerMove(view, { clientX: 0, clientY: 45, pointerType: "mouse" });
    const tooltip = document.querySelector('[data-slot="chart-tooltip"]') as HTMLElement;
    expect(tooltip).toHaveTextContent("09:00db-290%");
    expect(slots("row")[1]).toHaveAttribute("data-active");
    fireEvent.pointerMove(view, { clientX: 199, clientY: 5, pointerType: "mouse" });
    expect(tooltip).toHaveTextContent("11:00db-175%");
    fireEvent.pointerLeave(view, { pointerType: "mouse" });
    expect(document.querySelector('[data-slot="chart-tooltip"]')).toBeNull();
    expect(texts("value")).toEqual(["75%", "30%", "0%"]);
  });

  it("stays on the row under a pointer that rests while a ChartZoom zooms, and that drags", () => {
    vi.useFakeTimers();
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 200, 90),
    );
    const data = Array.from({ length: 21 }, (_, i) => ({ time: `T${i}`, a: i, b: 50, c: 90 }));
    render(chart({ data, children: <ChartZoom /> }));
    const view = slots("view")[0] as HTMLElement;
    const mouse = { clientX: 100, clientY: 45, pointerType: "mouse", pointerId: 1, button: 0 };
    const frame = () => act(() => vi.advanceTimersByTime(20));
    const isOnIt = () => {
      expect(document.querySelector('[data-slot="chart-tooltip"]')).toHaveTextContent("T10db-250%");
      expect(slots("row").map((row) => row.hasAttribute("data-active"))).toEqual([
        false,
        true,
        false,
      ]);
    };
    fireEvent.pointerMove(view, { ...mouse, buttons: 0 });
    isOnIt();
    fireEvent.wheel(view, { ...mouse, deltaY: -100, ctrlKey: true });
    frame();
    isOnIt();
    fireEvent.pointerDown(view, { ...mouse, buttons: 1 });
    for (const clientX of [90, 80]) {
      fireEvent.pointerMove(view, { ...mouse, buttons: 1, clientX });
      frame();
      isOnIt();
    }
  });

  it("has a column for each row in the table", () => {
    render(chart());
    const table = screen.getByRole("table");
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map(({ textContent }) => textContent),
    ).toEqual(["time", "db-1", "db-2", "db-3"]);
    expect(within(table).getByRole("row", { name: /10:00/ })).toHaveTextContent("20%60%No data");
  });

  it("closes the gap of a row that is switched off, and keeps the limits", () => {
    const { rerender } = render(chart({ hiddenSeries: ["b"] }));
    expect(texts("name-text")).toEqual(["db-1", "db-3"]);
    expect(ranges()).toHaveLength(3);
    expect(ranges()[2]).toBe("60% to 90%");
    rerender(chart({ hiddenSeries: ["a", "b", "c"] }));
    expect(slider()).toHaveAttribute("aria-valuetext", "11:00: Every series is switched off");
  });

  it("is as high as the rows that show, and keeps their room only while they load", () => {
    const figure = () => document.querySelector<HTMLElement>('[data-slot="horizon-chart"]');
    const many = Array.from({ length: 40 }, (_, i) => ({ key: "a" as const, label: `db-${i}` }));
    const { rerender } = render(chart({ hiddenSeries: ["b", "c"] }));
    expect(figure()?.style.minHeight).toBe("");
    expect(slots("reading")[0]?.style.minHeight).toBe("1.75rem");
    rerender(chart({ data: [], series: many }));
    expect(figure()?.style.minHeight).toBe("min(75rem, 12rem)");
    rerender(chart({ data: [], series: many, loading: true }));
    expect(figure()?.style.minHeight).toBe("75rem");
  });

  it("picks a moment, and says so", async () => {
    const onValueChange = vi.fn();
    render(chart({ onValueChange, defaultValue: "10:00" }));
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "10:00: Highest db-2 60%, Lowest db-1 20%, selected",
    );
    act(() => slider().focus());
    await userEvent.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(slider()).not.toHaveAttribute("aria-valuetext", expect.stringContaining("selected"));
  });

  it("takes its words from its props", () => {
    render(
      chart({
        helpText: "Je kräftiger, desto höher.",
        text: { highest: "Am höchsten", lowest: "Am tiefsten" },
        rangeLabel: (from, to) => `${from} bis ${to}`,
      }),
    );
    expect(texts("help-text")).toEqual(["Je kräftiger, desto höher."]);
    expect(ranges()[0]).toBe("0% bis 30%");
    expect(slider().getAttribute("aria-valuetext")).toContain("Am höchsten db-1 75%");
  });

  it("can do without key, values, axis and tooltip", () => {
    render(chart({ help: false, showValue: false, indexAxis: { labels: "none" }, tooltip: false }));
    expect(slots("help")).toHaveLength(0);
    expect(slots("value")).toHaveLength(0);
    expect(slots("axis")).toHaveLength(0);
    act(() => slider().focus());
    expect(document.querySelector('[data-slot="chart-tooltip"]')).toBeNull();
  });

  it("draws nothing, zeros, one moment and one row without an error", () => {
    const { rerender } = render(chart({ data: [] }));
    expect(screen.getByText("No data")).toBeInTheDocument();
    rerender(chart({ data: rows.map(({ time }) => ({ time, a: 0, b: 0, c: 0 })) }));
    expect(slots("layer")).toHaveLength(0);
    expect(slots("base")).toHaveLength(3);
    rerender(chart({ data: rows.slice(0, 1), series: series.slice(0, 1) }));
    expect(shapeOf("a")).toContain("M46 100");
    expect(slider()).toHaveAttribute("aria-valuetext", "09:00: db-1 10%");
    rerender(chart({ series: [] }));
    expect(screen.getByText("No data")).toBeInTheDocument();
  });

  it("is drawn whole by the server", () => {
    const html = renderToString(chart());
    expect(html).toContain("M0 100L0 ");
    expect(html).toContain("60% to 90%");
  });
});
