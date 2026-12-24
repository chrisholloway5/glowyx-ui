import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChartPanelContext } from "../../hooks/chart-context.js";
import { ChartFigure, type ChartFigurePartProps } from "./chart-figure.js";

const table = (count: number) => ({
  head: ["Part", "Share"],
  rows: Array.from({ length: count }, (_, i) => ({ header: `Part ${i}`, cells: [`${i}%`] })),
  foot: { header: "Total", cells: ["100%"] },
});
const figure = (props: Partial<ChartFigurePartProps> = {}) => (
  <ChartFigure
    slot="pie-chart"
    label="Traffic"
    empty={false}
    summaryText="Search leads."
    table={table(3)}
    {...props}
  >
    <div data-testid="drawing" />
  </ChartFigure>
);

describe("ChartFigure", () => {
  it("names the figure and its table, and describes it", () => {
    render(figure());
    const chart = screen.getByRole("figure", { name: "Traffic" });
    expect(chart).toHaveAccessibleDescription("Search leads.");
    const rows = within(screen.getByRole("table", { name: "Traffic" })).getAllByRole("row");
    expect(rows).toHaveLength(5);
    expect(rows.at(-1)).toHaveTextContent("Total100%");
  });

  it("prefers the caller's description, and leaves the summary out when asked", () => {
    const { rerender } = render(figure({ description: "Last 30 days" }));
    expect(screen.getByRole("figure")).toHaveAccessibleDescription("Last 30 days");
    rerender(figure({ summary: false }));
    expect(screen.getByRole("figure")).not.toHaveAccessibleDescription();
  });

  it("shows the label and the description when they are to be seen", () => {
    render(figure({ showLabel: true, description: "Last 30 days" }));
    const [name] = screen.getAllByText("Traffic").filter((text) => text.tagName !== "CAPTION");
    expect(name?.closest(".sr-only")).toBeNull();
    expect(screen.getByText("Last 30 days").closest(".sr-only")).toBeNull();
  });

  it("shows the text for no data, and neither the drawing nor a table", () => {
    render(figure({ empty: true, emptyLabel: "Nothing sold yet" }));
    expect(screen.getByText("Nothing sold yet")).toBeVisible();
    expect(screen.queryByTestId("drawing")).toBeNull();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("holds its place while the data is on its way, and keeps what it has", () => {
    const { rerender } = render(figure({ empty: true, loading: true, loadingLabel: "One moment" }));
    expect(screen.getByRole("figure")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("One moment")).toBeInTheDocument();
    rerender(figure({ loading: true }));
    expect(screen.getByTestId("drawing")).toBeInTheDocument();
  });

  it("caps the table and says by how much", () => {
    render(figure({ table: table(1234), moreRows: "{count} more parts" }));
    // The head, 500 rows, what is missing, and the total.
    expect(screen.getAllByRole("row")).toHaveLength(503);
    expect(screen.getByRole("cell", { name: "734 more parts" })).toBeInTheDocument();
  });

  it("leaves its table out in a panel that shows one", () => {
    render(
      <ChartPanelContext.Provider value={{ hasTable: true }}>
        {figure()}
      </ChartPanelContext.Provider>,
    );
    expect(screen.queryByRole("table")).toBeNull();
  });
});
