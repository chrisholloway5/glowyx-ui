import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { type ChartHandle, ChartPanelContext } from "../../hooks/chart-context.js";
import { useChartCursor } from "../../hooks/use-chart-cursor.js";
import { ChartFigure, type ChartFigurePartProps, ChartFigurePlot } from "./chart-figure.js";
import { ChartTooltip } from "./chart-tooltip.js";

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

  it("keeps Backspace on its slider from the browser, after the chart's own use for the key", () => {
    const used: boolean[] = [];
    render(
      <ChartFigure
        slot="pie-chart"
        label="Traffic"
        empty={false}
        summaryText="Search leads."
        table={table(3)}
        onKeyDown={(event) => used.push(event.defaultPrevented)}
      >
        <input type="range" aria-label="Marks" />
        <input aria-label="Note" />
      </ChartFigure>,
    );
    expect(fireEvent.keyDown(screen.getByRole("slider"), { key: "Backspace" })).toBe(false);
    expect(used).toEqual([false]);
    // It takes a letter away here.
    expect(fireEvent.keyDown(screen.getByRole("textbox"), { key: "Backspace" })).toBe(true);
    expect(fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowUp" })).toBe(true);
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

const branches: Record<string, string[]> = {
  House: ["Kitchen", "Garden"],
  Kitchen: ["Lamp", "Oven"],
};
/** A chart without axes, with one level open at a time. */
function Rings({ gone = false }: { gone?: boolean }) {
  const [open, setOpen] = useState("House");
  const plotRef = useRef<HTMLDivElement>(null);
  const place = useRef<string | null>(null);
  const names = gone ? [] : (branches[open] as string[]);
  const cursor = useChartCursor({
    items: names,
    plotRef,
    place,
    start: 0,
    locate: () => null,
    textAt: (i) => `${names[i]}`,
    onPick: (i) => {
      const next = names[i];
      if (!next || !branches[next]) return;
      setOpen(next);
      cursor.goTo("Lamp");
    },
  });
  return (
    <ChartFigure
      slot="rings"
      label="Rooms"
      empty={gone}
      summaryText="The kitchen leads."
      handle={{
        label: "Rooms",
        rows: names,
        series: [],
        values: [],
        visible: names.map((_, i) => i),
        show: cursor.show,
        hide: cursor.hide,
      }}
    >
      <ChartFigurePlot
        slot="rings"
        label="Rooms"
        cursor={cursor}
        plotRef={plotRef}
        aspect="1"
        size="md"
      >
        {cursor.active === null ? null : (
          <ChartTooltip x={50} y={50} title={names[cursor.active]} />
        )}
      </ChartFigurePlot>
    </ChartFigure>
  );
}

describe("ChartFigurePlot", () => {
  const slider = () => screen.getByRole("slider", { name: "Rooms" });

  it("is one tab stop with the chart's name and description, and goes down a branch", () => {
    render(<Rings />);
    expect(slider()).toHaveAccessibleDescription("The kitchen leads.");
    act(() => slider().focus());
    fireEvent.keyDown(slider(), { key: "Enter" });
    expect(slider()).toHaveAttribute("aria-valuetext", "Lamp");
    expect(document.querySelector('[data-slot="chart-tooltip"]')).toHaveTextContent("Lamp");
  });

  it("gives the focus back after a spell without marks", () => {
    const { rerender } = render(<Rings />);
    act(() => slider().focus());
    fireEvent.change(slider(), { target: { value: "1" } });
    rerender(<Rings gone />);
    expect(screen.getByText("No data")).toHaveFocus();
    rerender(<Rings />);
    expect(slider()).toHaveFocus();
    expect(slider()).toHaveAttribute("aria-valuetext", "Garden");
  });

  it("hands the chart over to the panel around it", () => {
    const register = vi.fn<(chart: ChartHandle | null) => void>();
    const { unmount } = render(
      <ChartPanelContext.Provider value={{ register }}>
        <Rings />
      </ChartPanelContext.Provider>,
    );
    const chart = register.mock.calls[0]?.[0];
    expect(chart?.element).toBe(screen.getByRole("figure"));
    expect(chart?.rows).toEqual(["Kitchen", "Garden"]);
    act(() => chart?.show(1));
    expect(slider()).toHaveAttribute("aria-valuetext", "Garden");
    unmount();
    expect(register).toHaveBeenLastCalledWith(null);
  });
});
