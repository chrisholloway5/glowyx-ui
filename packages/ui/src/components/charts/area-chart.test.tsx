import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AreaChart, type AreaChartProps } from "./area-chart.js";

const rows = [
  { month: "Jan", search: 40, direct: 25, social: 10 },
  { month: "Feb", search: 30, direct: null, social: 20 },
  { month: "Mar", search: 50, direct: 30, social: 15 },
];
type Row = (typeof rows)[number];
const series = [
  { key: "search", label: "Search" },
  { key: "direct", label: "Direct" },
  { key: "social", label: "Social" },
] as const;

const chart = (props: Partial<AreaChartProps<Row>> = {}) => (
  <AreaChart
    data={rows}
    index="month"
    series={series}
    label="Visits"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="area-chart-${name}"]`));
const slider = () => screen.getByRole("slider", { name: "Visits" });
/** The corners of a straight layer: along its upper edge, and back along the lower one. */
const corners = (path: Element | undefined) =>
  (path?.getAttribute("d") ?? "")
    .split(/[MLZ]/)
    .filter(Boolean)
    .map((pair) => pair.split(" ").map(Number) as [number, number]);

describe("AreaChart", () => {
  it("ends each layer where the next begins, with a missing value too", () => {
    render(chart());
    const layers = slots("area").map(corners);
    expect(layers).toHaveLength(3);
    const upper = (s: number) => layers[s]?.slice(0, 3);
    const lower = (s: number) => layers[s]?.slice(3).reverse();
    expect(lower(1)).toEqual(upper(0));
    expect(lower(2)).toEqual(upper(1));
    // Without a value the layer closes to a line.
    expect(upper(1)?.[1]).toEqual(lower(1)?.[1]);
  });

  it("says each value and the sum, and what is missing", () => {
    render(chart());
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "Mar: Search 50, Direct 30, Social 15, Total 95",
    );
    fireEvent.change(slider(), { target: { value: "1" } });
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "Feb: Search 30, Direct No data, Social 20, Total 50",
    );
    // From the top layer down, as they lie.
    const names = Array.from(document.querySelectorAll('[data-slot="chart-tooltip-label"]'));
    expect(names.map((name) => name.textContent)).toEqual(["Social", "Direct", "Search", "Total"]);
    expect(screen.getByRole("table")).toHaveTextContent("Total");
  });

  it("writes shares that add up to 100", () => {
    render(chart({ layout: "percent", data: [{ month: "Jan", search: 1, direct: 1, social: 1 }] }));
    const text = slider().getAttribute("aria-valuetext") ?? "";
    const parts = Array.from(text.matchAll(/(\d+)%/g), ([, part]) => Number(part));
    expect(parts).toHaveLength(3);
    expect(parts.reduce((sum, part) => sum + part, 0)).toBe(100);
    expect(slots("tick").at(-1)).toHaveTextContent("100%");
  });

  it("lays the areas over each other when a value is below zero, and says so", () => {
    render(chart({ data: [...rows, { month: "Apr", search: -5, direct: 2, social: 3 }] }));
    expect(slots("line")).toHaveLength(3);
    expect(slots("edge")).toHaveLength(0);
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(/below zero can't be stacked/);
  });

  it("draws the largest behind the others in the overlaid layout", () => {
    render(chart({ layout: "overlaid" }));
    expect(slots("line").map((line) => line.dataset.series)).toEqual([
      "search",
      "direct",
      "social",
    ]);
    // The gap in Direct leaves two values that stand alone.
    expect(slots("point").map((point) => point.dataset.series)).toEqual(["direct", "direct"]);
  });

  it("makes seven series and Other out of twelve", () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ key: `s${i}`, label: `Team ${i}` }));
    const data = [1, 2].map((week) => ({
      week,
      ...Object.fromEntries(many.map(({ key }, i) => [key, i + 1])),
    })) as { week: number; [team: string]: number }[];
    render(
      <AreaChart
        data={data}
        index="week"
        series={many}
        label="Visits"
        locale="en-US"
        animate="none"
      />,
    );
    const names = Array.from(document.querySelectorAll('[data-slot="chart-legend-label"]'));
    expect(names.map((name) => name.textContent)).toEqual([
      "Team 5",
      "Team 6",
      "Team 7",
      "Team 8",
      "Team 9",
      "Team 10",
      "Team 11",
      "Other",
    ]);
    // 1 + 2 + 3 + 4 + 5
    expect(slider().getAttribute("aria-valuetext")).toContain("Other 15");
  });

  it("drops the others to the baseline when the lowest layer is hidden", async () => {
    render(chart({ legend: "toggle" }));
    const second = () => corners(slots("area").find((area) => area.dataset.series === "direct"));
    const ground = corners(slots("area")[0]).at(-1)?.[1];
    expect(second().at(-1)?.[1]).not.toBe(ground);
    await userEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(second().at(-1)?.[1]).toBe(100);
    expect(slider()).toHaveAttribute("aria-valuetext", "Mar: Direct 30, Social 15, Total 45");
  });

  it("draws one row as a column", () => {
    render(chart({ data: rows.slice(0, 1) }));
    expect(slots("column")).toHaveLength(3);
    expect(slots("column")[0]).toHaveStyle({ left: "50%" });
  });

  it("writes the names into the layers in place of the legend", () => {
    render(chart({ labels: "inside" }));
    expect(slots("name").map((name) => name.textContent)).toEqual(["Search", "Direct", "Social"]);
    expect(document.querySelector('[data-slot="chart-legend"]')).toBeNull();
  });

  it("fills with patterns that a stretched drawing doesn't bend", () => {
    render(chart({ fill: "pattern" }));
    const [first] = slots("area");
    expect(first?.tagName).toBe("SPAN");
    expect(first?.style.clipPath).toMatch(/^polygon\(/);
  });

  it("is whole in the server's page, and says when there is nothing", () => {
    const html = renderToString(chart());
    expect(html).toContain('data-slot="area-chart-area"');
    expect(html).toContain("<caption>Visits</caption>");
    expect(html).toContain('type="range"');
    render(chart({ data: [] }));
    expect(screen.getByText("No data")).toBeVisible();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
