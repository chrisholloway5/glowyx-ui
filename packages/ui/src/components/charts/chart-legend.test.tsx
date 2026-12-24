import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ChartLegend, ChartSizeLegend } from "./chart-legend.js";

const series = [
  { key: "a", label: "Search" },
  { key: "b", label: "Direct" },
  { key: "c", label: "Social" },
];
const pressed = () =>
  screen.getAllByRole("button").map((button) => button.getAttribute("aria-pressed") === "true");
const item = (name: string) => screen.getByRole("button", { name });

describe("ChartLegend", () => {
  it("is a plain list by default", () => {
    render(<ChartLegend series={series} />);
    expect(screen.getAllByRole("listitem").map((each) => each.textContent)).toEqual([
      "Search",
      "Direct",
      "Social",
    ]);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("hides and shows a series, and shows all when the last one is pressed", async () => {
    const change = vi.fn();
    render(<ChartLegend series={series} mode="toggle" onHiddenChange={change} />);
    expect(screen.getByRole("group", { name: "Series" })).toBeInTheDocument();
    await userEvent.click(item("Search"));
    expect(pressed()).toEqual([false, true, true]);
    await userEvent.click(item("Direct"));
    expect(change).toHaveBeenLastCalledWith(["a", "b"]);
    await userEvent.click(item("Social"));
    expect(pressed()).toEqual([true, true, true]);
    expect(change).toHaveBeenLastCalledWith([]);
  });

  it("singles one out with Shift, and brings the others back", () => {
    render(<ChartLegend series={series} mode="toggle" />);
    fireEvent.click(item("Direct"), { shiftKey: true });
    expect(pressed()).toEqual([false, true, false]);
    fireEvent.click(item("Direct"), { shiftKey: true });
    expect(pressed()).toEqual([true, true, true]);
  });

  it("changes hidden keys only through the prop when they are held", async () => {
    const change = vi.fn();
    const legend = (hidden: string[]) => (
      <ChartLegend series={series} mode="toggle" hidden={hidden} onHiddenChange={change} />
    );
    const { rerender } = render(legend(["c"]));
    await userEvent.click(item("Search"));
    expect(change).toHaveBeenCalledTimes(1);
    expect([...(change.mock.calls[0]?.[0] ?? [])].sort()).toEqual(["a", "c"]);
    expect(pressed()).toEqual([true, true, false]);
    rerender(legend(["a", "c"]));
    expect(pressed()).toEqual([false, true, false]);
  });

  it("picks one name, and lets go of it", async () => {
    const change = vi.fn();
    render(<ChartLegend series={series} mode="select" onValueChange={change} />);
    await userEvent.click(item("Social"));
    expect(pressed()).toEqual([false, false, true]);
    await userEvent.click(item("Social"));
    expect(change.mock.calls).toEqual([["c"], [null]]);
  });

  it("folds fifteen names, and unfolds them", async () => {
    const many = Array.from({ length: 15 }, (_, i) => ({ key: `${i}`, label: `Team ${i}` }));
    render(<ChartLegend series={many} />);
    expect(screen.getAllByRole("listitem").length).toBeLessThan(15);
    await userEvent.click(screen.getByRole("button", { name: "Show all 15" }));
    expect(screen.getByText("Team 14")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Show fewer" }));
    expect(screen.queryByText("Team 14")).toBeNull();
  });

  it("makes a table of names, values and shares", () => {
    render(
      <ChartLegend series={series} values={{ a: "40", b: "25", c: "10" }} shares={{ a: "53%" }} />,
    );
    expect(screen.getByRole("rowheader", { name: "Search" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Share" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "53%" })).toBeInTheDocument();
  });
});

describe("ChartSwatch", () => {
  it("tells two full fills apart without their colours, by the dash of their edge", () => {
    render(<ChartLegend series={series} swatch="cell" />);
    const [first, second] = document.querySelectorAll<SVGElement>('[data-slot="chart-swatch"]');
    expect(first?.style.getPropertyValue("--chart-dash")).toBe("none");
    expect(second?.style.getPropertyValue("--chart-dash")).toBe("6 4");
  });
});

describe("ChartSizeLegend", () => {
  it("says what the circles stand for", () => {
    const { container } = render(
      <ChartSizeLegend
        label="Population"
        sizes={[
          { size: 40, label: "100M" },
          { size: 12, label: "10M" },
        ]}
      />,
    );
    expect(container).toHaveTextContent(/Population/);
    expect(container).toHaveTextContent(/100M/);
  });
});
