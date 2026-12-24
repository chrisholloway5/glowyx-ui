import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Heatmap, type HeatmapProps } from "./heatmap.js";

interface Row {
  day: string;
  h9: number | null;
  h14: number | null;
  h20: number | null;
}
const rows: Row[] = [
  { day: "Monday", h9: 0, h14: 12, h20: 7 },
  { day: "Tuesday", h9: 3, h14: 42, h20: null },
];
const hours = [
  { key: "h9", label: "9:00" },
  { key: "h14", label: "14:00" },
  { key: "h20", label: "20:00" },
] as const;
const orders = { one: "{value} order", other: "{value} orders" };

const chart = (props: Partial<HeatmapProps<Row>> = {}) => (
  <Heatmap
    data={rows}
    index="day"
    series={hours}
    valueLabel={orders}
    label="Orders by hour"
    locale="en-US"
    {...props}
  />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="heatmap-${name}"]`));
const slider = () => screen.getByRole("slider", { name: "Orders by hour" });
const said = () => slider().getAttribute("aria-valuetext");
const table = () =>
  within(screen.getByRole("table", { name: "Orders by hour" }))
    .getAllByRole("row")
    .map((row) => Array.from(row.children, (cell) => cell.textContent));

afterEach(() => vi.restoreAllMocks());

describe("Heatmap", () => {
  it("draws zero as the lightest step and hatches a missing value", () => {
    render(chart());
    const cells = slots("cell");
    expect(cells).toHaveLength(6);
    expect(cells[0]).not.toHaveAttribute("data-missing");
    expect(cells[0]).toHaveTextContent("0");
    expect(cells[5]).toHaveAttribute("data-missing");
    expect(slots("legend-no-value")).toHaveLength(1);
  });

  it("begins at the first cell and says row, column and value", () => {
    render(chart());
    expect(said()).toBe("Monday, 9:00: 0 orders");
  });

  it("goes in both directions by the arrow keys, and stops at the edge", async () => {
    render(chart());
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}");
    expect(said()).toBe("Tuesday, 9:00: 3 orders");
    await userEvent.keyboard("{ArrowDown}{ArrowRight}");
    expect(said()).toBe("Tuesday, 14:00: 42 orders");
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    expect(said()).toBe("Tuesday, 20:00: No data");
    await userEvent.keyboard("{Home}{ArrowUp}{ArrowUp}{ArrowLeft}");
    expect(said()).toBe("Monday, 9:00: 0 orders");
  });

  it("goes the way the picture does in a right-to-left page", async () => {
    render(<div style={{ direction: "rtl" }}>{chart()}</div>);
    await userEvent.tab();
    await userEvent.keyboard("{ArrowLeft}");
    expect(said()).toBe("Monday, 14:00: 12 orders");
  });

  it("shows the cell in a tooltip", async () => {
    render(chart());
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    const tooltip = document.querySelector('[data-slot="chart-tooltip"]');
    expect(tooltip).toHaveTextContent("Monday14:0012 orders");
    expect(slots("active")).toHaveLength(1);
  });

  it("has every value in its table, and names the extremes", () => {
    render(chart({ indexLabel: "Day" }));
    expect(table()).toEqual([
      ["Day", "9:00", "14:00", "20:00"],
      ["Monday", "0 orders", "12 orders", "7 orders"],
      ["Tuesday", "3 orders", "42 orders", "No data"],
    ]);
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(
      "Highest: 42 orders at Tuesday, 14:00. Lowest: 0 orders at Monday, 9:00.",
    );
  });

  it("adds sums without the missing values", () => {
    render(chart({ totals: "both" }));
    expect(slots("row-total").map((sum) => sum.textContent)).toEqual(["19", "45"]);
    expect(slots("column-total").map((sum) => sum.textContent)).toEqual(["3", "54", "7"]);
    expect(table()[0]?.at(-1)).toBe("Total");
    expect(table().at(-1)).toEqual(["Total", "3", "54", "7", "64"]);
  });

  it("picks a cell and lets go of it, with its row and its column", async () => {
    const onValueChange = vi.fn();
    render(chart({ onValueChange }));
    expect(screen.getByText("Point at a cell to select it")).toBeInTheDocument();
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith("Monday:h14", { row: 0, column: "h14" });
    expect(slots("picked")).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Deselect Monday, 14:00" }));
    expect(onValueChange).toHaveBeenLastCalledWith(null, null);
    expect(slots("picked")).toHaveLength(0);
  });

  it("shows the cell it is given, begins there, and leaves changes to the caller", async () => {
    render(chart({ value: "Tuesday:h14" }));
    expect(said()).toBe("Tuesday, 14:00: 42 orders");
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    expect(slots("picked")).toHaveLength(1);
  });

  it("can't be picked from without being asked", async () => {
    render(chart());
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(slots("picked")).toHaveLength(0);
  });

  it("shows the cell under a pointer", () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      const row = slots("row").indexOf(this as HTMLElement);
      return row < 0 ? new DOMRect(0, 0, 400, 100) : new DOMRect(100, 20 + row * 40, 300, 40);
    });
    render(chart());
    const cell = slots("cell")[4] as HTMLElement;
    fireEvent.pointerMove(cell, { clientX: 250, clientY: 80, pointerType: "mouse" });
    expect(said()).toBe("Tuesday, 14:00: 42 orders");
    fireEvent.pointerMove(slots("row-name")[0] as HTMLElement, { clientX: 20, clientY: 40 });
    expect(slots("active")).toHaveLength(0);
  });

  it("says there is no data, and nothing else", () => {
    const { rerender } = render(chart({ data: [] }));
    expect(screen.getByRole("figure")).toHaveTextContent("No data");
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
    expect(slots("legend")).toHaveLength(0);
    rerender(chart({ data: [{ day: "Monday", h9: null, h14: null, h20: null }] }));
    expect(slots("cell")).toHaveLength(0);
    rerender(chart());
    expect(slots("cell")).toHaveLength(6);
  });

  it("keeps the picked cell and the reader's place while the data is away", async () => {
    const { rerender } = render(chart({ defaultValue: null }));
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}{ArrowRight}{Enter}{ArrowLeft}");
    rerender(chart({ defaultValue: null, data: [], loading: true }));
    rerender(chart({ defaultValue: null }));
    expect(slots("picked")).toHaveLength(1);
    expect(slots("picked")[0]?.style.gridArea).toBe("3 / 3");
    expect(said()).toBe("Tuesday, 9:00: 3 orders");
  });

  it("says that a row without values has no sum, and not a dash", () => {
    render(
      chart({ data: [...rows, { day: "Sunday", h9: null, h14: null, h20: null }], totals: "rows" }),
    );
    expect(slots("row-total")[2]).toHaveTextContent("–");
    expect(table().at(-1)).toEqual(["Sunday", "No data", "No data", "No data", "No data"]);
  });

  it("takes the words for the steps of its key", () => {
    render(chart({ rangeLabel: (from, to) => `${from} bis ${to}` }));
    expect(slots("legend-range")[0]).toHaveTextContent("0 bis 10");
  });

  it("draws a single cell, and rows of the same name", () => {
    const { unmount } = render(chart({ data: rows.slice(0, 1), series: hours.slice(1, 2) }));
    expect(said()).toBe("Monday, 14:00: 12 orders");
    unmount();
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(chart({ data: [...rows, ...rows] }));
    expect(slots("cell")).toHaveLength(12);
    expect(error).not.toHaveBeenCalled();
  });

  it("renders on a server", () => {
    const html = renderToString(chart());
    expect(html).toContain("heatmap-cell");
    expect(html).toContain("42 orders");
  });
});

describe("Heatmap with categories", () => {
  const access = [
    { role: "Editor", posts: "edit", billing: "none" },
    { role: "Owner", posts: "edit", billing: "" },
  ];
  const kinds = [
    { key: "edit", label: "Can edit", mark: "E" },
    { key: "none", label: "No access" },
  ];
  const draw = () =>
    render(
      <Heatmap
        data={access}
        index="role"
        series={[
          { key: "posts", label: "Posts" },
          { key: "billing", label: "Billing" },
        ]}
        categories={kinds}
        label="Who may do what"
        totals="both"
        locale="en-US"
      />,
    );

  it("writes the kind in the cell, and not only its colour", () => {
    draw();
    const values = slots("value");
    expect(values.map((value) => value.textContent)).toEqual(["E", "No access", "E"]);
    for (const value of values) expect(value).not.toHaveClass("hidden");
    expect(slots("category").map((kind) => kind.textContent)).toEqual([
      "ECan edit",
      "No access",
      "No data",
    ]);
  });

  it("says the kind in full, counts them, and has no sums", () => {
    draw();
    expect(screen.getByRole("slider")).toHaveAttribute("aria-valuetext", "Editor, Posts: Can edit");
    expect(screen.getByRole("figure")).toHaveAccessibleDescription("Can edit: 2, No access: 1");
    expect(slots("row-total")).toHaveLength(0);
    expect(screen.queryByText("Total")).not.toBeInTheDocument();
  });
});
