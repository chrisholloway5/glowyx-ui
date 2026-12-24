import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ChartTable, type ChartTableProps } from "./chart-table.js";

const data = [
  { month: "Jan", sales: 100, cost: 9 },
  { month: "Feb", sales: 9, cost: null },
  { month: "Mar", sales: null, cost: 40 },
  { month: "Apr", sales: 25, cost: 5 },
];
type Row = (typeof data)[number];
const table = (props: Partial<ChartTableProps<Row>> = {}) => (
  <ChartTable
    data={data}
    index="month"
    series={[
      { key: "sales", label: "Sales" },
      { key: "cost", label: "Cost" },
    ]}
    label="Sales by month"
    indexLabel="Month"
    locale="en-US"
    {...props}
  />
);
const names = () => screen.getAllByRole("rowheader").map((cell) => cell.textContent);
const head = (name: string) =>
  within(screen.getByRole("columnheader", { name: new RegExp(name) })).getByRole("button");
const order = () => screen.getByRole("columnheader", { name: /Sales/ }).getAttribute("aria-sort");

describe("ChartTable", () => {
  it("is a table with the caption, the headers and the text for a missing value", () => {
    render(table());
    expect(screen.getByRole("table", { name: "Sales by month" })).toBeInTheDocument();
    expect(screen.getAllByRole("cell", { name: "No data" })).toHaveLength(2);
    expect(names()).toEqual(["Jan", "Feb", "Mar", "Apr"]);
  });

  it("sorts by number, keeps missing values last, and restores the order", async () => {
    render(table());
    await userEvent.click(head("Sales"));
    const first = names();
    const way = order();
    await userEvent.click(head("Sales"));
    const both = { [way ?? ""]: first, [order() ?? ""]: names() };
    expect(both).toEqual({
      ascending: ["Feb", "Apr", "Jan", "Mar"],
      descending: ["Jan", "Apr", "Feb", "Mar"],
    });
    await userEvent.click(head("Sales"));
    expect(names()).toEqual(["Jan", "Feb", "Mar", "Apr"]);
  });

  it("sorts dates by time", async () => {
    render(
      <ChartTable
        data={[
          { day: "2026-02-10", n: 1 },
          { day: "2025-12-01", n: 2 },
          { day: "2026-01-05", n: 3 },
        ]}
        index="day"
        indexScale="time"
        series={[{ key: "n", label: "Count" }]}
        label="Days"
        locale="en-US"
      />,
    );
    const button = within(screen.getByRole("columnheader", { name: /day/ })).getByRole("button");
    await userEvent.click(button);
    const values = screen.getAllByRole("cell").map((cell) => cell.textContent);
    expect([values.join(), [...values].reverse().join()]).toContain("2,3,1");
  });

  it("leaves missing values out of the total and the mean", () => {
    const { rerender } = render(table({ total: "sum" }));
    const last = () => screen.getAllByRole("row").at(-1);
    expect(last()).toHaveTextContent("Total13454");
    rerender(table({ total: "mean" }));
    expect(last()).toHaveTextContent("Mean44.66718");
  });

  it("comes in pages, and says where one is", async () => {
    render(table({ maxRows: 3 }));
    expect(names()).toHaveLength(3);
    expect(screen.getByText("1 to 3 of 4")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(names()).toEqual(["Apr"]);
  });

  it("has plain headers when it can't be sorted", () => {
    render(table({ sortable: false }));
    expect(screen.queryByRole("button")).toBeNull();
  });
});
