import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CandlestickChart, type CandlestickChartProps } from "./candlestick-chart.js";

const rows = [
  // A Friday, a Monday and a Tuesday.
  { day: "2026-02-06", open: 40, high: 44, low: 39, close: 43, volume: 1200 },
  { day: "2026-02-09", open: 43, high: 45, low: 40, close: 41, volume: 2400 },
  { day: "2026-02-10", open: 41, high: 42, low: 38, close: 41, volume: 600 },
];
type Row = (typeof rows)[number];

const chart = (props: Partial<CandlestickChartProps<Row>> = {}) => (
  <CandlestickChart data={rows} index="day" label="Oats" locale="en-US" animate="none" {...props} />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="candlestick-chart-${name}"]`));
const slider = () => screen.getByRole("slider", { name: "Oats" });
const said = () => slider().getAttribute("aria-valuetext") ?? "";
const moveTo = (row: number) => fireEvent.change(slider(), { target: { value: String(row) } });

/** Weekdays with prices that go up and down. */
const many = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    day: new Date(Date.UTC(2020, 0, 1 + i)).toISOString().slice(0, 10),
    open: 100 + (i % 7),
    high: 110 + (i % 11),
    low: 90 - (i % 5),
    close: 100 + (i % 3),
    volume: 10,
  }));

describe("CandlestickChart", () => {
  it("says the four prices, the change and the volume", () => {
    render(chart({ volumeKey: "volume" }));
    moveTo(1);
    // The axis goes in steps of 2.5, and all prices have the same digits as its ticks.
    expect(said()).toBe(
      "Feb 9, 2026: Open 43.0, High 45.0, Low 40.0, Close 41.0, Change -4.65%, Volume 2.4K",
    );
  });

  it("tells rise and fall apart without a colour", () => {
    render(chart());
    const [up, down] = slots("body");
    expect(slots("candle").map((candle) => candle.dataset.tone)).toEqual(["up", "down", "up"]);
    // The falling body is full, and the rising one is a frame round a tint.
    expect(down).toHaveClass("bg-(--chart-color)", "forced-colors:bg-[CanvasText]");
    expect(up).toHaveClass("forced-colors:border", "forced-colors:bg-[Canvas]");
  });

  it("draws a cross where a row opens and closes at one price", () => {
    render(chart());
    const cross = slots("body")[2];
    expect(cross).toHaveStyle({ height: "0%", minHeight: "1px" });
    expect(cross).toHaveClass("bg-(--chart-color)");
    expect(slots("wick")).toHaveLength(3);
  });

  it("puts ticks at the open and the close of a bar, and draws only a line of closes", () => {
    const { rerender } = render(chart({ type: "bar" }));
    expect(slots("open")).toHaveLength(3);
    expect(slots("close")).toHaveLength(3);
    expect(slots("body")).toHaveLength(0);
    rerender(chart({ type: "close-line" }));
    expect(slots("candle")).toHaveLength(0);
    expect(slots("line")).toHaveLength(1);
  });

  it("leaves no hole for a weekend, and has one on a time axis", () => {
    const places = () => slots("wick").map((wick) => Number.parseFloat(wick.style.left.slice(5)));
    const { rerender } = render(chart());
    const [friday = 0, monday = 0, tuesday = 0] = places();
    expect(monday - friday).toBeCloseTo(tuesday - monday, 1);
    rerender(chart({ indexScale: "time" }));
    const [first = 0, second = 0, third = 0] = places();
    expect((second - first) / (third - second)).toBeCloseTo(3, 1);
  });

  it("doesn't draw a row whose high is below its low, and says why", () => {
    const wrong = { day: "2026-02-11", open: 41, high: 30, low: 50, close: 42, volume: 1 };
    render(chart({ data: [...rows, wrong] }));
    expect(slots("candle")).toHaveLength(3);
    expect(said()).toContain("High is below low");
    expect(screen.getByRole("table")).toHaveTextContent("High is below low");
  });

  it("makes one candle of several rows where more than 400 show", () => {
    const data = many(900);
    render(chart({ data, volumeKey: "volume" }));
    expect(slots("candle")).toHaveLength(300);
    moveTo(0);
    const first = data.slice(0, 3);
    expect(said()).toBe(
      `Jan 1, 2020 to Jan 3, 2020, 3 rows: Open 100, High ${Math.max(...first.map(({ high }) => high))}, Low ${Math.min(...first.map(({ low }) => low))}, Close 102, Change +2%, Volume 30`,
    );
  });

  it("changes no average when another part shows", () => {
    const averages = [{ size: 5, label: "5 days" }];
    const data = many(30);
    const { rerender } = render(chart({ data, averages }));
    const all = said();
    expect(all).toMatch(/5 days [\d.]+$/);
    rerender(chart({ data, averages, range: [27, 29] }));
    expect(slots("candle")).toHaveLength(3);
    expect(said()).toBe(all);
  });

  it("gives a range in rows, however many of them are in a candle", () => {
    const data = many(900);
    render(chart({ data, range: [600, 899] }));
    // 300 rows need no gathering.
    expect(slots("candle")).toHaveLength(300);
    expect(said()).toMatch(/^Jun 18, 2022:/);
  });

  it("draws the volume in the lowest fifth, and none that is missing", () => {
    const data = [...rows, { ...(rows[0] as Row), day: "2026-02-11", volume: 0 }];
    render(chart({ data, volumeKey: "volume" }));
    const heights = slots("volume").map((bar) => Number.parseFloat(bar.style.height));
    expect(heights).toHaveLength(3);
    expect(Math.max(...heights)).toBeLessThanOrEqual(20);
    const deepest = Math.max(
      ...slots("wick").map(
        ({ style }) => Number.parseFloat(style.top) + Number.parseFloat(style.height),
      ),
    );
    expect(deepest).toBeLessThan(100 - Math.max(...heights));
  });

  it("writes the last close on the axis until it is switched off", () => {
    const { rerender } = render(chart({ format: { style: "currency", currency: "USD" } }));
    expect(slots("last-price")[0]).toHaveTextContent("$41.00");
    expect(slots("last-line")).toHaveLength(1);
    rerender(chart({ lastPrice: false }));
    expect(slots("last-price")).toHaveLength(0);
    expect(slots("last-line")).toHaveLength(0);
  });

  it("puts an event on a day off at the next row", () => {
    render(chart({ annotations: [{ type: "event", at: "2026-02-08", label: "Harvest report" }] }));
    expect(slots("annotations")[0]).toHaveTextContent("Feb 9, 2026: Harvest report");
    moveTo(1);
    expect(said()).toContain("Harvest report");
  });

  it("picks a row by its day", async () => {
    const onValueChange = vi.fn();
    render(chart({ onValueChange }));
    moveTo(1);
    slider().focus();
    await userEvent.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("2026-02-09");
  });

  it("keeps a picked row picked in the candle that several rows went into", () => {
    const data = many(900);
    const props = { data, defaultValue: data[4]?.day };
    const { rerender } = render(chart(props));
    expect(slots("selected")).toHaveLength(1);
    moveTo(1);
    expect(said()).toMatch(/^Jan 4, 2020 to Jan 6, 2020, 3 rows: .*, selected$/);
    rerender(chart({ ...props, range: [0, 9] }));
    moveTo(4);
    expect(said()).toMatch(/^Jan 5, 2020: .*, selected$/);
  });

  it("writes the same chart on a server, without a size", () => {
    const html = renderToString(chart({ volumeKey: "volume" }));
    expect(html).toContain("candlestick-chart-candle");
    expect(html).not.toContain("NaN");
  });

  it("has a quiet place without data", () => {
    render(chart({ data: [] }));
    expect(slots("candle")).toHaveLength(0);
    expect(slots("last-price")).toHaveLength(0);
  });
});
