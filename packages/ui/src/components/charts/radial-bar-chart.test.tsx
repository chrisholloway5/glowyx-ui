import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { RadialBarChart, type RadialBarChartProps } from "./radial-bar-chart.js";

interface Row {
  team: string;
  done: number | null;
  planned?: number | null;
}
const rows: Row[] = [
  { team: "Design", done: 12, planned: 8 },
  { team: "Web", done: 9, planned: 4 },
  { team: "Apps", done: 5, planned: 11 },
];
const chart = (props: Partial<RadialBarChartProps<Row>> = {}) => (
  <RadialBarChart
    data={rows}
    index="team"
    series={{ key: "done", label: "Done" }}
    label="Work by team"
    locale="en-US"
    animate="none"
    {...props}
  />
);
const many = (...numbers: (number | null)[]): Row[] =>
  numbers.map((done, i) => ({ team: `Team ${i + 1}`, done }));
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="radial-bar-chart-${name}"]`));
const texts = (name: string) => slots(name).map((el) => el.textContent);
const table = () => screen.getByRole("table", { name: "Work by team" });
const cells = () =>
  within(table())
    .getAllByRole("row")
    .map((row) => Array.from(row.children, (cell) => cell.textContent));
const both = [
  { key: "done", label: "Done" },
  { key: "planned", label: "Planned" },
] as const;

describe("RadialBarChart", () => {
  it("draws a ring for each row on a track, with its name and value where it begins", () => {
    render(chart());
    expect(slots("track")).toHaveLength(3);
    expect(slots("bar")).toHaveLength(3);
    expect(texts("label")).toEqual(["Design 12", "Web 9", "Apps 5"]);
    // The first ring is outside, so its name stands highest.
    const tops = slots("label").map((label) => Number.parseFloat(label.style.top));
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
  });

  it("has every value in its table, and says which is the largest", () => {
    render(chart({ indexLabel: "Team" }));
    expect(cells()).toEqual([
      ["Team", "Done"],
      ["Design", "12"],
      ["Web", "9"],
      ["Apps", "5"],
    ]);
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      "Design is the largest with 12.",
    );
  });

  it("tells nothing from a missing value, and writes a negative one beside its empty ring and in the table", () => {
    render(chart({ data: many(4, 0, null, -3) }));
    expect(slots("bar")).toHaveLength(1);
    expect(slots("track").map((track) => "missing" in track.dataset)).toEqual([
      false,
      false,
      true,
      true,
    ]);
    expect(texts("label")).toEqual(["Team 1 4", "Team 2 0", "Team 3 No data", "Team 4 -3"]);
    expect(cells().slice(1)).toEqual([
      ["Team 1", "4"],
      ["Team 2", "0"],
      ["Team 3", "No data"],
      ["Team 4", "-3"],
    ]);
  });

  it("merges the smallest of nine rows, and has all nine in the table", () => {
    render(chart({ data: many(9, 8, 7, 6, 5, 4, 3, 2, 1), otherLabel: "The rest" }));
    expect(slots("ring")).toHaveLength(8);
    expect(cells()).toHaveLength(10);
    expect(document.querySelector('[data-slot="chart-legend"]')).toHaveTextContent("The rest");
  });

  it("marks a value past max", () => {
    render(chart({ max: 10 }));
    expect(slots("more")).toHaveLength(1);
  });

  it("stacks series on one ring, and names them in a legend", () => {
    render(chart({ series: both }));
    expect(slots("bar")).toHaveLength(6);
    expect(texts("label").slice(0, 3)).toEqual(["Design 12 + 8", "Web 9 + 4", "Apps 5 + 11"]);
    expect(document.querySelector('[data-slot="chart-legend"]')).toHaveTextContent("DonePlanned");
    expect(cells()[1]).toEqual(["Design", "12", "8"]);
  });

  it("has the names in a legend alone where the rings leave no room for them", () => {
    const { rerender } = render(chart({ labels: "legend" }));
    expect(slots("label")).toHaveLength(0);
    rerender(chart({ sweep: 360 }));
    expect(slots("label")).toHaveLength(0);
    expect(document.querySelector('[data-slot="chart-legend"]')).toHaveTextContent("Design");
  });

  it("lets people pick a ring by its name, and let go of it", async () => {
    const onValueChange = vi.fn();
    render(chart({ labels: "legend", onValueChange }));
    const design = screen.getByRole("button", { name: "Design" });
    await userEvent.click(design);
    expect(design).toHaveAttribute("aria-pressed", "true");
    expect(slots("ring").map((ring) => "dimmed" in ring.dataset)).toEqual([false, true, true]);
    await userEvent.click(design);
    expect(onValueChange.mock.calls).toEqual([["Design"], [null]]);
  });

  it("takes a press on a ring for one on its name", () => {
    const onValueChange = vi.fn();
    render(chart({ value: null, onValueChange }));
    fireEvent.click(slots("ring")[1] as HTMLElement);
    expect(onValueChange).toHaveBeenCalledWith("Web");
    // Held by the page, it changes when the page says so.
    expect(slots("ring").some((ring) => "dimmed" in ring.dataset)).toBe(false);
  });

  it("writes a text in the middle that a screen reader reaches", () => {
    render(chart({ center: { value: "26", label: "tasks done" } }));
    expect(screen.getByText("26").closest("[aria-hidden]")).toBeNull();
    expect(screen.getByText("tasks done")).toBeInTheDocument();
  });

  it("says that there is nothing", () => {
    render(chart({ data: [], emptyLabel: "No teams yet" }));
    expect(screen.getByText("No teams yet")).toBeInTheDocument();
    expect(slots("svg")).toHaveLength(0);
  });

  it("draws the same on a server", () => {
    expect(renderToString(chart())).toContain("Design");
  });
});
