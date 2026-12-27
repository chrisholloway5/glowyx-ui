import { fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { RadarChart, type RadarChartProps } from "./radar-chart.js";

interface Row {
  quality: string;
  now: number | null;
  before?: number | null;
  most?: number | null;
}
const rows: Row[] = [
  { quality: "Speed", now: 72, before: 60 },
  { quality: "Comfort", now: 40, before: 55 },
  { quality: "Range", now: 90, before: 70 },
  { quality: "Price", now: 65, before: 80 },
];
const now = { key: "now", label: "This year" } as const;
const before = { key: "before", label: "Last year" } as const;
const chart = (props: Partial<RadarChartProps<Row>> = {}) => (
  <RadarChart
    data={rows}
    index="quality"
    series={[now, before]}
    label="Two years"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const of = (...values: (number | null)[]): Row[] =>
  values.map((value, i) => ({ quality: `Quality ${i + 1}`, now: value }));
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="radar-chart-${name}"]`));
const d = (name: string) => slots(name).map((path) => path.getAttribute("d"));
const slider = () => screen.getByRole("slider", { name: "Two years" });
const go = (row: number) => fireEvent.change(slider(), { target: { value: String(row) } });
const tooltip = () => document.querySelector<HTMLElement>('[data-slot="chart-tooltip"]');
const cells = () =>
  within(screen.getByRole("table", { name: "Two years" }))
    .getAllByRole("row")
    .map((row) => Array.from(row.children, (cell) => cell.textContent));

afterEach(() => vi.restoreAllMocks());

describe("RadarChart", () => {
  it("draws an outline for each series, clockwise from the top", () => {
    render(chart({ max: 100 }));
    expect(d("line")).toEqual(["M0 -72L40 0L0 90L-65 0L0 -72Z", "M0 -60L55 0L0 70L-80 0L0 -60Z"]);
    expect(slots("area")).toHaveLength(2);
    expect(slots("point")).toHaveLength(8);
    // Without colour the dashes tell them apart.
    expect(slots("line").map((line) => line.getAttribute("stroke-dasharray"))).toEqual([
      null,
      "6 4",
    ]);
  });

  it("says each spoke's values, and shows them", () => {
    render(chart());
    expect(slider()).toHaveAttribute("aria-valuetext", "Speed: This year 72, Last year 60");
    go(1);
    expect(slider()).toHaveAttribute("aria-valuetext", "Comfort: This year 40, Last year 55");
    expect(tooltip()).toHaveTextContent("ComfortThis year40Last year55");
    expect(slots("grid-spoke")[1]).toHaveAttribute("data-active");
  });

  it("goes round with the arrow keys, from the last spoke to the first", () => {
    render(chart());
    fireEvent.keyDown(slider(), { key: "ArrowRight" });
    expect(slider()).toHaveValue("1");
    for (const key of ["ArrowLeft", "ArrowDown"]) fireEvent.keyDown(slider(), { key });
    expect(slider()).toHaveValue("3");
    fireEvent.keyDown(slider(), { key: "ArrowUp" });
    expect(slider()).toHaveValue("0");
  });

  it("has a table of all values, and says what is highest and lowest", () => {
    render(chart());
    expect(cells().slice(0, 2)).toEqual([
      ["quality", "This year", "Last year"],
      ["Speed", "72", "60"],
    ]);
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      "This year: highest 90 at Range, lowest 40 at Comfort. Last year: highest 80 at Price, lowest 55 at Comfort.",
    );
  });

  it("breaks at a missing value, and doesn't draw it as zero", () => {
    render(chart({ data: of(50, 50, null, 50, 50), series: [now], max: 100 }));
    expect(d("line")[0]).not.toContain("Z");
    expect(d("line")[0]).not.toContain("0 0");
    expect(slots("point")).toHaveLength(4);
    go(2);
    expect(slider()).toHaveAttribute("aria-valuetext", "Quality 3: This year No data");
  });

  it("keeps a value between two gaps in sight without dots, too", () => {
    render(chart({ data: of(50, null, 50, null, 40, 60), series: [now], points: false, max: 100 }));
    expect(slots("point").map((point) => point.getAttribute("cy"))).toEqual(["25"]);
  });

  it.each([1, 2])("draws %i qualities as bars from the middle", (count) => {
    render(chart({ data: rows.slice(0, count), max: 100 }));
    expect(slots("line")).toHaveLength(0);
    expect(d("bar")).toHaveLength(2 * count);
    // The two series stand side by side.
    expect(d("bar")[0]).toBe("M-6 0v-72");
    expect(d("bar")[count]).toBe("M6 0v-60");
  });

  it("stops at the rim with values over the maximum, and reads them true", () => {
    render(chart({ data: of(50, 140, 100), series: [now], max: 100 }));
    expect(slots("over")).toHaveLength(1);
    expect(slots("over")[0]).toHaveAttribute("transform", "rotate(120)");
    expect(slots("point")[1]).toHaveAttribute("cx", "86.603");
    go(1);
    expect(tooltip()).toHaveTextContent("140");
  });

  it("scales each spoke by its own maximum, and shows shares on the rings", () => {
    const engines: Row[] = [
      { quality: "Power, kW", now: 90, most: 180 },
      { quality: "Weight, t", now: 1.5, most: 2 },
      { quality: "Seats", now: 7, most: 7 },
      { quality: "Doors", now: 5, most: null },
    ];
    render(chart({ data: engines, series: [now], maxKey: "most" }));
    expect(slots("grid-ring-text").map((text) => text.textContent)).toEqual([
      "100%",
      "75%",
      "50%",
      "25%",
    ]);
    expect(slots("point").map((point) => point.getAttribute("cy"))).toEqual(["-50", "0", "100"]);
    go(1);
    expect(tooltip()).toHaveTextContent("Weight, tThis year1.575%");
    // Nobody gave its maximum: it has no place, and still its number.
    go(3);
    expect(tooltip()).toHaveTextContent("DoorsThis year5");
    expect(cells()[0]).toEqual(["quality", "This year", "Maximum"]);
    expect(cells()[4]).toEqual(["Doors", "5", "No data"]);
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(/highest 100% at Seats/);
  });

  it("starts at min, and keeps what lies below it in the middle", () => {
    render(chart({ data: of(1, 3, 5, 0), series: [now], min: 1, max: 5 }));
    expect(
      slots("point").map((point) => [point.getAttribute("cx"), point.getAttribute("cy")]),
    ).toEqual([
      ["0", "0"],
      ["50", "0"],
      ["0", "100"],
      ["0", "0"],
    ]);
  });

  it("draws a dot in the middle when all is zero", () => {
    render(chart({ data: of(0, 0, 0), series: [now], points: false }));
    expect(slots("point")).toHaveLength(3);
    expect(slots("point")[0]).toHaveAttribute("cy", "0");
    expect(document.body.innerHTML).not.toContain("NaN");
  });

  it("draws a dot in the middle for the one series that is all zero", () => {
    const data = rows.map((row) => ({ ...row, before: 0 }));
    render(chart({ data, points: false }));
    expect(slots("point")).toHaveLength(4);
    for (const point of slots("point")) expect(point).toHaveAttribute("cy", "0");
  });

  it("begins below zero for values that lie there, and doesn't draw them as zero", () => {
    render(chart({ data: of(-60, 0, 100), series: [now], max: 100 }));
    expect(slots("grid-ring-text").map((text) => text.textContent)).toEqual([
      "100",
      "50",
      "0",
      "-50",
    ]);
    expect(slots("point")[0]).toHaveAttribute("cy", "-20");
    expect(slots("point")[2]).toHaveAttribute("cy", "50");
  });

  it("shows the text for no data", () => {
    const { rerender } = render(chart({ data: [], emptyLabel: "Nothing measured" }));
    expect(screen.getByText("Nothing measured")).toBeVisible();
    expect(screen.queryByRole("slider")).toBeNull();
    rerender(chart({ data: of(null, null, null), series: [now] }));
    expect(screen.getByText("No data")).toBeVisible();
  });

  it("names the series when there are several, and leaves the tint out on request", () => {
    const { rerender } = render(chart());
    const legend = () => document.querySelector('[data-slot="chart-legend"]');
    expect(legend()).toHaveTextContent("This yearLast year");
    rerender(chart({ series: [{ ...now, area: false }] }));
    expect(legend()).toBeNull();
    expect(slots("area")).toHaveLength(0);
    expect(slots("line")).toHaveLength(1);
  });

  it("finds the spoke that a pointer is nearest to, also over the top", () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      // The circle stands in the upper part of a plot with a key below it.
      return this.getAttribute("data-slot") === "radar-chart-grid-square"
        ? new DOMRect(50, 20, 200, 200)
        : new DOMRect(0, 0, 300, 400);
    });
    render(chart());
    const plot = slots("plot")[0] as HTMLElement;
    const title = () => document.querySelector('[data-slot="chart-tooltip-title"]')?.textContent;
    fireEvent.pointerMove(plot, { clientX: 140, clientY: 30 });
    expect(title()).toBe("Speed");
    fireEvent.pointerMove(plot, { clientX: 220, clientY: 130 });
    expect(title()).toBe("Comfort");
    fireEvent.pointerMove(plot, { clientX: 150, clientY: 210 });
    expect(title()).toBe("Range");
  });

  it("is whole on a server, and has no faults of access", async () => {
    expect(renderToString(chart({ max: 100 }))).toContain("M0 -72L40 0L0 90L-65 0L0 -72Z");
    const { container } = render(chart({ showLabel: true }));
    await expectNoA11yViolations(container);
  });
});
