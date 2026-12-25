import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  type DataTableModel,
  type UseDataTableOptions,
  useDataTable,
} from "../../hooks/use-data-table.js";
import type { DataColumn } from "../../lib/table-model.js";
import { DataTablePagination, type DataTablePaginationProps } from "./data-table-pagination.js";

interface Order {
  id: string;
  status: string;
}
const orders: Order[] = Array.from({ length: 340 }, (_, i) => ({
  id: `o${i + 1}`,
  status: i % 2 ? "late" : "paid",
}));
const columns: DataColumn<Order>[] = [
  { id: "id", header: "Order" },
  { id: "status", header: "Status", filter: "choice" },
];

let model: DataTableModel<Order>;

function Orders({
  options,
  children,
  ...props
}: Partial<Omit<DataTablePaginationProps<Order>, "table">> & {
  options?: Partial<UseDataTableOptions<Order>>;
  children?: ReactNode;
}) {
  model = useDataTable({
    rows: orders,
    columns,
    getRowId: (order) => order.id,
    defaultState: { pageSize: 25 },
    ...options,
  });
  return (
    <div>
      {children}
      <DataTablePagination table={model} locale="en" {...props} />
    </div>
  );
}

const part = (name: string) =>
  document.querySelector(`[data-slot=data-table-pagination-${name}]`)?.textContent;
const button = (name: string) => screen.getByRole("button", { name });
const pages = () => screen.queryAllByRole("button");

describe("DataTablePagination", () => {
  it("says which rows are shown and goes from page to page", async () => {
    render(<Orders />);
    expect(screen.getByRole("navigation", { name: "Table pages" })).toBeInTheDocument();
    expect(part("range")).toBe("1 to 25 of 340");
    await userEvent.click(button("Next"));
    expect(part("range")).toBe("26 to 50 of 340");
    expect(button("Next")).toHaveFocus();
    await userEvent.click(button("Page 14"));
    expect(part("range")).toBe("326 to 340 of 340");
    expect(button("Next")).toHaveAttribute("aria-disabled", "true");
  });

  it("keeps the first row in view with another page size, and can show all", async () => {
    render(
      <Orders pageSizes={[10, 25, "all"]} options={{ defaultState: { pageSize: 25, page: 3 } }} />,
    );
    const choose = async (name: string) => {
      await userEvent.click(screen.getByRole("combobox", { name: "Rows per page" }));
      await userEvent.click(await screen.findByRole("option", { name }));
      await waitFor(() => expect(screen.queryByRole("option")).toBeNull());
    };
    await choose("10");
    expect(part("range")).toBe("51 to 60 of 340");
    await choose("All");
    expect(part("range")).toBe("1 to 340 of 340");
    expect(model.state).toMatchObject({ page: 1, pageSize: "all" });
    // No pages any more, and still a way back.
    expect(pages()).toHaveLength(0);
    expect(screen.getByRole("combobox")).toHaveTextContent("All");
  });

  it("offers the present size too, and hides the choice if it is told to", async () => {
    const { rerender } = render(<Orders options={{ defaultState: { pageSize: 7 } }} />);
    await userEvent.click(screen.getByRole("combobox"));
    const options = await screen.findAllByRole("option");
    expect(options.map((option) => option.textContent)).toEqual(["7", "10", "25", "50", "100"]);
    await userEvent.keyboard("{Escape}");
    rerender(<Orders pageSizes={false} />);
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("has no pages with one page or without a row", () => {
    const { rerender } = render(<Orders options={{ rows: orders.slice(0, 8) }} />);
    expect(part("range")).toBe("1 to 8 of 8");
    expect(pages()).toHaveLength(0);
    expect(screen.getByRole("combobox")).toBeInTheDocument();
    rerender(<Orders options={{ rows: [] }} />);
    expect(part("range")).toBe("0 rows");
    expect(pages()).toHaveLength(0);
  });

  describe("on a server that doesn't know how many rows there are", () => {
    const server = (count: number, page = 3): Partial<UseDataTableOptions<Order>> => ({
      mode: "server",
      rows: orders.slice(0, count),
      defaultState: { pageSize: 25, page },
    });

    it("shows no last page, and follows hasNext", () => {
      const { rerender } = render(<Orders options={server(25)} hasNext />);
      expect(part("range")).toBe("51 to 75");
      expect(screen.queryByRole("button", { name: /Page/ })).toBeNull();
      expect(document.body).not.toHaveTextContent(" of ");
      expect(button("Next")).not.toHaveAttribute("aria-disabled");
      rerender(<Orders options={server(25)} hasNext={false} />);
      expect(button("Next")).toHaveAttribute("aria-disabled", "true");
    });

    it("takes a page that isn't full for the last one", () => {
      const { rerender } = render(<Orders options={server(25)} />);
      expect(button("Next")).not.toHaveAttribute("aria-disabled");
      rerender(<Orders options={server(9)} />);
      expect(part("range")).toBe("51 to 59");
      expect(button("Next")).toHaveAttribute("aria-disabled", "true");
      rerender(<Orders options={server(0)} />);
      expect(part("range")).toBe("0 rows");
      expect(button("Previous")).not.toHaveAttribute("aria-disabled");
    });
  });

  it("takes a second press while the page is on its way", async () => {
    const onStateChange = vi.fn();
    render(
      <Orders
        loading
        options={{ mode: "server", rows: orders.slice(0, 25), rowCount: 340, onStateChange }}
      />,
    );
    await userEvent.click(button("Page 2"));
    await userEvent.click(button("Page 3"));
    expect(onStateChange.mock.calls.map(([{ page }]) => page)).toEqual([2, 3]);
    expect(button("Page 3")).toHaveAttribute("aria-current", "page");
  });

  describe("the selection", () => {
    const some = (selected: string[], own: object = {}): Partial<UseDataTableOptions<Order>> => ({
      selectionMode: "multiple",
      defaultState: { pageSize: 25, selected, ...own },
    });

    it("counts rows on other pages and those that a filter hides", () => {
      const { unmount } = render(<Orders options={some(["o1", "o2", "o30"])} />);
      expect(part("selected")).toBe("3 selected, 1 on other pages");
      unmount();
      const filters = [{ id: "a", field: "status", operator: "is", value: ["late"] }];
      render(<Orders options={some(["o1", "o2", "o3"], { filters })} />);
      expect(part("selected")).toBe("3 selected, 2 hidden by filters");
    });

    it("says nothing without one, or when it is told not to", () => {
      const { rerender } = render(<Orders options={some([])} />);
      expect(part("selected")).toBeUndefined();
      rerender(<Orders options={some([])} showSelected={false} />);
      act(() => model.toggleRow("o1"));
      expect(model.state.selected).toEqual(["o1"]);
      expect(part("selected")).toBeUndefined();
    });

    it("says so when it is every row, also of a server without a number", () => {
      const all = { allMatching: true };
      const { unmount } = render(<Orders options={some([], all)} />);
      expect(part("selected")).toBe("All selected");
      unmount();
      render(<Orders options={{ ...some([], all), mode: "server" }} />);
      expect(part("selected")).toBe("All selected");
    });

    it("only says that a server's rows aren't here", () => {
      render(
        <Orders
          options={{
            ...some(["o1", "o90"]),
            mode: "server",
            rows: orders.slice(0, 25),
            rowCount: 99,
          }}
        />,
      );
      expect(part("selected")).toBe("2 selected, 1 not on this page");
    });
  });

  it("takes the table's box to its top after a press here, and not for a page from elsewhere", async () => {
    render(
      <Orders>
        <div data-slot="table-container" data-testid="box">
          <table />
        </div>
      </Orders>,
    );
    const box = screen.getByTestId("box");
    box.scrollTo = vi.fn();
    Object.defineProperty(box, "scrollTop", { value: 300 });
    act(() => model.setPage(4));
    expect(part("range")).toBe("76 to 100 of 340");
    expect(box.scrollTo).not.toHaveBeenCalled();
    await userEvent.click(button("Next"));
    expect(box.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  });

  it("goes to a page by its number", async () => {
    render(<Orders jump />);
    await userEvent.type(screen.getByRole("textbox", { name: "Go to page" }), "9{Enter}");
    expect(model.state.page).toBe(9);
  });

  it("speaks another language", () => {
    render(
      <Orders
        locale="de"
        label="Seiten der Tabelle"
        options={{ rows: Array.from({ length: 1200 }, (_, i) => ({ id: `${i}`, status: "" })) }}
        labels={{
          next: "Weiter",
          pageSize: "Zeilen je Seite",
          range: (from, to, total) => `${from} bis ${to} von ${total}`,
        }}
      />,
    );
    expect(part("range")).toBe("1 bis 25 von 1.200");
    expect(button("Weiter")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Zeilen je Seite" })).toBeInTheDocument();
  });

  it("can be put out of use", () => {
    render(<Orders disabled />);
    expect(screen.getByRole("combobox")).toBeDisabled();
    expect(button("Next")).toHaveAttribute("aria-disabled", "true");
  });
});
