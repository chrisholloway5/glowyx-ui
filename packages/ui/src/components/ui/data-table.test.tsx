import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, forwardRef, useState } from "react";
import { createPortal } from "react-dom";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  type DataTableModel,
  type UseDataTableOptions,
  useDataTable,
} from "../../hooks/use-data-table.js";
import type { DataColumn, TableFeature } from "../../lib/table-model.js";
import {
  DataTable,
  DataTableBody,
  DataTableFooter,
  DataTableHeader,
  type DataTableOwnProps,
  DataTableRow,
} from "./data-table.js";
import { TableCell } from "./table.js";

interface Invoice {
  id: string;
  customer: string;
  amount: number;
  paid: boolean;
}

const invoices: Invoice[] = [
  { id: "INV-1", customer: "Rue", amount: 1240, paid: true },
  { id: "INV-2", customer: "Ada", amount: 86, paid: false },
  { id: "INV-3", customer: "Lin", amount: 415, paid: true },
  { id: "INV-4", customer: "Ada", amount: 300, paid: false },
  { id: "INV-5", customer: "Tom", amount: 12, paid: true },
];
const columns: DataColumn<Invoice>[] = [
  { id: "id", header: "Invoice", rowHeader: true, sortable: true },
  { id: "customer", header: "Customer", sortable: true, filter: "text" },
  { id: "amount", header: "Amount", align: "end", sortable: true },
  { id: "paid", header: "Paid" },
];

let model: DataTableModel<Invoice>;
type Props = Partial<Omit<DataTableOwnProps<Invoice>, "table" | "label">>;

function Invoices({
  options,
  ...props
}: Props & { options?: Partial<UseDataTableOptions<Invoice>> | undefined }) {
  model = useDataTable({ rows: invoices, columns, getRowId: ({ id }) => id, ...options });
  return <DataTable table={model} label="Invoices" locale="en" {...props} />;
}

/** The rows of the body, each as the texts of its cells. */
const cells = () =>
  [...document.querySelectorAll<HTMLTableRowElement>("tbody tr")].map((row) =>
    [...row.cells].map((cell) => cell.textContent),
  );
const names = () => cells().map((row) => row.find((text) => text?.startsWith("INV")));
const head = (name: string) => screen.getByRole("columnheader", { name });
const press = (name: string, shiftKey = false) =>
  fireEvent.click(within(head(name)).getByRole("button"), { shiftKey });
const said = () => document.querySelector("[data-slot=announcer]")?.textContent;

interface Day {
  id: string;
  day: Date | null;
  year: number;
}
const days: DataColumn<Day>[] = [
  { id: "day", header: "Day" },
  { id: "year", header: "Year" },
  {
    id: "own",
    header: "Own",
    value: ({ year }) => year,
    cell: (_, { value }) => <b>{String(value)}</b>,
  },
];
function Days() {
  const table = useDataTable({
    rows: [
      { id: "1", day: new Date(2026, 2, 9, 12), year: 2026 },
      { id: "2", day: null, year: 0.5 },
    ],
    columns: days,
    getRowId: ({ id }) => id,
  });
  return <DataTable table={table} label="Days" locale="en" />;
}

/** Half an hour before midnight in London is the next day in Berlin. */
function Late() {
  const table = useDataTable({
    rows: [{ id: "1", day: new Date(Date.UTC(2026, 11, 24, 23, 30)), year: 2026 }],
    columns: days.slice(0, 1),
    getRowId: ({ id }) => id,
  });
  return <DataTable table={table} label="Late" />;
}

describe("DataTable", () => {
  it("draws the columns and rows, named by its label", async () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <Holder>
        {(table) => (
          <DataTable table={table} label="Invoices" ref={ref} id="own" className="mt-4" />
        )}
      </Holder>,
    );
    expect(screen.getByRole("table", { name: "Invoices" })).toBeInTheDocument();
    expect(cells()[0]).toEqual(["INV-1", "Rue", "1240", "Yes"]);
    expect(cells()[1]).toEqual(["INV-2", "Ada", "86", "No"]);
    expect(screen.getByRole("rowheader", { name: "INV-1" })).toBeInTheDocument();
    expect(ref.current).toHaveAttribute("data-slot", "data-table");
    expect(ref.current).toHaveClass("mt-4");
    expect(ref.current).toHaveAttribute("id", "own");
    await expectNoA11yViolations(container);
  });

  it("takes a caption for its name, and labels from elsewhere", () => {
    const { rerender } = render(
      <Holder>{(table) => <DataTable table={table} caption="All invoices" />}</Holder>,
    );
    expect(screen.getByRole("table", { name: "All invoices" })).toBeInTheDocument();
    rerender(
      <>
        <h2 id="title">Bills</h2>
        <Holder>
          {(table) => <DataTable table={table} label="Unused" aria-labelledby="title" />}
        </Holder>
      </>,
    );
    expect(screen.getByRole("table", { name: "Bills" })).toBeInTheDocument();
    expect(document.querySelector("[data-slot=data-table]")).not.toHaveAttribute("aria-labelledby");
  });

  it("writes days, gaps and what a cell draws", () => {
    render(<Days />);
    expect(cells()).toEqual([
      ["Mar 9, 2026", "2026", "2026"],
      ["", "0.5", "0.5"],
    ]);
    // On a server, where nobody knows the reader's language and place.
    expect(renderToString(<Days />)).toContain("Mar 9, 2026");
  });

  it("writes the same day on a server and in a browser of another place, until that has woken up", async () => {
    const page = document.createElement("div");
    page.innerHTML = renderToString(<Late />);
    expect(page.querySelector("tbody td, tbody th")).toHaveTextContent("Dec 24, 2026");
    document.body.append(page);
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const root = await act(async () => hydrateRoot(page, <Late />));
    expect(error).not.toHaveBeenCalled();
    act(() => root.unmount());
    page.remove();
    error.mockRestore();
  });

  it("names a header that is a picture by its label", () => {
    render(
      <Invoices
        options={{
          columns: [
            { id: "id", header: "Invoice" },
            { id: "paid", header: <svg aria-hidden="true" />, label: "Paid", sortable: true },
          ],
        }}
      />,
    );
    expect(head("Paid")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Paid" })).toBeInTheDocument();
  });
});

/** Any other table with the same model. */
function Holder({
  options,
  children,
}: {
  options?: Partial<UseDataTableOptions<Invoice>>;
  children: (table: DataTableModel<Invoice>) => React.ReactNode;
}) {
  model = useDataTable({ rows: invoices, columns, getRowId: ({ id }) => id, ...options });
  return children(model);
}

describe("DataTable: sorting", () => {
  it("goes from ascending to descending to not at all", () => {
    render(<Invoices />);
    press("Amount");
    expect(names()).toEqual(["INV-5", "INV-2", "INV-4", "INV-3", "INV-1"]);
    expect(head("Amount")).toHaveAttribute("aria-sort", "ascending");
    press("Amount");
    expect(names()[0]).toBe("INV-1");
    expect(head("Amount")).toHaveAttribute("aria-sort", "descending");
    press("Amount");
    expect(names()).toEqual(["INV-1", "INV-2", "INV-3", "INV-4", "INV-5"]);
    expect(document.querySelector("[aria-sort]")).toBeNull();
  });

  it("adds a second column with Shift, and only the first has aria-sort", () => {
    render(<Invoices />);
    press("Customer");
    press("Amount", true);
    press("Amount", true);
    expect(names()).toEqual(["INV-4", "INV-2", "INV-3", "INV-1", "INV-5"]);
    expect(document.querySelectorAll("[aria-sort]")).toHaveLength(1);
    expect(head("Customer")).toHaveAttribute("aria-sort", "ascending");
    // The numbers of the order are for the eye: the name is the column's.
    expect(within(head("Customer")).getByText("1")).toHaveAttribute("aria-hidden", "true");
    expect(within(head("Amount")).getByText("2")).toHaveAttribute("aria-hidden", "true");
    // Only one column can say that it is sorted. The other one has a sentence.
    expect(screen.getByRole("button", { name: "Customer" })).not.toHaveAccessibleDescription();
    expect(screen.getByRole("button", { name: "Amount" })).toHaveAccessibleDescription(
      "Sorted by Customer, ascending, then by Amount, descending",
    );
    // Without Shift it is the only one again.
    press("Invoice");
    expect(model.state.sort).toEqual([{ column: "id", direction: "ascending" }]);
  });

  it("says the new order, and what a search leaves", () => {
    vi.useFakeTimers();
    try {
      render(<Invoices />);
      const wait = () => act(() => vi.advanceTimersByTime(700));
      wait();
      expect(said()).toBe("");
      press("Customer");
      press("Amount", true);
      wait();
      expect(said()).toBe("Sorted by Customer, ascending, then by Amount, ascending");
      act(() => model.setSort([]));
      wait();
      expect(said()).toBe("Not sorted");
      act(() => model.setSearch("ada"));
      wait();
      expect(said()).toBe("2 of 5 rows match");
      // Filters say it themselves.
      act(() =>
        model.setFilters([{ id: "1", field: "customer", operator: "contains", value: "x" }]),
      );
      wait();
      expect(said()).toBe("2 of 5 rows match");
    } finally {
      vi.useRealTimers();
    }
  });

  it("waits for the server's answer before it says how many match", () => {
    vi.useFakeTimers();
    try {
      const wait = () => act(() => vi.advanceTimersByTime(700));
      const server = (rows: Invoice[], rowCount: number) =>
        ({ mode: "server", rows, rowCount }) as const;
      const { rerender } = render(<Invoices options={server(invoices, 40)} />);
      act(() => model.setSearch("ada"));
      wait();
      expect(said()).toBe("");
      rerender(<Invoices loading options={server(invoices, 40)} />);
      wait();
      expect(said()).toBe("");
      rerender(<Invoices options={server(invoices.slice(1, 2), 1)} />);
      wait();
      expect(said()).toBe("1 row matches");
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("DataTable: selecting", () => {
  const many = { selectionMode: "multiple" } as const;
  const box = (name: string) => screen.getByRole("checkbox", { name });

  it("names each checkbox after its row, and the header's after the page", async () => {
    const { container } = render(<Invoices options={{ ...many, defaultState: { pageSize: 2 } }} />);
    const page = box("Select all rows on this page");
    expect(page).toHaveAttribute("aria-checked", "false");
    await userEvent.click(box("Select INV-1"));
    expect(page).toHaveAttribute("aria-checked", "mixed");
    expect(box("Select INV-1").closest("tr")).toHaveAttribute("data-selected", "true");
    await userEvent.click(page);
    expect(page).toHaveAttribute("aria-checked", "true");
    // Of this page only.
    expect(model.state.selected).toEqual(["INV-1", "INV-2"]);
    await userEvent.click(page);
    expect(model.state.selected).toEqual([]);
    await expectNoA11yViolations(container);
  });

  it("ticks the rows between with Shift, and clears them so, too", () => {
    render(<Invoices options={many} />);
    fireEvent.click(box("Select INV-2"));
    fireEvent.click(box("Select INV-4"), { shiftKey: true });
    expect(model.state.selected).toEqual(["INV-2", "INV-3", "INV-4"]);
    fireEvent.click(box("Select INV-3"), { shiftKey: true });
    expect(model.state.selected).toEqual(["INV-2"]);
  });

  it("goes by the order on the screen, and forgets a row that has left it", () => {
    render(<Invoices options={many} />);
    fireEvent.click(box("Select INV-1"));
    act(() => model.setSort([{ column: "amount", direction: "ascending" }]));
    // 5, 2, 4, 3, 1
    fireEvent.click(box("Select INV-4"), { shiftKey: true });
    expect([...model.state.selected].sort()).toEqual(["INV-1", "INV-3", "INV-4"]);
    act(() => model.clearSelection());
    act(() => model.setSearch("Tom"));
    fireEvent.click(box("Select INV-5"), { shiftKey: true });
    expect(model.state.selected).toEqual(["INV-5"]);
  });

  it("leaves out rows that can't be selected", async () => {
    render(<Invoices options={{ ...many, isRowSelectable: ({ paid }) => !paid }} />);
    expect(box("Select INV-1")).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(box("Select all rows on this page"));
    expect(model.state.selected).toEqual(["INV-2", "INV-4"]);
    expect(box("Select all rows on this page")).toHaveAttribute("aria-checked", "true");
  });

  it("has radio buttons for one row", async () => {
    const { container } = render(<Invoices options={{ selectionMode: "single" }} />);
    await userEvent.click(screen.getByRole("radio", { name: "Select INV-3" }));
    expect(model.state.selected).toEqual(["INV-3"]);
    await userEvent.keyboard("{ArrowDown}");
    await waitFor(() => expect(model.state.selected).toEqual(["INV-4"]));
    expect(screen.queryByRole("checkbox")).toBeNull();
    await expectNoA11yViolations(container);
  });
});

describe("DataTable: rows that open something", () => {
  it("runs onRowAction for a press on the row and on its name, once", async () => {
    const open = vi.fn();
    render(<Invoices onRowAction={open} />);
    await userEvent.click(screen.getByText("Rue"));
    expect(open).toHaveBeenCalledTimes(1);
    expect(open.mock.calls[0]?.[0]).toBe(invoices[0]);
    await userEvent.click(screen.getByRole("button", { name: "INV-2" }));
    expect(open).toHaveBeenCalledTimes(2);
    screen.getByRole("button", { name: "INV-3" }).focus();
    await userEvent.keyboard("{Enter}");
    expect(open).toHaveBeenCalledTimes(3);
    expect(open.mock.calls[2]?.[0]).toBe(invoices[2]);
  });

  it("not for a press on a button in the row, a checkbox, or what is portalled out of it", async () => {
    const open = vi.fn();
    const other = vi.fn();
    render(
      <Invoices
        onRowAction={open}
        options={{ selectionMode: "multiple" }}
        rowActions={({ id }) => (
          <>
            <button type="button" onClick={other}>
              Delete {id}
            </button>
            {createPortal(<p>Menu of {id}</p>, document.body)}
          </>
        )}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Delete INV-1" }));
    await userEvent.click(screen.getByText("Menu of INV-1"));
    await userEvent.click(screen.getByRole("checkbox", { name: "Select INV-1" }));
    // Beside the checkbox, too: a finger misses it easily.
    await userEvent.click(
      screen.getByRole("checkbox", { name: "Select INV-1" }).closest("td") as HTMLElement,
    );
    expect(open).not.toHaveBeenCalled();
    expect(other).toHaveBeenCalledTimes(1);
    expect(head("Actions")).toBeInTheDocument();
  });

  it("not when somebody has marked a text in it", () => {
    const open = vi.fn();
    render(<Invoices onRowAction={open} />);
    const cell = screen.getByText("Rue");
    getSelection()?.selectAllChildren(cell);
    fireEvent.click(cell, { detail: 1 });
    expect(open).not.toHaveBeenCalled();
    getSelection()?.removeAllRanges();
    fireEvent.click(cell, { detail: 1 });
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("holds a real link with rowHref, drawn by your router's", async () => {
    const { container } = render(
      <Invoices
        rowHref={({ id, paid }) => (paid ? `/invoices/${id}` : undefined)}
        // biome-ignore lint/a11y/useAnchorContent: the name of the row comes into it
        renderLink={({ href }) => <a href={href} data-router="" />}
        onRowAction={() => {
          throw new Error("rowHref goes before it");
        }}
      />,
    );
    const link = screen.getByRole("link", { name: "INV-1" });
    expect(link).toHaveAttribute("href", "/invoices/INV-1");
    expect(link).toHaveAttribute("data-router");
    expect(screen.getAllByRole("link")).toHaveLength(3);
    expect(screen.queryByRole("button", { name: "INV-2" })).toBeNull();
    // A cell that lies above the link's surface, such as a pinned one, opens it as well.
    const pressed = vi.fn((event: Event) => event.preventDefault());
    link.addEventListener("click", pressed);
    fireEvent.click(screen.getByText("Rue"), { ctrlKey: true });
    expect(pressed).toHaveBeenCalledTimes(1);
    expect(pressed.mock.calls[0]?.[0]).toMatchObject({ ctrlKey: true });
    await expectNoA11yViolations(container);
  });
});

/** A router's link, which asks for `to`. */
const Router = forwardRef<HTMLAnchorElement, { to: string; children?: React.ReactNode }>(
  function Router({ to, ...props }, ref) {
    return <a ref={ref} href={to} data-router="" {...props} />;
  },
);

describe("DataTable: a link in a column that stays", () => {
  it("tells its area that the surface is the cell's alone, and only there", () => {
    const show = (start: string[]) => (
      <Invoices
        key={start.length}
        rowHref={({ id }) => `#${id}`}
        options={{ defaultState: { pinned: { start, end: [] } } }}
      />
    );
    const areas = () => document.querySelectorAll("[data-link-area]");
    const { rerender } = render(show(["id"]));
    expect(areas()).toHaveLength(document.querySelectorAll("[data-hands-on]").length);
    expect(areas().length).toBeGreaterThan(0);
    rerender(show([]));
    expect(areas().length).toBeGreaterThan(0);
    expect(document.querySelector("[data-hands-on]")).toBeNull();
  });
});

describe("DataTable: addresses", () => {
  it("leads nowhere when an address would run a script", () => {
    render(<Invoices rowHref={() => " java\nscript:alert(1)"} />);
    const link = screen.getByRole("link", { name: "INV-1" });
    expect(link).not.toHaveAttribute("href");
    expect(link).toHaveAttribute("aria-disabled", "true");
  });

  it("nor when your router's link is given one", () => {
    render(
      <Invoices
        rowHref={() => "javascript:alert(1)"}
        renderLink={({ href }) => <Router to={href} />}
      />,
    );
    const link = screen.getByRole("link", { name: "INV-1" });
    expect(link).not.toHaveAttribute("href");
    expect(link).toHaveAttribute("aria-disabled", "true");
  });
});

function Shrinking({ from = invoices }: { from?: readonly Invoice[] }) {
  const [rows, setRows] = useState(from);
  return (
    <Invoices
      options={{ rows }}
      rowActions={({ id }) => (
        <button type="button" onClick={() => setRows(rows.filter((row) => row.id !== id))}>
          Delete {id}
        </button>
      )}
    />
  );
}

describe("DataTable: a row that goes", () => {
  const press = async (id: string) => {
    screen.getByRole("button", { name: `Delete ${id}` }).focus();
    await userEvent.keyboard("{Enter}");
  };

  it("leaves the focus on the same button of the row that takes its place", async () => {
    render(<Shrinking />);
    await press("INV-2");
    expect(screen.getByRole("button", { name: "Delete INV-3" })).toHaveFocus();
  });

  it("goes to the row before after the last one, and to the table's first button at the end", async () => {
    render(<Shrinking from={invoices.slice(0, 2)} />);
    await press("INV-2");
    expect(screen.getByRole("button", { name: "Delete INV-1" })).toHaveFocus();
    await press("INV-1");
    expect(screen.getByRole("table")).toContainElement(document.activeElement as HTMLElement);
  });
});

describe("DataTable: what stands in place of the rows", () => {
  it("has grey bars until the first rows come", () => {
    vi.useFakeTimers();
    try {
      const { rerender } = render(<Invoices options={{ rows: [] }} loading loadingRows={3} />);
      expect(document.querySelectorAll("tbody tr[data-loading]")).toHaveLength(3);
      expect(screen.getByRole("table")).toHaveAttribute("aria-busy", "true");
      expect(screen.getAllByRole("columnheader")).toHaveLength(4);
      act(() => vi.advanceTimersByTime(700));
      expect(said()).toBe("Loading");
      rerender(<Invoices />);
      expect(document.querySelector("[data-loading]")).toBeNull();
      expect(screen.getByRole("table")).not.toHaveAttribute("aria-busy");
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps the rows while others load", () => {
    render(<Invoices loading />);
    expect(names()).toHaveLength(5);
    expect(screen.getByRole("table")).toHaveAttribute("aria-busy", "true");
    expect(document.querySelector("tr[data-loading]")).toBeNull();
  });

  it("tells nothing at all from nothing that matches", async () => {
    const { rerender } = render(<Invoices options={{ rows: [] }} />);
    expect(screen.getByText("Nothing here yet")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
    act(() => model.setSearch("x"));
    // There is still nothing to be found.
    expect(screen.getByText("Nothing here yet")).toBeInTheDocument();
    rerender(<Invoices />);
    expect(screen.getByText("Nothing matches")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(names()).toHaveLength(5);
    expect(model.state.search).toBe("");
    // The button has gone, and the focus isn't lost with it.
    expect(document.body).not.toHaveFocus();
  });

  it("takes messages of your own", () => {
    const { rerender } = render(
      <Invoices options={{ rows: [] }} empty={<h3>Write the first one</h3>} />,
    );
    expect(screen.getByRole("heading", { name: "Write the first one" })).toBeInTheDocument();
    expect(document.querySelector("[data-slot=data-table-empty]")).toBeNull();
    rerender(
      <Invoices options={{ state: { search: "zzz" } }} noMatches="No invoice has that word" />,
    );
    expect(screen.getByText("No invoice has that word")).toBeInTheDocument();
  });

  it("shows an error above the rows, or in their place, with a way to try again", async () => {
    const retry = vi.fn();
    const { container, rerender } = render(<Invoices error="No answer." onRetry={retry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("No answer.");
    expect(names()).toHaveLength(5);
    expect(screen.getByRole("table")).not.toContainElement(screen.getByRole("alert"));
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledTimes(1);
    await expectNoA11yViolations(container);
    rerender(<Invoices options={{ rows: [] }} error="No answer." />);
    expect(screen.getByRole("table")).toContainElement(screen.getByRole("alert"));
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    expect(screen.queryByText("Nothing here yet")).toBeNull();
  });
});

describe("DataTable: columns", () => {
  const grouped: DataColumn<Invoice>[] = [
    { id: "id", header: "Invoice", rowHeader: true },
    {
      id: "who",
      header: "Who",
      columns: [
        { id: "customer", header: "Customer" },
        { id: "paid", header: "Paid" },
      ],
    },
    { id: "amount", header: "Amount", align: "end", footer: (rows) => rows.length },
  ];

  it("puts the names that columns share in a row of their own", async () => {
    const { container } = render(
      <Invoices options={{ columns: grouped, selectionMode: "multiple" }} />,
    );
    expect(head("Who")).toHaveAttribute("colspan", "2");
    expect(head("Who")).toHaveAttribute("scope", "colgroup");
    // A column without one reaches down over both rows, and so do the checkboxes.
    expect(head("Invoice")).toHaveAttribute("rowspan", "2");
    expect(screen.getAllByRole("row")[0]?.querySelectorAll("th")).toHaveLength(4);
    expect(document.querySelectorAll("thead td")).toHaveLength(0);
    act(() => model.setHidden(["paid"]));
    expect(head("Who")).toHaveAttribute("colspan", "1");
    act(() => model.setHidden(["paid", "customer"]));
    expect(screen.queryByRole("columnheader", { name: "Who" })).toBeNull();
    await expectNoA11yViolations(container);
  });

  it("has a footer from the rows that match, on all pages", () => {
    render(
      <Invoices options={{ columns: grouped, defaultState: { pageSize: 2, search: "ada" } }} />,
    );
    const footer = document.querySelector("tfoot") as HTMLElement;
    expect(footer).toHaveTextContent("2");
    act(() => model.setSearch(""));
    expect(footer).toHaveTextContent("5");
    act(() => model.setSearch("nobody"));
    expect(document.querySelector("tfoot")).toBeNull();
  });

  it("keeps at most four columns at a side, the checkboxes among them", () => {
    render(
      <Invoices
        options={{
          selectionMode: "multiple",
          defaultState: { pinned: { start: ["id", "customer", "amount", "paid"], end: [] } },
        }}
      />,
    );
    const pinned = [...document.querySelectorAll("thead tr > *")].map((cell) =>
      cell.getAttribute("data-pin"),
    );
    expect(pinned).toEqual(["start", "start", "start", "start", null]);
  });

  it("counts pinned cells across the rows of the header", () => {
    render(
      <Invoices
        options={{
          columns: grouped,
          selectionMode: "multiple",
          defaultState: { pinned: { start: ["id", "customer"], end: ["amount"] } },
        }}
        rowActions={() => <button type="button">Open</button>}
      />,
    );
    // The third one that stays, though it is the first in its row.
    expect(head("Customer").style.getPropertyValue("--glowyx-table-start-0")).toBe(
      "var(--glowyx-table-start-2)",
    );
    expect(head("Invoice").getAttribute("style") ?? "").not.toContain("--glowyx");
    // Before the actions, which stand in the first row, as it does.
    expect(head("Amount").getAttribute("style") ?? "").not.toContain("--glowyx");
    // Parted, so that the pinned part can stay.
    expect(screen.getAllByRole("columnheader", { name: "Who" })).toHaveLength(2);
  });

  it("stands with no columns and no rows", () => {
    render(<Invoices options={{ columns: [], rows: [] }} />);
    expect(screen.getByText("Nothing here yet")).toBeInTheDocument();
  });

  it("names a row by its id when the cell that names it has no text", () => {
    render(
      <Invoices
        options={{
          columns: [{ id: "icon", header: "Icon", cell: () => <hr /> }],
          selectionMode: "multiple",
        }}
      />,
    );
    expect(screen.getByRole("checkbox", { name: "Select INV-1" })).toBeInTheDocument();
  });

  it("sets widths, from the column or from the state", () => {
    render(
      <Invoices
        options={{
          columns: [{ id: "id", header: "Invoice", width: 90 }, ...columns.slice(1)],
          defaultState: { widths: { amount: 140 } },
        }}
      />,
    );
    expect(head("Invoice")).toHaveStyle({ width: "90px" });
    expect(head("Amount")).toHaveStyle({ width: "140px" });
  });
});

describe("DataTable: drawing", () => {
  it("draws only the row that changed", () => {
    const drawn = vi.fn();
    const counted: DataColumn<Invoice>[] = [
      {
        id: "id",
        header: "Invoice",
        cell: ({ id }) => {
          drawn(id);
          return id;
        },
      },
    ];
    const draw = (rows: Invoice[]) => (
      <Invoices
        options={{ rows, columns: counted, selectionMode: "multiple" }}
        onRowAction={() => {}}
      />
    );
    const { rerender } = render(draw(invoices));
    drawn.mockClear();
    rerender(draw(invoices.map((each) => (each.id === "INV-3" ? { ...each } : each))));
    expect(drawn.mock.calls).toEqual([["INV-3"]]);
    drawn.mockClear();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select INV-2" }));
    expect(drawn.mock.calls).toEqual([["INV-2"]]);
  });

  it("draws all rows when a cell looks at the whole table", () => {
    const counted: DataColumn<Invoice>[] = [
      { id: "id", header: "Invoice", rowHeader: true },
      {
        id: "count",
        header: "Selected",
        value: () => null,
        cell: (_, { table }) => (table as DataTableModel<Invoice>).state.selected.length,
      },
    ];
    render(<Invoices options={{ columns: counted, selectionMode: "multiple" }} />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Select INV-2" }));
    expect(cells().map((row) => row.at(-1))).toEqual(["1", "1", "1", "1", "1"]);
  });

  it("is drawn by hand from its parts, with cells of your own", () => {
    const ref = createRef<HTMLElement>();
    render(
      <Holder options={{ columns: [{ id: "id", header: "Invoice", footer: "All" }] }}>
        {(table) => (
          <DataTable table={table} label="Invoices">
            <DataTableHeader className="bg-muted" />
            <DataTableBody<Invoice>>
              {(entry) =>
                entry.row?.id === "INV-2" ? (
                  <DataTableRow entry={entry} ref={ref} id="second">
                    <TableCell>Own {entry.row?.id}</TableCell>
                  </DataTableRow>
                ) : undefined
              }
            </DataTableBody>
            <DataTableFooter />
          </DataTable>
        )}
      </Holder>,
    );
    expect(cells().slice(0, 3)).toEqual([["INV-1"], ["Own INV-2"], ["INV-3"]]);
    expect(ref.current).toHaveAttribute("id", "second");
    expect(document.querySelector("thead")).toHaveClass("bg-muted");
    expect(document.querySelector("tfoot")).toHaveTextContent("All");
  });

  it("asks its features for entries, cells, attributes and what stands in a header", () => {
    const feature: TableFeature<Invoice, DataTableModel<Invoice>> = {
      id: "test",
      entries: (entries) => [
        { key: "note", kind: "note", row: entries[0]?.row as Invoice },
        ...entries.slice(0, 2),
      ],
      entry: ({ kind }) =>
        kind === "note" ? (
          <tr>
            <td>A note</td>
          </tr>
        ) : undefined,
      columns: (list) => list.slice(0, 2),
      head: ({ id }) => id === "customer" && <button type="button">Options</button>,
      headProps: ({ id }) => ({ title: id }),
      rowProps: ({ row }) => ({ "data-paid": row?.paid }) as object,
      cellProps: (_, { column }) => ({ className: `of-${column.id}` }),
      cell: (_, { column }, content) => (column.id === "id" ? <i>{content}</i> : content),
      tableProps: () => ({ "aria-rowcount": 40 }),
    };
    render(<Invoices features={[feature]} />);
    expect(cells()).toEqual([["A note"], ["INV-1", "Rue"], ["INV-2", "Ada"]]);
    // Each cell would else be read with "Options" before it.
    expect(head("Customer")).toHaveAttribute("title", "customer");
    expect(screen.getByRole("button", { name: "Options" })).toBeInTheDocument();
    const row = screen.getByText("INV-1").closest("tr") as HTMLElement;
    expect(row).toHaveAttribute("data-paid", "true");
    expect(row.querySelector("i")).toHaveTextContent("INV-1");
    expect(row.children[1]).toHaveClass("of-customer");
    // The header is a row, too.
    expect(screen.getByRole("table")).toHaveAttribute("aria-rowcount", "41");
  });

  it("lets a feature say where a row leads and what a press does, after its own props", async () => {
    const rowAction = vi.fn();
    const onRowAction = vi.fn();
    const feature = { id: "test", rowAction };
    const { rerender } = render(<Invoices features={[feature]} />);
    await userEvent.click(screen.getByRole("button", { name: "INV-2" }));
    expect(rowAction).toHaveBeenCalledWith(invoices[1], expect.anything());
    rerender(<Invoices features={[feature]} onRowAction={onRowAction} />);
    await userEvent.click(screen.getByText("Tom"));
    expect(rowAction).toHaveBeenCalledTimes(1);
    expect(onRowAction).toHaveBeenCalledWith(invoices[4], expect.anything());

    const linked = { id: "test", rowHref: ({ id }: Invoice) => `#${id}` };
    rerender(<Invoices features={[linked]} />);
    expect(screen.getByRole("link", { name: "INV-2" })).toHaveAttribute("href", "#INV-2");
    rerender(<Invoices features={[linked]} rowHref={({ customer }) => `#${customer}`} />);
    expect(screen.getByRole("link", { name: "INV-2" })).toHaveAttribute("href", "#Ada");
  });

  it("speaks another language", () => {
    render(
      <Invoices
        options={{ rows: [] }}
        rowActions={() => null}
        labels={{ empty: "Noch nichts da", actions: "Aktionen" }}
      />,
    );
    expect(screen.getByText("Noch nichts da")).toBeInTheDocument();
    expect(head("Aktionen")).toBeInTheDocument();
  });

  it("asks for a DataTable around its parts", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<DataTableHeader />)).toThrow("DataTableHeader must be inside DataTable.");
    vi.restoreAllMocks();
  });
});
