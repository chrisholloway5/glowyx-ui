import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type UseDataTableOptions, useDataTable } from "../../hooks/use-data-table.js";
import { useRecordPanel } from "../../hooks/use-record-panel.js";
import type { DataColumn } from "../../lib/table-model.js";
import { DataTable } from "./data-table.js";
import {
  DataTableCards,
  type DataTableCardsProps,
  DataTableLayout,
  type DataTableLayoutProps,
} from "./data-table-cards.js";
import { RecordPanel, RecordPanelBody } from "./record-panel.js";

interface Order {
  id: string;
  customer: string;
  state: string;
  total: number | null;
  note?: string;
}

const orders: Order[] = [
  { id: "1042", customer: "Miller Bikes", state: "Paid", total: 86.5, note: "Ring twice" },
  { id: "1041", customer: "Harbour Baths", state: "Open", total: null },
  { id: "1040", customer: "Northlight", state: "Paid", total: 0 },
];
const columns: DataColumn<Order>[] = [
  { id: "customer", header: "Customer", rowHeader: true, sortable: true },
  { id: "id", header: "Number" },
  { id: "state", header: "State" },
  {
    id: "total",
    header: "Total",
    sortable: true,
    sortLabels: { ascending: "Lowest first", descending: "Highest first" },
  },
  { id: "note", header: "Note" },
];

type Options = Partial<UseDataTableOptions<Order>>;
type CardsProps = Partial<DataTableCardsProps<Order>>;

function Orders({ options, ...props }: CardsProps & { options?: Options }) {
  const table = useDataTable({ rows: orders, columns, getRowId: ({ id }) => id, ...options });
  return <DataTableCards label="Orders" {...props} table={table} />;
}
function Both({ options, ...props }: Partial<DataTableLayoutProps> & { options?: Options }) {
  const table = useDataTable({
    rows: orders,
    columns,
    getRowId: ({ id }) => id,
    selectionMode: "multiple",
    ...options,
  });
  return (
    <DataTableLayout
      {...props}
      table={<DataTable table={table} label="Orders" rowHref={({ id }) => `/orders/${id}`} />}
      cards={<DataTableCards table={table} label="Orders" rowHref={({ id }) => `/orders/${id}`} />}
    />
  );
}

/** The cards with a Record Panel beside them. */
function Recorded({ isLink }: { isLink: boolean }) {
  const table = useDataTable({ rows: orders, columns, getRowId: ({ id }) => id });
  const panel = useRecordPanel({
    table,
    href: isLink ? (id) => `?order=${id}` : undefined,
  });
  return (
    <>
      <DataTableCards table={table} label="Orders" features={[panel.feature]} />
      <RecordPanel panel={panel} title={({ id }) => `Record ${id}`}>
        {() => <RecordPanelBody>All of it.</RecordPanelBody>}
      </RecordPanel>
    </>
  );
}

const card = (name: string) => screen.getByRole("article", { name });

describe("DataTableCards", () => {
  it("is a list of articles, each named by its title, with its facts beside their names", () => {
    render(<Orders columns={{ title: "customer", subtitle: "id", meta: ["state"] }} />);
    const list = screen.getByRole("list", { name: "Orders" });
    expect(within(list).getAllByRole("article")).toHaveLength(3);
    const first = card("Miller Bikes");
    expect(within(first).getByRole("heading", { level: 3 })).toHaveTextContent("Miller Bikes");
    expect(
      within(first)
        .getAllByRole("term")
        .map((term) => term.textContent),
    ).toEqual(["Total", "Note"]);
    expect(first).toHaveTextContent("Number: 1042");
    expect(first).toHaveTextContent("State: Paid");
  });

  it("leaves out what has no value, and keeps zero", () => {
    render(<Orders />);
    expect(card("Harbour Baths")).not.toHaveTextContent("Total");
    expect(card("Northlight")).toHaveTextContent("Total0");
  });

  it("draws a cell that has no value of its own, but none whose value is missing", () => {
    const drawn: DataColumn<Order>[] = [
      { id: "customer", header: "Customer" },
      { id: "picture", header: "Picture", cell: () => "drawn" },
      { id: "total", header: "Total", cell: () => "never for null" },
    ];
    render(<Orders options={{ columns: drawn }} />);
    expect(card("Harbour Baths")).toHaveTextContent("Picturedrawn");
    expect(card("Harbour Baths")).not.toHaveTextContent("never");
  });

  it("falls back to the row's id for its name", () => {
    render(<Orders options={{ rows: [{ id: "7", customer: "", state: "Open", total: 1 }] }} />);
    expect(card("7")).toBeVisible();
  });

  it("leaves out a column that somebody has hidden, but never the title", () => {
    render(<Orders options={{ defaultState: { hidden: ["customer", "note"] } }} />);
    expect(card("Miller Bikes")).not.toHaveTextContent("Note");
  });

  it("sorts from a list, as there are no headers", async () => {
    const user = userEvent.setup();
    render(<Orders />);
    const sort = screen.getByRole("combobox", { name: "Sort by" });
    expect(
      within(sort)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual([
      "Not sorted",
      "Customer: Ascending",
      "Customer: Descending",
      "Total: Lowest first",
      "Total: Highest first",
    ]);
    await user.selectOptions(sort, "Customer: Ascending");
    expect(screen.getAllByRole("article")[0]).toHaveAccessibleName("Harbour Baths");
    await user.selectOptions(sort, "Not sorted");
    expect(screen.getAllByRole("article")[0]).toHaveAccessibleName("Miller Bikes");
  });

  it("names an order that people can't choose themselves", () => {
    render(
      <Orders options={{ defaultState: { sort: [{ column: "id", direction: "descending" }] } }} />,
    );
    expect(screen.getByRole("combobox", { name: "Sort by" })).toHaveDisplayValue(
      "Number: Descending",
    );
  });

  it("has no list to sort where no column sorts, or where you say so", () => {
    const { rerender } = render(<Orders showSort={false} />);
    expect(screen.queryByRole("combobox")).toBeNull();
    rerender(<Orders options={{ columns: [{ id: "customer", header: "Customer" }] }} />);
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("ticks one, a range with Shift, and the page", async () => {
    const user = userEvent.setup();
    render(<Orders options={{ selectionMode: "multiple" }} />);
    await user.click(screen.getByRole("checkbox", { name: "Select Miller Bikes" }));
    expect(card("Miller Bikes")).toHaveAttribute("data-selected");
    await user.keyboard("{Shift>}");
    await user.click(screen.getByRole("checkbox", { name: "Select Northlight" }));
    await user.keyboard("{/Shift}");
    const page = screen.getByRole("checkbox", { name: "Select all rows on this page" });
    expect(page).toBeChecked();
    await user.click(page);
    expect(card("Northlight")).not.toHaveAttribute("data-selected");
  });

  it("opens a row by its title and by its surface, but not by what else is in it", async () => {
    const user = userEvent.setup();
    const open = vi.fn();
    render(
      <Orders
        onRowAction={(row) => open(row.id)}
        rowActions={() => <button type="button">More</button>}
      />,
    );
    const first = card("Miller Bikes");
    await user.click(within(first).getByRole("button", { name: "More" }));
    expect(open).not.toHaveBeenCalled();
    await user.click(within(first).getByText("Ring twice"));
    await user.click(within(first).getByRole("button", { name: "Miller Bikes" }));
    expect(open.mock.calls).toEqual([["1042"], ["1042"]]);
  });

  it.each([false, true])(
    "opens a record as the table does, with an address: %s",
    async (isLink) => {
      const user = userEvent.setup();
      render(<Recorded isLink={isLink} />);
      const name = () =>
        within(card("Miller Bikes")).getByRole(isLink ? "link" : "button", {
          name: "Miller Bikes",
        });
      expect(card("Miller Bikes")).not.toHaveAttribute("aria-current");
      await user.click(name());
      expect(screen.getByRole("heading", { name: "Record 1042" })).toHaveFocus();
      // Without room beside the cards it is a dialog, which hides them from a query by role.
      expect(document.querySelector("[data-row='1042']")).toHaveAttribute("aria-current", "true");
      await user.keyboard("{Escape}");
      // The dialog goes with its last frame, and gives the focus back then.
      await waitFor(() =>
        expect(screen.queryByRole("heading", { name: "Record 1042" })).toBeNull(),
      );
      await waitFor(() => expect(name()).toHaveFocus());
    },
  );

  it("gives a card of your own its parts", () => {
    render(
      <Orders options={{ selectionMode: "multiple" }} rowHref={({ id }) => `/orders/${id}`}>
        {({ note }, { select, title }) => (
          <>
            {select}
            {title}
            {note}
          </>
        )}
      </Orders>,
    );
    const first = card("Miller Bikes");
    expect(within(first).getByRole("link", { name: "Miller Bikes" })).toHaveAttribute(
      "href",
      "/orders/1042",
    );
    expect(within(first).getByRole("checkbox")).toHaveAccessibleName("Select Miller Bikes");
  });

  it("says when there is nothing, and leads out of a search", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Orders options={{ rows: [] }} empty="No orders yet" />);
    expect(screen.getByText("No orders yet")).toBeVisible();
    unmount();
    render(<Orders options={{ defaultState: { search: "zzz" } }} />);
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getAllByRole("article")).toHaveLength(3);
  });

  it("has no faults that axe finds", async () => {
    const { container } = render(
      <Orders options={{ selectionMode: "multiple" }} rowHref={() => "/x"} />,
    );
    await expectNoA11yViolations(container);
  });
});

describe("DataTableLayout", () => {
  let width = 1000;
  beforeEach(() => {
    width = 1000;
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(() => width);
    return () => {
      vi.restoreAllMocks();
    };
  });

  it("draws one of the two, by its width", () => {
    const { unmount } = render(<Both />);
    expect(screen.getByRole("table")).toBeVisible();
    expect(screen.queryByRole("article")).toBeNull();
    unmount();
    width = 400;
    render(<Both />);
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.getAllByRole("article")).toHaveLength(3);
  });

  it("draws on a server what you name", () => {
    expect(renderToString(<Both />)).toContain("<table");
    const cards = renderToString(<Both initial="cards" />);
    expect(cards).toContain("<article");
    expect(cards).not.toContain("<table");
  });

  it("keeps ticks when people switch, and tells which one they took", async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    render(<Both showSwitch onViewChange={(view) => change(view)} />);
    await user.click(screen.getByRole("checkbox", { name: "Select Harbour Baths" }));
    const group = screen.getByRole("radiogroup", { name: "View" });
    expect(within(group).getByRole("radio", { name: "Table" })).toBeChecked();
    await user.click(within(group).getByRole("radio", { name: "Cards" }));
    expect(change).toHaveBeenCalledWith("cards");
    expect(screen.getByRole("checkbox", { name: "Select Harbour Baths" })).toBeChecked();
  });

  it("leaves the choice to you when you hold it", async () => {
    const user = userEvent.setup();
    render(<Both showSwitch view="table" />);
    await user.click(screen.getByRole("radio", { name: "Cards" }));
    expect(screen.getByRole("table")).toBeVisible();
  });

  it.each([
    ["checkbox", "Select Harbour Baths"],
    ["link", "Harbour Baths"],
  ] as const)("keeps the focus on the %s of its row", (role, name) => {
    const { rerender } = render(<Both view="table" />);
    act(() => screen.getByRole(role, { name }).focus());
    rerender(<Both view="cards" />);
    expect(screen.getByRole("list", { name: "Orders" })).toBeVisible();
    expect(screen.getByRole(role, { name })).toHaveFocus();
    rerender(<Both view="table" />);
    expect(screen.getByRole("table")).toBeVisible();
    expect(screen.getByRole(role, { name })).toHaveFocus();
  });
});
