import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { Fragment, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  type DataTableModel,
  type UseDataTableOptions,
  useDataTable,
} from "../../hooks/use-data-table.js";
import type { DataColumn } from "../../lib/table-model.js";
import {
  DataTableBulkBar,
  type DataTableBulkBarProps,
  type DataTableBulkSelection,
} from "./data-table-bulk-bar.js";
import { SelectionBarAction } from "./selection-bar.js";

interface Order {
  id: string;
  status: string;
}
const orders: Order[] = Array.from({ length: 40 }, (_, i) => ({
  id: `o${i + 1}`,
  status: i % 2 ? "late" : "paid",
}));
const columns: DataColumn<Order>[] = [
  { id: "id", header: "Order" },
  { id: "status", header: "Status", filter: "choice" },
];
const late = [{ id: "f", field: "status", operator: "is", value: ["late"] }];

let model: DataTableModel<Order>;

function Orders({
  options,
  children = <SelectionBarAction>Archive</SelectionBarAction>,
  empty = <p>No orders</p>,
  ...props
}: Partial<Omit<DataTableBulkBarProps<Order>, "table">> & {
  options?: Partial<UseDataTableOptions<Order>>;
  empty?: ReactNode;
}) {
  model = useDataTable({
    rows: orders,
    columns,
    getRowId: (order) => order.id,
    selectionMode: "multiple",
    ...options,
  });
  return (
    <div>
      {model.pageRows.length > 0 ? (
        <table>
          <tbody>
            {model.pageRows.map((order) => (
              <tr key={order.id}>
                <td>
                  <input
                    type="checkbox"
                    aria-label={order.id}
                    checked={model.isSelected(order)}
                    onChange={() => model.toggleRow(order.id)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        empty
      )}
      <DataTableBulkBar table={model} locale="en" {...props}>
        {children}
      </DataTableBulkBar>
    </div>
  );
}

const selected = (...ids: string[]) => ({ defaultState: { selected: ids } });
const part = (name: string) =>
  document.querySelector(`[data-slot=data-table-bulk-bar-${name}]`)?.textContent;
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const offer = () => screen.queryByRole("button", { name: /^Select all/ });

describe("DataTableBulkBar", () => {
  it("comes with the first row and goes with the last", async () => {
    render(<Orders />);
    expect(screen.queryByRole("toolbar")).toBeNull();
    await userEvent.click(screen.getByRole("checkbox", { name: "o2" }));
    expect(
      await screen.findByRole("toolbar", { name: "Actions for the selected rows" }),
    ).toBeInTheDocument();
    expect(part("count")).toBe("1 selected");
    expect(screen.getByRole("checkbox", { name: "o2" })).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(model.state.selected).toEqual([]);
    await waitFor(() => expect(screen.queryByRole("toolbar")).toBeNull());
  });

  it("counts rows on other pages and those that a filter hides", () => {
    const { unmount } = render(<Orders options={selected("o1", "o2", "o12", "o13")} />);
    expect(part("count")).toBe("4 selected");
    expect(part("where")).toBe("2 on other pages");
    unmount();
    render(<Orders options={{ defaultState: { filters: late, selected: ["o1", "o2", "o38"] } }} />);
    expect(part("where")).toBe("1 on other pages, 1 hidden by a filter");
  });

  describe("all that match", () => {
    const page = Array.from({ length: 10 }, (_, i) => `o${i + 1}`);

    it("offers the other pages once this one is selected whole", async () => {
      render(<Orders options={selected(...page.slice(1))} />);
      expect(offer()).toBeNull();
      await userEvent.click(screen.getByRole("checkbox", { name: "o1" }));
      expect(offer()).toHaveTextContent("Select all 40");
      const press = offer() as HTMLElement;
      await userEvent.click(press);
      expect(model.state).toMatchObject({ allMatching: true });
      expect(part("count")).toBe("40 selected");
      expect(part("where")).toBeUndefined();
      // Its own press doesn't lose the focus.
      expect(press).toHaveFocus();

      act(() => model.setFilters(late));
      expect(model.state.allMatching).toBe(false);
      expect(part("where")).toBe("10 on other pages, 20 hidden by a filter");
    });

    it("says that it means the filter, and leaves out rows that can't be selected", async () => {
      render(
        <Orders
          options={{
            defaultState: { filters: late },
            isRowSelectable: (order) => order.id !== "o40",
          }}
        />,
      );
      act(() => void model.togglePage(true));
      expect(await screen.findByRole("button", { name: "Select all 19 that match" })).toBeVisible();
    });

    it("gives a server the filter, and goes back to this page when a row is taken out", async () => {
      let got: DataTableBulkSelection | undefined;
      render(
        <Orders
          options={{
            mode: "server",
            rows: orders.slice(0, 10),
            rowCount: 340,
            defaultState: { filters: late, selected: page },
          }}
        >
          {(selection: DataTableBulkSelection) => {
            got = selection;
            return <SelectionBarAction>Archive</SelectionBarAction>;
          }}
        </Orders>,
      );
      expect(got).toMatchObject({ count: 10, allMatching: false, ids: page });
      await userEvent.click(button("Select all 340 that match"));
      expect(got).toMatchObject({ count: 340, allMatching: true, ids: [], filters: late });
      expect(part("count")).toBe("340 selected");
      await userEvent.click(screen.getByRole("checkbox", { name: "o3" }));
      expect(got).toMatchObject({ count: 9, allMatching: false });
      expect(got?.ids).not.toContain("o3");
    });

    it("offers it without a number when only the server knows", async () => {
      render(
        <Orders
          options={{
            mode: "server",
            rows: orders.slice(0, 10),
            defaultState: { search: "o", selected: page },
          }}
        />,
      );
      await userEvent.click(button("Select all that match"));
      expect(part("count")).toBe("All matching rows selected");
    });

    it("can be left out, and isn't there for a table with one page", () => {
      const { rerender } = render(<Orders showSelectAll={false} options={selected(...page)} />);
      expect(offer()).toBeNull();
      rerender(<Orders options={{ ...selected(...page), rows: orders.slice(0, 10) }} />);
      expect(offer()).toBeNull();
    });
  });

  describe("after an action", () => {
    it("keeps those that failed, says so, and forgets it with another row", async () => {
      const onClick = vi.fn(async () => ({ failed: ["o2"] }));
      render(
        <Orders options={selected("o1", "o2", "o3")}>
          <SelectionBarAction onClick={onClick}>Archive</SelectionBarAction>
        </Orders>,
      );
      await userEvent.click(button("Archive"));
      await waitFor(() => expect(part("message")).toBe("1 of 3 failed"));
      expect(model.state.selected).toEqual(["o2"]);
      expect(part("count")).toBe("1 selected");
      await waitFor(() => expect(part("voice")).toContain("1 of 3 failed"));
      act(() => model.toggleRow("o5"));
      expect(part("message")).toBeUndefined();
    });

    it("takes out what it was for, and not what was selected since", async () => {
      let done = () => {};
      const onClick = () =>
        new Promise<void>((resolve) => {
          done = resolve;
        });
      render(
        <Orders clearAfter options={selected("o1", "o2")}>
          <SelectionBarAction onClick={onClick}>Archive</SelectionBarAction>
        </Orders>,
      );
      await userEvent.click(button("Archive"));
      expect(button("Archive")).toHaveAttribute("aria-busy", "true");
      act(() => model.toggleRow("o7"));
      await act(async () => done());
      expect(model.state.selected).toEqual(["o7"]);
    });

    it("leaves the selection without clearAfter, and with a press that only opens something", async () => {
      const { rerender } = render(
        <Orders options={selected("o1")}>
          <SelectionBarAction onClick={async () => {}}>Archive</SelectionBarAction>
        </Orders>,
      );
      await userEvent.click(button("Archive"));
      expect(model.state.selected).toEqual(["o1"]);
      rerender(
        <Orders clearAfter>
          <SelectionBarAction onClick={() => {}}>Archive</SelectionBarAction>
        </Orders>,
      );
      await userEvent.click(button("Archive"));
      expect(model.state.selected).toEqual(["o1"]);
    });

    it("gives the focus to the table, or to what is there for it", async () => {
      const { rerender } = render(<Orders options={selected("o1")} />);
      act(() => button("Archive").focus());
      act(() => model.clearSelection());
      expect(screen.getByRole("checkbox", { name: "o1" })).toHaveFocus();

      act(() => model.toggleRow("o1"));
      act(() => (screen.getByRole("button", { name: "Archive" }) as HTMLElement).focus());
      rerender(<Orders options={{ rows: [] }} empty={<button type="button">New order</button>} />);
      expect(button("New order")).toHaveFocus();
    });
  });

  it("takes the actions out of a fragment one by one", () => {
    render(
      <Orders options={selected("o1")}>
        {() => (
          <>
            <SelectionBarAction>Archive</SelectionBarAction>
            <Fragment key="more">
              <SelectionBarAction>Export</SelectionBarAction>
              {false}
            </Fragment>
          </>
        )}
      </Orders>,
    );
    expect(document.querySelectorAll("[data-slot=selection-bar-item]")).toHaveLength(2);
  });

  it("shows a message of the app's own", () => {
    render(<Orders options={selected("o1")} message="You may not archive this one." />);
    expect(part("message")).toBe("You may not archive this one.");
  });

  it("takes the toolbar's place, and leaves the header out of the way", async () => {
    const { container, unmount } = render(
      <Orders variant="toolbar" head={<button type="button">Columns</button>} />,
    );
    expect(button("Columns")).toBeInTheDocument();
    act(() => model.toggleRow("o1"));
    expect(await screen.findByRole("toolbar")).toHaveAttribute("data-variant", "replace");
    // It keeps its place, and nobody can see or reach it.
    expect(document.querySelector("[data-slot=selection-bar-head]")).toHaveClass("invisible");
    await expectNoA11yViolations(container);
    unmount();
    render(<Orders variant="header" options={selected("o1")} />);
    expect(document.querySelector("[data-slot=data-table-bulk-bar-strip]")).toContainElement(
      screen.getByRole("toolbar"),
    );
  });
});
