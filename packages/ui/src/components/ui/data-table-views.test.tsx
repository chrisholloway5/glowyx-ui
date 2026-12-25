import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type DataTableModel, useDataTable } from "../../hooks/use-data-table.js";
import { encodeRemembered } from "../../lib/remembered.js";
import type { DataColumn, DataTableState } from "../../lib/table-model.js";
import {
  DataTableViews,
  type DataTableViewsProps,
  type TableView,
  useSavedViews,
  useStoredTable,
} from "./data-table-views.js";

interface Order {
  id: string;
  customer: string;
  amount: number;
  status: string;
}

const orders: Order[] = Array.from({ length: 30 }, (_, i) => ({
  id: `o${i}`,
  customer: `Customer ${i}`,
  amount: i,
  status: i % 2 ? "late" : "paid",
}));
const columns: DataColumn<Order>[] = [
  { id: "customer", header: "Customer", sortable: true },
  { id: "amount", header: "Amount", sortable: true },
  { id: "status", header: "Status", filter: "choice" },
];
const getRowId = (order: Order) => order.id;

const late = [{ id: "a", field: "status", operator: "is", value: ["late"] }] as const;
const lateView: TableView = { id: "late", name: "Late", state: { filters: late } };
const views: TableView[] = [
  { id: "all", name: "All", locked: true, count: 1234, state: { filters: [] } },
  lateView,
  {
    id: "big",
    name: "Biggest",
    state: { filters: [], sort: [{ column: "amount", direction: "descending" }] },
  },
];

let table: DataTableModel<Order>;
function Orders({
  begin,
  ...props
}: Partial<DataTableViewsProps> & { begin?: Partial<DataTableState> | undefined }) {
  table = useDataTable<Order>({ rows: orders, columns, getRowId, defaultState: begin });
  return <DataTableViews table={table} views={views} locale="en" {...props} />;
}

function Saved({ defaults = views }: { defaults?: TableView[] }) {
  return <Orders {...useSavedViews({ storageKey: "orders-views", defaults })} />;
}

const view = (name: string) => screen.getByRole("radio", { name: new RegExp(`^${name}`) });
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const noButton = (name: string) => expect(screen.queryByRole("button", { name })).toBeNull();
const set = (state: Partial<DataTableState>) => act(() => table.setState(state));
/** A menu goes away in a later frame. Until then its items can still be found. */
const menuGone = () => waitFor(() => expect(screen.queryByRole("menu")).toBeNull());

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("DataTableViews, picking", () => {
  it("is a group of radios with the first one picked", () => {
    render(<Orders />);
    expect(screen.getByRole("radiogroup", { name: "Views" })).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    expect(view("All")).toBeChecked();
    expect(view("All")).toHaveTextContent("1,234");
  });

  it("sets what the view names, and leaves the rest alone", async () => {
    render(<Orders begin={{ hidden: ["amount"], search: "1", page: 2 }} />);
    await userEvent.click(view("Late"));
    expect(view("Late")).toBeChecked();
    expect(table.state.filters).toEqual(late);
    expect(table.state).toMatchObject({ hidden: ["amount"], search: "1", page: 1 });
    await userEvent.click(view("All"));
    expect(table.state).toMatchObject({ filters: [], hidden: ["amount"], search: "1" });
  });

  it("goes along with the arrow keys", async () => {
    render(<Orders />);
    await userEvent.tab();
    expect(view("All")).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(view("Late")).toHaveFocus();
    expect(view("Late")).toBeChecked();
    expect(table.state.filters).toEqual(late);
  });

  it("can be held by the caller, and marks none for an id that isn't there", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Orders value="big" onValueChange={onValueChange} />);
    expect(view("Biggest")).toBeChecked();
    await userEvent.click(view("Late"));
    expect(onValueChange).toHaveBeenLastCalledWith("late");
    expect(view("Biggest")).toBeChecked();
    rerender(<Orders value="gone" onCreate={vi.fn()} />);
    for (const radio of screen.getAllByRole("radio")) expect(radio).not.toBeChecked();
    expect(button("Save as new")).toBeInTheDocument();
  });
});

describe("DataTableViews, changes", () => {
  it("marks a changed view, and undoing takes the mark away", async () => {
    const { container } = render(<Orders onUpdate={vi.fn()} />);
    const dot = () => container.querySelector("[data-slot=data-table-views-dot]");
    await userEvent.click(view("Biggest"));
    expect(dot()).toBeNull();
    noButton("Undo changes");
    set({ sort: [] });
    expect(dot()).not.toBeNull();
    expect(view("Biggest")).toHaveAccessibleName(/changed/);
    await userEvent.click(button("Undo changes"));
    expect(dot()).toBeNull();
    expect(table.state.sort).toEqual([{ column: "amount", direction: "descending" }]);
    // The button is gone, so the view gets the focus.
    expect(view("Biggest")).toHaveFocus();
  });

  it("takes no notice of what a view doesn't name, nor of ids, order or page", () => {
    const own: TableView = {
      id: "own",
      name: "Own",
      state: { filters: late, hidden: ["amount", "status"], order: ["status"] },
    };
    const { container } = render(
      <Orders views={[own]} begin={{ ...own.state, order: ["customer", "amount", "status"] }} />,
    );
    const marked = () => container.querySelector("[data-changed]") !== null;
    expect(marked()).toBe(false);
    set({ search: "x", sort: [{ column: "amount", direction: "ascending" }], page: 2 });
    set({ hidden: ["status", "amount"], filters: late.map((each) => ({ ...each, id: "z" })) });
    expect(marked()).toBe(false);
    set({ hidden: ["status"] });
    expect(marked()).toBe(true);
  });

  it("keeps changes for the way back", async () => {
    render(<Orders />);
    await userEvent.click(view("Biggest"));
    set({ sort: [{ column: "customer", direction: "ascending" }] });
    await userEvent.click(view("All"));
    expect(view("Biggest")).toHaveAccessibleName(/changed/);
    await userEvent.click(view("Biggest"));
    expect(table.state.sort).toEqual([{ column: "customer", direction: "ascending" }]);
    await userEvent.click(button("Undo changes"));
    await userEvent.click(view("All"));
    expect(view("Biggest")).not.toHaveAccessibleName(/changed/);
  });

  it("saves only the parts that the view has", async () => {
    const onUpdate = vi.fn();
    render(<Orders onUpdate={onUpdate} defaultValue="late" />);
    await userEvent.click(button("Save changes"));
    expect(onUpdate).toHaveBeenCalledExactlyOnceWith("late", { filters: [] });
  });

  it("waits for a promise, and a failure leaves everything and says why", async () => {
    let fail = (_: Error) => {};
    const onUpdate = vi.fn(() => new Promise<void>((_, reject) => (fail = reject)));
    render(<Orders onUpdate={onUpdate} defaultValue="late" />);
    await userEvent.click(button("Save changes"));
    await userEvent.click(screen.getByRole("button", { name: /Save changes/ }));
    expect(onUpdate).toHaveBeenCalledOnce();
    await act(async () => fail(new Error("No connection.")));
    expect(screen.getByRole("alert")).toHaveTextContent("No connection.");
    expect(button("Save changes")).toBeEnabled();
    expect(view("Late")).toHaveAccessibleName(/changed/);
  });

  it("offers a locked view only to be saved as another", () => {
    render(<Orders onUpdate={vi.fn()} onCreate={vi.fn()} onRename={vi.fn()} onDelete={vi.fn()} />);
    expect(view("All")).toHaveAccessibleName(/locked/);
    noButton("Options for All");
    set({ filters: late });
    noButton("Save changes");
    expect(button("Save as new")).toBeInTheDocument();
    expect(button("Undo changes")).toBeInTheDocument();
  });

  it("leaves out what has no handler", () => {
    render(<Orders defaultValue="late" />);
    noButton("Save changes");
    noButton("Save as new");
    noButton("Options for Late");
    expect(button("Undo changes")).toBeInTheDocument();
  });
});

describe("DataTableViews, a view of one's own", () => {
  it("asks for a name, and goes to the new view", async () => {
    render(<Saved />);
    set({ filters: late, hidden: ["amount"] });
    await userEvent.click(button("Save as new"));
    const popup = await screen.findByRole("dialog", { name: "New view" });
    const field = within(popup).getByRole("textbox", { name: "Name" });
    await userEvent.type(field, "  {Enter}");
    expect(field).toHaveAccessibleDescription("Give it a name.");
    await userEvent.type(field, "Mine{Enter}");
    await waitFor(() => expect(view("Mine")).toBeChecked());
    await waitFor(() => expect(view("Mine")).toHaveFocus());
    expect(view("Mine")).not.toHaveAccessibleName(/changed/);
    expect(view("All")).not.toHaveAccessibleName(/changed/);
    await userEvent.click(view("All"));
    expect(table.state.filters).toEqual([]);
    await userEvent.click(view("Mine"));
    expect(table.state).toMatchObject({ filters: late, hidden: ["amount"] });
  });

  it("keeps the popover open when that fails", async () => {
    const onCreate = vi.fn(() => Promise.reject(new Error("")));
    render(<Orders onCreate={onCreate} />);
    set({ filters: late });
    await userEvent.click(button("Save as new"));
    await userEvent.type(await screen.findByRole("textbox"), "Mine{Enter}");
    await waitFor(() =>
      expect(screen.getByRole("textbox")).toHaveAccessibleDescription(
        "Something went wrong. Try again.",
      ),
    );
    expect(screen.getByRole("textbox")).toHaveValue("Mine");
  });

  it("leaves people on the view they picked while the new one was made", async () => {
    let made = (_: string) => {};
    const onCreate = vi.fn(() => new Promise<string>((resolve) => (made = resolve)));
    render(<Orders onCreate={onCreate} />);
    set({ filters: late });
    await userEvent.click(button("Save as new"));
    await userEvent.type(await screen.findByRole("textbox"), "Mine{Enter}");
    fireEvent.click(screen.getByRole("radio", { name: /^Biggest/, hidden: true }));
    await act(async () => made("mine"));
    await waitFor(() => expect(view("Biggest")).toBeChecked());
    expect(view("All")).not.toHaveAccessibleName(/changed/);
  });

  it("says why a view couldn't be moved or deleted", async () => {
    const fail = () => Promise.reject(new Error(""));
    render(
      <Orders
        defaultValue="late"
        onReorder={fail}
        onDelete={fail}
        labels={{ failed: "Kaputt." }}
      />,
    );
    await userEvent.click(button("Options for Late"));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Move later" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Kaputt.");
    await menuGone();
    await userEvent.click(button("Options for Late"));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Delete" }));
    const dialog = await screen.findByRole("alertdialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    expect(await within(dialog).findByText("Kaputt.")).toBeInTheDocument();
  });

  it("renames, moves and deletes", async () => {
    render(<Saved />);
    await userEvent.click(view("Late"));
    await userEvent.click(button("Options for Late"));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Rename" }));
    const field = await screen.findByRole("textbox", { name: "Name" });
    expect(field).toHaveValue("Late");
    await userEvent.clear(field);
    await userEvent.type(field, "Overdue{Enter}");
    await waitFor(() => expect(view("Overdue")).toBeChecked());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    await userEvent.click(button("Options for Overdue"));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Move later" }));
    const names = () => screen.getAllByRole("radio").map((radio) => radio.textContent);
    await waitFor(() => expect(names().at(-1)).toMatch(/Overdue/));

    await menuGone();
    await userEvent.click(await screen.findByRole("button", { name: "Options for Overdue" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Delete" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Delete “Overdue”?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(screen.getAllByRole("radio")).toHaveLength(2));
    // Its neighbour takes over, with what it shows.
    expect(view("Biggest")).toBeChecked();
    expect(table.state.sort).toEqual([{ column: "amount", direction: "descending" }]);
    await waitFor(() => expect(view("Biggest")).toHaveFocus());
  });

  it("opens the options with Shift+F10 and a right click, on the current view alone", async () => {
    render(<Orders onRename={vi.fn()} defaultValue="late" begin={lateView.state} />);
    expect(fireEvent.contextMenu(view("All"))).toBe(true);
    expect(fireEvent.contextMenu(view("Late"))).toBe(false);
    expect(await screen.findByRole("menuitem", { name: "Rename" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await menuGone();
    act(() => view("Late").focus());
    await userEvent.keyboard("{Shift>}{F10}{/Shift}");
    expect(await screen.findByRole("menuitem", { name: "Rename" })).toBeInTheDocument();
  });
});

describe("DataTableViews as a menu", () => {
  it("names the current view on its button and lists the others", async () => {
    render(<Orders display="menu" onUpdate={vi.fn()} />);
    await userEvent.click(button(/^View:\s*All/));
    const items = await screen.findAllByRole("menuitemradio");
    expect(items.map((item) => item.getAttribute("aria-checked"))).toEqual([
      "true",
      "false",
      "false",
    ]);
    await userEvent.click(items[1] as HTMLElement);
    expect(await screen.findByRole("button", { name: /^View:\s*Late/ })).toBeInTheDocument();
    expect(table.state.filters).toEqual(late);
    set({ filters: [] });
    expect(button(/^View:\s*Late.*, changed$/)).toBeInTheDocument();
    await menuGone();
    await userEvent.click(button(/^View:\s*Late/));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Undo changes" }));
    expect(table.state.filters).toEqual(late);
  });
});

describe("DataTableViews, everything else", () => {
  it("writes every text in the caller's words", () => {
    render(
      <Orders
        onUpdate={vi.fn()}
        onRename={vi.fn()}
        defaultValue="late"
        labels={{ views: "Ansichten", save: "Speichern", options: (name) => `Mehr zu ${name}` }}
      />,
    );
    expect(screen.getByRole("radiogroup", { name: "Ansichten" })).toBeInTheDocument();
    expect(button("Speichern")).toBeInTheDocument();
    expect(button("Mehr zu Late")).toBeInTheDocument();
  });

  it("passes on its ref, class and attributes", () => {
    const ref = createRef<HTMLDivElement>();
    render(<Orders {...{ ref }} className="border-0" data-testid="views" />);
    const root = screen.getByTestId("views");
    expect(root).toHaveClass("border-0");
    expect(root).toHaveAttribute("data-slot", "data-table-views");
  });

  it("renders on a server", () => {
    expect(renderToString(<Orders />)).toContain("Biggest");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <Orders onUpdate={vi.fn()} onCreate={vi.fn()} onDelete={vi.fn()} defaultValue="late" />,
    );
    await expectNoA11yViolations(container);
  });
});

describe("useSavedViews", () => {
  const use = (storageKey: string, defaults: readonly TableView[] = views) =>
    renderHook(() => useSavedViews({ storageKey, defaults }));
  const store = (key: string, value: unknown) =>
    localStorage.setItem(key, encodeRemembered(value, undefined));
  const ids = (list: readonly TableView[]) => list.map(({ id }) => id);

  it("comes back with what was made, changed, moved and deleted", async () => {
    const first = use("made");
    let id = "";
    act(() => {
      id = first.result.current.onCreate("Mine", { search: "x", page: 3 });
    });
    act(() => first.result.current.onRename("late", "Overdue"));
    act(() => first.result.current.onDelete("big"));
    act(() => first.result.current.onReorder([id, "all", "late"]));
    const check = (list: readonly TableView[]) => {
      expect(ids(list)).toEqual([id, "all", "late"]);
      expect(list[0]).toEqual({ id, name: "Mine", state: { search: "x" } });
      expect(list[2]).toEqual({ ...lateView, name: "Overdue" });
    };
    check(first.result.current.views);
    await waitFor(() => expect(localStorage.getItem("made")).toContain("Overdue"));
    first.unmount();
    check(use("made").result.current.views);
  });

  it("loses no view that an order doesn't name", () => {
    const { result } = use("partial");
    act(() => void result.current.onCreate("Mine", { search: "x" }));
    act(() => result.current.onReorder(["late", "all"]));
    expect(result.current.views.map(({ name }) => name)).toEqual([
      "Late",
      "All",
      "Biggest",
      "Mine",
    ]);
  });

  it("puts a view that a newer version brings in its place", () => {
    const first = use("newer");
    act(() => first.result.current.onReorder(["big", "late", "all"]));
    const fresh: TableView = { id: "new", name: "New", state: {} };
    const { result } = use("newer", [
      views[0] as TableView,
      fresh,
      lateView,
      views[2] as TableView,
    ]);
    expect(ids(result.current.views)).toEqual(["big", "late", "all", "new"]);
  });

  it("opens a stored view as far as it makes sense", () => {
    store("odd", {
      views: [
        { id: "own", name: "Own", state: { hidden: ["gone", "amount"], sort: "up", page: 3 } },
        { id: "nameless", state: {} },
        "nonsense",
      ],
    });
    const { result } = use("odd");
    const own = result.current.views.find(({ id }) => id === "own");
    expect(own?.state).toEqual({ hidden: ["gone", "amount"] });
    expect(ids(result.current.views)).not.toContain("nameless");
  });

  it("shows the app's views when what is stored is nothing of the kind", () => {
    store("nonsense", "nonsense");
    expect(use("nonsense").result.current.views).toEqual(views);
  });
});

describe("a stored view with a column that is gone", () => {
  it("still opens, and isn't marked as changed", async () => {
    const own: TableView = {
      id: "own",
      name: "Own",
      state: { hidden: ["amount", "gone"], order: ["gone", "status"] },
    };
    render(<Orders views={[...views, own]} />);
    await userEvent.click(view("Own"));
    expect(table.visibleColumns.map(({ id }) => id)).not.toContain("amount");
    expect(view("Own")).not.toHaveAccessibleName(/changed/);
  });
});

describe("useStoredTable", () => {
  const use = () =>
    renderHook(() =>
      useDataTable<Order>({
        rows: orders,
        columns,
        getRowId,
        ...useStoredTable({ storageKey: "orders" }),
      }),
    );

  it("comes back as the table was left, on page 1", async () => {
    const first = use();
    act(() => first.result.current.setState({ hidden: ["amount", "status"] }));
    act(() => first.result.current.setState({ page: 2, search: "Customer" }));
    expect(first.result.current.state).toMatchObject({ page: 2, search: "Customer" });
    await waitFor(() => expect(localStorage.getItem("orders")).toContain("status"));
    expect(localStorage.getItem("orders")).not.toContain("Customer");
    first.unmount();
    const { result } = use();
    expect(result.current.visibleColumns.map(({ id }) => id)).toEqual(["customer"]);
    expect(result.current.state).toMatchObject({ page: 1, search: "" });
  });
});
