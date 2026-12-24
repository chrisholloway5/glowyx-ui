import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RangeAreaChart, type RangeAreaChartProps } from "./range-area-chart.js";

interface Day {
  day: string;
  low: number | null;
  high: number | null;
  innerLow?: number;
  innerHigh?: number;
  today: number | null;
}
const days: Day[] = [
  { day: "Mon", low: 10, high: 20, today: 14 },
  { day: "Tue", low: 24, high: 12, today: 26 },
  { day: "Wed", low: 14, high: 22, today: null },
];
const usual = { key: "usual", label: "Usual", low: "low", high: "high" } as const;
const today = { key: "today", label: "Today" } as const;

const chart = (props: Partial<RangeAreaChartProps<Day>> = {}) => (
  <RangeAreaChart
    data={days}
    index="day"
    ranges={[usual]}
    line={today}
    label="Temperature"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="range-area-chart-${name}"]`));
const slider = () => screen.getByRole("slider", { name: "Temperature" });
/** The corners of a straight band: its upper edge from left to right, and the lower one back. */
const corners = (path: Element | undefined) =>
  (path?.getAttribute("d") ?? "")
    .split(/[MLZ]/)
    .filter(Boolean)
    .map((pair) => pair.split(" ").map(Number) as [number, number]);

describe("RangeAreaChart", () => {
  it("doesn't twist where low is above high", () => {
    render(chart());
    const band = corners(slots("band-fill")[0]);
    expect(band).toHaveLength(6);
    const upper = band.slice(0, 3);
    const lower = band.slice(3).reverse();
    upper.forEach(([x, y], i) => {
      expect(lower[i]?.[0]).toBe(x);
      expect(y).toBeLessThan(lower[i]?.[1] as number);
    });
  });

  it("says both ends and the line, and what is missing", () => {
    render(chart());
    expect(slider()).toHaveAttribute("aria-valuetext", "Wed: Usual 14 to 22, Today No data");
    fireEvent.change(slider(), { target: { value: "1" } });
    expect(slider()).toHaveAttribute("aria-valuetext", "Tue: Usual 12 to 24, Today 26");
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(/Usual: 10 to 24\./);
  });

  it("has a column for each end in the table", () => {
    render(chart());
    const table = screen.getByRole("table");
    const heads = within(table).getAllByRole("columnheader");
    expect(heads.map((head) => head.textContent)).toEqual([
      "day",
      "Usual, low",
      "Usual, high",
      "Today",
    ]);
    expect(within(table).getByRole("row", { name: /Tue/ })).toHaveTextContent("Tue122426");
  });

  it("keeps a line outside its band within the axis", () => {
    render(chart());
    const line = corners(slots("line")[0]);
    for (const [, y] of line) {
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(100);
    }
    expect(line[1]?.[1]).toBeLessThan(corners(slots("band-fill")[0])[1]?.[1] as number);
  });

  it("breaks the band at a missing end, and keeps a lone row as a column", () => {
    const data = [...days, { day: "Thu", low: 3, high: null, today: 5 }, ...days.slice(0, 1)];
    render(chart({ data: data.map((row, i) => ({ ...row, day: `${i}` })) }));
    expect(
      (slots("band-fill")[0]?.getAttribute("d") ?? "").split("Z").filter(Boolean),
    ).toHaveLength(1);
    const [column] = slots("column");
    expect(column).toHaveClass("w-1.5");
    expect(Number.parseFloat(column?.style.height ?? "")).toBeGreaterThan(0);
  });

  it("draws one row by itself as a broad column", () => {
    render(chart({ data: days.slice(0, 1) }));
    expect(slots("column")[0]).toHaveClass("w-12");
  });

  it("opens a fan at the last value of its line, and strengthens it inwards", () => {
    const data: Day[] = [
      { day: "Mon", low: null, high: null, today: 10 },
      { day: "Tue", low: null, high: null, today: 12 },
      { day: "Wed", low: 8, high: 18, innerLow: 11, innerHigh: 15, today: null },
      { day: "Thu", low: 4, high: 24, innerLow: 10, innerHigh: 18, today: null },
    ];
    render(
      chart({
        data,
        nested: true,
        ranges: [
          { ...usual, label: "90%" },
          { key: "inner", label: "50%", low: "innerLow", high: "innerHigh" },
        ],
      }),
    );
    const last = corners(slots("line")[0])[1];
    const fan = slots("band-fill").map(corners);
    expect(fan).toHaveLength(2);
    for (const band of fan) {
      expect(band[0]).toEqual(last);
      expect(band.at(-1)).toEqual(last);
    }
    // It opens there, and still nobody is told of a range on that day.
    fireEvent.change(slider(), { target: { value: "1" } });
    expect(slider()).toHaveAttribute("aria-valuetext", "Tue: 90% No data, 50% No data, Today 12");
    const samples = Array.from(
      document.querySelectorAll<HTMLElement>(
        '[data-slot="chart-legend"] [data-slot="chart-swatch"]',
      ),
      (swatch) => swatch.style.getPropertyValue("--chart-color"),
    );
    expect(samples[1]).toContain("18%");
    expect(samples[2]).toContain("38%");
  });

  it("shows the inner band of a fan as strong as its sample when the outer one is switched off", () => {
    const fan = {
      nested: true,
      ranges: [usual, { key: "inner", label: "50%", low: "innerLow", high: "innerHigh" }],
      data: days.map((row) => ({ ...row, innerLow: 13, innerHigh: 15 })),
    } as const;
    const strength = () => Number(slots("band-fill").at(-1)?.getAttribute("fill-opacity"));
    const { unmount } = render(chart(fan));
    // On top of the 18% of the outer one.
    expect(strength()).toBeCloseTo(0.24, 2);
    unmount();
    render(chart({ ...fan, hiddenSeries: ["usual"] }));
    expect(strength()).toBeCloseTo(0.38, 2);
  });

  it("sums up a line from its first day to its last, however the rows are sorted", () => {
    const data = ["2026-05-03", "2026-05-02", "2026-05-01"].map((day, i) => ({
      day,
      low: 1,
      high: 9,
      today: 3 - i,
    }));
    render(chart({ data, indexScale: "time" }));
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(/Today: from 1 to 3/);
  });

  it("tells two bands apart by their fill and their edges", () => {
    render(
      chart({
        line: undefined,
        ranges: [usual, { key: "other", label: "Other", low: "innerLow", high: "innerHigh" }],
        data: days.map((row) => ({ ...row, innerLow: 5, innerHigh: 15 })),
      }),
    );
    const [soft, patterned] = slots("band-fill");
    expect(soft?.tagName).toBe("path");
    expect(patterned?.style.clipPath).toMatch(/^polygon/);
    expect(slots("edge").every((edge) => edge.classList.contains("stroke-(--chart-color)"))).toBe(
      true,
    );
  });

  it("takes a band away with its name in the legend, and keeps the others", async () => {
    render(chart({ legend: "toggle", labels: "extremes" }));
    expect(slots("extreme").map((el) => el.textContent)).toEqual(["24", "10"]);
    await userEvent.click(screen.getByRole("button", { name: "Usual" }));
    expect(slots("band-fill")).toHaveLength(0);
    expect(slots("extreme")).toHaveLength(0);
    expect(slots("line")).toHaveLength(1);
    expect(slider()).toHaveAttribute("aria-valuetext", "Wed: Today No data");
  });

  it("draws a thousand rows, twelve bands, and nothing without data", () => {
    const { rerender } = render(chart({ data: [] }));
    expect(screen.getByRole("figure")).toHaveTextContent("No data");
    rerender(
      chart({
        data: days,
        ranges: Array.from({ length: 12 }, (_, i) => ({ ...usual, key: `r${i}`, label: `R${i}` })),
      }),
    );
    expect(slots("edge")).toHaveLength(12);
    const many = Array.from({ length: 1000 }, (_, i) => ({
      day: `${i}`,
      low: Math.sin(i) * 5,
      high: 10 + Math.sin(i) * 5,
      today: 5,
    }));
    const html = renderToString(chart({ data: many }));
    expect(html).not.toContain("NaN");
  });
});
