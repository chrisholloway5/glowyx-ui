import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  type DataTableModel,
  type UseDataTableOptions,
  useDataTable,
} from "../../hooks/use-data-table.js";
import type { QueryEditorProps, QueryOption } from "../../lib/query-conditions.js";
import type { DataColumn } from "../../lib/table-model.js";
import {
  ActiveFilters,
  ColumnFilterButton,
  type ColumnFilterButtonProps,
  DataTableFilters,
  type DataTableFiltersProps,
} from "./data-table-filters.js";

interface Order {
  id: string;
  status: string | null;
  amount: number;
  day: string;
  customer: string;
  gift: boolean;
}
const statuses = ["paid", "late", "paid", null, "open"];
const orders: Order[] = Array.from({ length: 20 }, (_, i) => ({
  id: `o${i + 1}`,
  status: statuses[i % 5] as string | null,
  amount: (i + 1) * 10,
  day: `2026-03-${String(i + 1).padStart(2, "0")}`,
  customer: i % 2 ? "Ada" : "Ben",
  gift: i % 4 === 0,
}));
const columns: DataColumn<Order>[] = [
  {
    id: "status",
    header: "Status",
    filter: {
      kind: "choice",
      options: [
        { value: "paid", label: "Paid" },
        { value: "late", label: "Late" },
        { value: "open", label: "Open" },
        { value: "sent", label: "Sent" },
      ],
    },
  },
  { id: "amount", header: "Amount", filter: "number" },
  { id: "day", header: "Day", filter: "date" },
  { id: "customer", header: "Customer", filter: "text" },
  { id: "gift", header: "Gift", filter: "boolean" },
];

let model: DataTableModel<Order>;
type Options = Partial<UseDataTableOptions<Order>>;

function Table({
  options,
  children,
}: {
  options?: Options | undefined;
  children: (table: DataTableModel<Order>) => ReactNode;
}) {
  model = useDataTable({ rows: orders, columns, getRowId: (order) => order.id, ...options });
  return <div>{children(model)}</div>;
}

const one = (
  column: string,
  props: Partial<ColumnFilterButtonProps<Order>> = {},
  options?: Options,
) => (
  <Table options={options}>
    {(table) => <ColumnFilterButton table={table} column={column} locale="en-GB" {...props} />}
  </Table>
);
const all = (props: Partial<DataTableFiltersProps<Order>> = {}, options?: Options) => (
  <Table options={options}>
    {(table) => <DataTableFilters table={table} locale="en-GB" {...props} />}
  </Table>
);
const filtered = (field: string, operator: string, value?: unknown): Options => ({
  defaultState: { filters: [{ id: field, field, operator, value }] },
});
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const box = (name: string | RegExp) => screen.getByRole("checkbox", { name });
const openIt = async () => {
  await userEvent.click(button(/^Filter by/));
  return screen.findByRole("dialog");
};
/** What is on, without the ids. */
const on = () => model.state.filters.map(({ field, operator, value }) => [field, operator, value]);

/** An editor of an app's own. */
function Weeks({ onValueChange, close }: QueryEditorProps) {
  return (
    <button
      type="button"
      onClick={() => {
        onValueChange(["2026-03-02", "2026-03-08"]);
        close();
      }}
    >
      Second week
    </button>
  );
}

describe("ColumnFilterButton", () => {
  it("filters at every tick and says what is on", async () => {
    render(one("status"));
    expect(button("Filter by Status")).toBeInTheDocument();
    await openIt();
    await userEvent.click(box(/Paid/));
    expect(on()).toEqual([["status", "is", ["paid"]]]);
    expect(model.rowCount).toBe(8);
    await userEvent.click(box(/Late/));
    expect(button("Filter by Status: Paid, Late")).toBeInTheDocument();
    await userEvent.click(box(/Open/));
    expect(button("Filter by Status: 3")).toBeInTheDocument();
    await userEvent.click(button("Clear"));
    expect(on()).toEqual([]);
    // The popover stays, and so does the focus.
    expect(button("Clear")).toHaveFocus();
    expect(button("Clear")).toHaveAttribute("aria-disabled", "true");
  });

  it("takes a ref of any kind of element, as the other parts of a table do", () => {
    const ref = createRef<HTMLElement>();
    render(
      <Table>
        {(table) => <ColumnFilterButton ref={ref} table={table} column="status" locale="en-GB" />}
      </Table>,
    );
    expect(ref.current).toBe(button("Filter by Status"));
  });

  it("counts without the column's own filter, and with those of the others", async () => {
    render(
      one(
        "status",
        {},
        {
          defaultState: {
            filters: [
              { id: "1", field: "status", operator: "is", value: ["sent"] },
              { id: "2", field: "amount", operator: "at-most", value: 100 },
            ],
          },
        },
      ),
    );
    await openIt();
    expect(
      screen.getAllByRole("checkbox").map((each) => each.closest("label")?.textContent),
    ).toEqual(["Paid4", "Late2", "Open2", "Sent0", "No value2"]);
    // Ticked, and nothing has it: it stays, or nobody could take it out.
    expect(box(/Sent/)).toBeChecked();
  });

  it("finds rows without a value, and nothing else with them", async () => {
    render(one("status"));
    await openIt();
    await userEvent.click(box(/Paid/));
    await userEvent.click(box(/No value/));
    expect(on()).toEqual([["status", "empty", undefined]]);
    expect(model.rowCount).toBe(4);
    expect(button("Filter by Status: No value")).toBeInTheDocument();
    await userEvent.click(box(/Late/));
    expect(on()).toEqual([["status", "is", ["late"]]]);
  });

  describe("on a server", () => {
    const server: Options = { mode: "server", rows: orders.slice(0, 5), rowCount: 340 };

    it("counts nothing by itself, and shows the numbers it is given", async () => {
      const { unmount } = render(one("status", {}, server));
      await openIt();
      expect(box("Paid")).toBeInTheDocument();
      unmount();
      render(one("status", { counts: { paid: 1200, late: 3, "": 7 } }, server));
      await openIt();
      expect(box(/^Paid ?1,200$/)).toBeInTheDocument();
      expect(box(/^No value ?7$/)).toBeInTheDocument();
      expect(box("Open")).toBeInTheDocument();
    });

    it("says how many match once the rows are there", async () => {
      const { rerender, container } = render(one("status", {}, server));
      await openIt();
      await userEvent.click(box("Paid"));
      const said = () => container.querySelector("[data-slot=column-filter] > :last-child");
      await new Promise((resolve) => setTimeout(resolve, 600));
      expect(said()).toBeEmptyDOMElement();
      rerender(one("status", {}, { ...server, rows: orders.slice(5, 7), rowCount: 2 }));
      await waitFor(() => expect(said()).toHaveTextContent("Rows that match: 2"));
    });
  });

  it("searches a long list, draws 200 of it at most, and goes through it with the arrow keys", async () => {
    const options = Array.from({ length: 500 }, (_, i) => ({
      value: `c${i}`,
      label: i === 499 ? "Zürich" : `City ${i}`,
    }));
    const many: DataColumn<Order>[] = [
      { id: "customer", header: "City", filter: { kind: "choice", options } },
    ];
    render(one("customer", { counts: "none" }, { rows: [], columns: many }));
    await openIt();
    expect(screen.getAllByRole("checkbox")).toHaveLength(200);
    expect(screen.getByText("200 of 500 shown. Search for the others.")).toBeInTheDocument();
    const search = screen.getByRole("searchbox", { name: "Search City" });
    await waitFor(() => expect(search).toHaveFocus());
    fireEvent.change(search, { target: { value: "zuri" } });
    expect(screen.getAllByRole("checkbox")).toHaveLength(1);
    await userEvent.keyboard("{ArrowDown} ");
    expect(on()).toEqual([["customer", "is", ["c499"]]]);
    fireEvent.change(search, { target: { value: "nowhere" } });
    expect(screen.getByText("Nothing found")).toBeInTheDocument();
  });

  it("loads options when it is opened, tries again and keeps them", async () => {
    const bare: DataColumn<Order>[] = [{ id: "status", header: "Status", filter: "choice" }];
    const loadOptions = vi
      .fn<() => Promise<QueryOption[]>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue([{ value: "paid", label: "Paid in full" }]);
    render(
      one("status", { loadOptions }, { mode: "server", rows: [], rowCount: 0, columns: bare }),
    );
    expect(loadOptions).not.toHaveBeenCalled();
    await openIt();
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load");
    await userEvent.click(button("Try again"));
    await userEvent.click(await screen.findByRole("checkbox", { name: "Paid in full" }));
    expect(button("Filter by Status: Paid in full")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await openIt();
    expect(box("Paid in full")).toBeChecked();
    expect(loadOptions).toHaveBeenCalledTimes(2);
  });

  it("loads the names of what is on already, and sends no form", async () => {
    const bare: DataColumn<Order>[] = [{ id: "status", header: "Status", filter: "choice" }];
    const options = Array.from({ length: 9 }, (_, i) => ({ value: `u${i}`, label: `User ${i}` }));
    const loadOptions = vi.fn(async () => options);
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    const { unmount } = render(
      one("status", { loadOptions }, { columns: bare, ...filtered("status", "is-not", ["u3"]) }),
    );
    expect(
      await screen.findByRole("button", { name: "Filter by Status: is not User 3" }),
    ).toBeVisible();
    unmount();
    render(
      <form onSubmit={onSubmit}>
        {all(
          { layout: "panel", collapse: "never", loadOptions: { status: loadOptions } },
          { columns: bare },
        )}
        <button type="submit">Save</button>
      </form>,
    );
    await userEvent.type(await screen.findByRole("searchbox"), "3{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  describe("a range", () => {
    it("waits for a pause, and takes Enter at once", async () => {
      render(one("amount"));
      await openIt();
      await userEvent.type(screen.getByRole("spinbutton", { name: "From" }), "50");
      expect(on()).toEqual([]);
      await waitFor(() => expect(on()).toEqual([["amount", "at-least", 50]]));
      await userEvent.type(screen.getByRole("spinbutton", { name: "To" }), "80{Enter}");
      expect(on()).toEqual([["amount", "between", [50, 80]]]);
      expect(button("Filter by Amount: 50 to 80")).toBeInTheDocument();
    });

    it("is put right on leaving the field", async () => {
      render(one("amount"));
      await openIt();
      const [from, to] = [
        screen.getByRole("spinbutton", { name: "From" }),
        screen.getByRole("spinbutton", { name: "To" }),
      ];
      await userEvent.type(from, "90");
      await userEvent.type(to, "20");
      await userEvent.click(screen.getByRole("heading", { name: "Amount" }));
      expect(from).toHaveValue(20);
      expect(to).toHaveValue(90);
      expect(on()).toEqual([["amount", "between", [20, 90]]]);
    });

    it("isn't put right while somebody goes on to its other end", async () => {
      render(one("amount", {}, filtered("amount", "between", [10, 50])));
      await openIt();
      const from = screen.getByRole("spinbutton", { name: "From" });
      fireEvent.change(from, { target: { value: "60" } });
      act(() => from.focus());
      await userEvent.tab();
      const to = screen.getByRole("spinbutton", { name: "To" });
      expect(to).toHaveFocus();
      expect(from).toHaveValue(60);
      fireEvent.change(to, { target: { value: "100" } });
      await userEvent.keyboard("{Enter}");
      expect(on()).toEqual([["amount", "between", [60, 100]]]);
    });

    it("is put right by Enter too", async () => {
      render(one("amount"));
      await openIt();
      await userEvent.type(screen.getByRole("spinbutton", { name: "From" }), "90");
      await userEvent.type(screen.getByRole("spinbutton", { name: "To" }), "20{Enter}");
      expect(on()).toEqual([["amount", "between", [20, 90]]]);
      expect(screen.getByRole("spinbutton", { name: "From" })).toHaveValue(20);
    });

    it("follows a filter from elsewhere, and writes days as people do", async () => {
      render(one("day", {}, filtered("day", "from", "2026-03-05")));
      expect(button("Filter by Day: from 5 Mar 2026")).toBeInTheDocument();
      await openIt();
      expect(screen.getByLabelText("From")).toHaveValue("2026-03-05");
      act(() => model.setFilter("day", { operator: "until", value: "2026-03-09" }));
      expect(screen.getByLabelText("From")).toHaveValue("");
      expect(screen.getByLabelText("To")).toHaveValue("2026-03-09");
    });
  });

  it("finds a text in another, or a whole one", async () => {
    render(one("customer"));
    await openIt();
    await userEvent.type(screen.getByRole("textbox", { name: "Customer: Text" }), "ad{Enter}");
    expect(on()).toEqual([["customer", "contains", "ad"]]);
    expect(model.rowCount).toBe(10);
    await userEvent.selectOptions(screen.getByRole("combobox"), "Is exactly");
    expect(on()).toEqual([["customer", "is", "ad"]]);
    expect(model.rowCount).toBe(0);
  });

  it("leaves a condition of another control alone while nothing is typed", async () => {
    for (const [column, operator, value, role] of [
      ["amount", "more", 50, "spinbutton"],
      ["amount", "is", 50, "spinbutton"],
      ["customer", "starts", "a", "textbox"],
    ] as const) {
      const { unmount } = render(one(column, {}, filtered(column, operator, value)));
      await openIt();
      act(() => screen.getAllByRole(role)[0]?.focus());
      await userEvent.keyboard("{Enter}");
      await userEvent.click(screen.getByRole("heading"));
      expect(on()).toEqual([[column, operator, value]]);
      unmount();
    }
  });

  it("shows a text again whose only comparison is another one", async () => {
    const own: DataColumn<Order>[] = [
      { id: "customer", header: "Customer", filter: { kind: "text", operators: ["starts"] } },
    ];
    render(one("customer", {}, { columns: own, ...filtered("customer", "starts", "Ad") }));
    await openIt();
    expect(screen.getByRole("textbox")).toHaveValue("Ad");
  });

  it("asks for yes, no or all", async () => {
    render(one("gift"));
    await openIt();
    await userEvent.click(screen.getByRole("radio", { name: "No" }));
    expect(on()).toEqual([["gift", "is", false]]);
    expect(button("Filter by Gift: No")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: "All" }));
    expect(on()).toEqual([]);
  });

  it("waits for Apply, and gives up what wasn't applied", async () => {
    render(one("status", { applyOn: "button" }));
    await openIt();
    await userEvent.click(box(/Paid/));
    expect(on()).toEqual([]);
    await userEvent.keyboard("{Escape}");
    await openIt();
    expect(box(/Paid/)).not.toBeChecked();
    await userEvent.click(box(/Late/));
    await userEvent.click(button("Apply"));
    expect(on()).toEqual([["status", "is", ["late"]]]);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("takes an editor of the column's own", async () => {
    const own: DataColumn<Order>[] = [
      { id: "day", header: "Day", filter: { kind: "date", editor: Weeks } },
    ];
    render(one("day", {}, { columns: own }));
    await openIt();
    await userEvent.click(button("Second week"));
    expect(on()).toEqual([["day", "between", ["2026-03-02", "2026-03-08"]]]);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("says a condition of another control in words, and draws nothing without a filter", () => {
    const { unmount } = render(one("status", {}, filtered("status", "is-not", ["paid"])));
    expect(button("Filter by Status: is not Paid")).toBeInTheDocument();
    unmount();
    render(one("nothing"));
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("is an icon with the whole name in a header", () => {
    render(one("status", { iconOnly: true }, filtered("status", "is", ["paid"])));
    expect(button("Filter by Status: Paid")).toBeInTheDocument();
  });
});

describe("DataTableFilters", () => {
  it("has a button for each column with a filter, or for those it is told", () => {
    const { rerender } = render(all({ collapse: "never" }));
    expect(screen.getAllByRole("button")).toHaveLength(5);
    rerender(all({ collapse: "never", columns: ["amount", "gone", "status"] }));
    expect(screen.getAllByRole("button").map((each) => each.textContent)).toEqual([
      "Amount",
      "Status",
    ]);
  });

  it("is one button with a drawer", async () => {
    const { container } = render(all({ collapse: "always", columns: ["status", "gift"] }));
    await userEvent.click(button("Filters"));
    const drawer = await screen.findByRole("dialog", { name: "Filters" });
    await userEvent.click(within(drawer).getByRole("checkbox", { name: /Late/ }));
    expect(within(drawer).getByRole("button", { name: "Show 4 rows" })).toBeInTheDocument();
    await expectNoA11yViolations(drawer);
    await userEvent.click(button("Show 4 rows"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(button(/^Filters/)).toHaveTextContent("Filters1");
    await expectNoA11yViolations(container);
  });

  it("loads options once, however often the drawer is opened", async () => {
    const loadOptions = vi.fn(async () => [{ value: "paid", label: "Paid in full" }]);
    render(all({ collapse: "always", columns: ["status"], loadOptions: { status: loadOptions } }));
    for (let i = 0; i < 2; i++) {
      await userEvent.click(button("Filters"));
      expect(await screen.findByRole("checkbox", { name: /Paid in full/ })).toBeInTheDocument();
      await userEvent.click(button(/^Show/));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    }
    expect(loadOptions).toHaveBeenCalledTimes(1);
  });

  it("clears one or all in a panel, and leaves other filters alone", async () => {
    render(
      all(
        { layout: "panel", collapse: "never", columns: ["status", "gift"] },
        {
          defaultState: {
            filters: [
              { id: "1", field: "status", operator: "is", value: ["paid"] },
              { id: "2", field: "gift", operator: "is", value: true },
              { id: "3", field: "amount", operator: "at-least", value: 20 },
            ],
          },
        },
      ),
    );
    await userEvent.click(button("Clear: Status"));
    expect(on().map(([field]) => field)).toEqual(["gift", "amount"]);
    await userEvent.click(button("Clear all"));
    expect(on().map(([field]) => field)).toEqual(["amount"]);
  });

  it("hands on a panel's changes in one go", async () => {
    const onStateChange = vi.fn();
    render(all({ layout: "panel", collapse: "never", applyOn: "button" }, { onStateChange }));
    await userEvent.click(box(/Paid/));
    await userEvent.click(screen.getByRole("radio", { name: "Yes" }));
    await userEvent.type(screen.getByRole("textbox"), "ben");
    expect(onStateChange).not.toHaveBeenCalled();
    await userEvent.click(button("Apply"));
    expect(onStateChange).toHaveBeenCalledTimes(1);
    expect(on().map(([field]) => field)).toEqual(["status", "gift", "customer"]);
  });

  it("can be put out of use", () => {
    render(all({ layout: "panel", collapse: "never", disabled: true }));
    for (const control of [...screen.getAllByRole("checkbox"), ...screen.getAllByRole("radio")]) {
      expect(control).toHaveAttribute("aria-disabled", "true");
    }
    expect(screen.getAllByRole("spinbutton")[0]).toBeDisabled();
  });
});

describe("ActiveFilters", () => {
  const both: Options = {
    defaultState: {
      hidden: ["amount"],
      filters: [
        { id: "1", field: "status", operator: "is", value: ["paid", "late"] },
        { id: "2", field: "amount", operator: "between", value: [50, 80] },
        { id: "3", field: "region", operator: "is", value: ["north"] },
      ],
    },
  };
  const chips = (options?: Options) => (
    <Table options={options}>
      {(table) => (
        <>
          <ColumnFilterButton table={table} column="status" />
          <ActiveFilters table={table} locale="en-GB" />
        </>
      )}
    </Table>
  );
  const texts = () =>
    [...document.querySelectorAll("[data-slot=tag-label]")].map((each) => each.textContent);

  it("names every filter, also on a hidden and a missing column", async () => {
    const { container } = render(chips(both));
    expect(screen.getByRole("group", { name: "Active filters" })).toBeInTheDocument();
    expect(texts()).toEqual([
      "Status is Paid or Late",
      "Amount is between 50 and 80",
      "region is north",
    ]);
    await expectNoA11yViolations(container);
  });

  it("takes one away, with the focus on the next, and then on the filter button", async () => {
    render(chips(both));
    await userEvent.click(button("Remove Amount is between 50 and 80"));
    expect(texts()).toHaveLength(2);
    expect(button("Remove region is north")).toHaveFocus();
    await userEvent.keyboard("{Delete}");
    expect(button("Remove Status is Paid or Late")).toHaveFocus();
    await userEvent.keyboard("{Delete}");
    expect(model.state.filters).toEqual([]);
    expect(button("Filter by Status")).toHaveFocus();
  });

  it("takes all away, and leaves the search", async () => {
    render(chips({ defaultState: { ...both.defaultState, search: "o1" } }));
    await userEvent.click(button("Clear all"));
    expect(model.state).toMatchObject({ filters: [], search: "o1" });
    expect(screen.queryByRole("group")).toBeNull();
    expect(button("Filter by Status")).toHaveFocus();
  });
});
