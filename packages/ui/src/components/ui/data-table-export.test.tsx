import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type UseDataTableOptions, useDataTable } from "../../hooks/use-data-table.js";
import type { DataColumn } from "../../lib/table-model.js";
import { DataTableExport, type DataTableExportOwnProps } from "./data-table-export.js";

interface Order {
  id: string;
  buyer: string;
  amount: number;
}
const orders: Order[] = [
  { id: "1", buyer: "Mia", amount: 20.5 },
  { id: "2", buyer: "Ana", amount: 7 },
  { id: "3", buyer: "Li", amount: 100 },
];
const columns: DataColumn<Order>[] = [
  { id: "buyer", header: "Buyer" },
  { id: "amount", header: "Amount", cell: ({ amount }) => `€ ${amount}` },
];

function Page({
  options,
  ...props
}: Partial<DataTableExportOwnProps<Order>> & { options?: Partial<UseDataTableOptions<Order>> }) {
  const table = useDataTable({
    rows: orders,
    columns,
    getRowId: ({ id }) => id,
    selectionMode: "multiple",
    ...options,
  });
  return <DataTableExport table={table} fileName="orders" locale="en-US" {...props} />;
}

let saved: { name: string; text: Promise<string> }[] = [];
const copied = vi.fn(async (_text: string) => {});
const day = /^orders-\d{4}-\d\d-\d\d$/;

beforeEach(() => {
  saved = [];
  copied.mockReset();
  copied.mockResolvedValue(undefined);
  let last: Blob;
  vi.stubGlobal(
    "URL",
    Object.assign(URL, {
      createObjectURL: (blob: Blob) => {
        last = blob;
        return "blob:test";
      },
      revokeObjectURL: () => {},
    }),
  );
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    saved.push({ name: this.download, text: last.text() });
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** user-event puts a clipboard of its own in place. */
function setup() {
  const user = userEvent.setup();
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: copied },
  });
  return user;
}
const button = () => screen.getByRole("button", { name: "Export", hidden: true });
const choose = async (user: ReturnType<typeof setup>, name: string) => {
  await user.click(button());
  await user.click(await screen.findByRole("menuitem", { name }));
};
const heard = (text: string | RegExp) =>
  waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(text));

describe("DataTableExport", () => {
  it("saves the rows as they stand, with the day in the name, and says so", async () => {
    const user = setup();
    render(
      <Page options={{ defaultState: { sort: [{ column: "buyer", direction: "ascending" }] } }} />,
    );
    await user.click(button());
    expect(await screen.findByRole("group", { name: "3 rows" })).toBeInTheDocument();
    expect(screen.queryByRole("menuitemradio")).toBeNull();
    await user.click(screen.getByRole("menuitem", { name: "CSV file" }));
    await waitFor(() => expect(saved).toHaveLength(1));
    expect(saved[0]?.name.replace(".csv", "")).toMatch(day);
    expect(await saved[0]?.text).toBe("Buyer,Amount\r\nAna,7\r\nLi,100\r\nMia,20.5\r\n");
    await heard(/^orders-.*\.csv, 3 rows$/);
    expect(button()).toHaveFocus();
  });

  it("asks which rows, with their numbers, and begins with those that are ticked", async () => {
    const user = setup();
    render(<Page options={{ defaultState: { search: "i", selected: ["2"] } }} />);
    await user.click(button());
    const rows = await screen.findByRole("group", { name: "Rows" });
    expect(
      within(rows)
        .getAllByRole("menuitemradio")
        .map((item) => item.textContent),
    ).toEqual(["1 chosen", "2 that match", "All 3"]);
    expect(screen.getByRole("menuitemradio", { name: "1 chosen" })).toBeChecked();
    expect(screen.getByRole("group", { name: "1 row" })).toBeInTheDocument();
    await user.click(screen.getByRole("menuitemradio", { name: "2 that match" }));
    await user.click(screen.getByRole("menuitem", { name: "Copy" }));
    await waitFor(() =>
      expect(copied).toHaveBeenCalledWith("Buyer\tAmount\r\nMia\t20.5\r\nLi\t100\r\n"),
    );
    await heard("2 rows copied");
  });

  it("says in its place that a copy was refused, until the next try", async () => {
    const user = setup();
    copied.mockRejectedValue(new Error("no"));
    render(<Page />);
    await choose(user, "Copy");
    expect(await screen.findByRole("alert")).toHaveTextContent("The browser didn't allow copying.");
    await user.click(button());
    // The menu opens a frame after the press.
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });

  it("offers a server's page as a page, and all once they can be loaded", async () => {
    const user = setup();
    const options = { mode: "server" as const, rowCount: 340 };
    const { rerender } = render(<Page options={options} />);
    await user.click(button());
    expect(await screen.findByRole("group", { name: "3 on this page" })).toBeInTheDocument();
    await user.keyboard("{Escape}");

    const loadAll = vi.fn(async () => [...orders, { id: "4", buyer: "Bo", amount: 1 }]);
    rerender(<Page options={{ ...options, defaultState: {} }} loadAll={loadAll} />);
    await user.click(button());
    expect(await screen.findByRole("group", { name: "340 rows" })).toBeInTheDocument();
    await user.click(screen.getByRole("menuitem", { name: "CSV file" }));
    await waitFor(() => expect(saved).toHaveLength(1));
    expect(loadAll).toHaveBeenCalledWith(expect.objectContaining({ page: 1, pageSize: "all" }), {
      scope: "all",
      signal: expect.any(AbortSignal),
    });
    // What came, and not what was promised.
    await heard("4 rows");
  });

  it("loads chosen rows of other pages without the filter, and keeps only those", async () => {
    const user = setup();
    const loadAll = vi.fn(async () => orders);
    render(
      <Page
        loadAll={loadAll}
        options={{
          mode: "server",
          rows: orders.slice(0, 1),
          rowCount: 2,
          defaultState: { search: "x", selected: ["1", "3"] },
        }}
      />,
    );
    await choose(user, "CSV file");
    await waitFor(() => expect(saved).toHaveLength(1));
    expect(loadAll).toHaveBeenCalledWith(
      expect.objectContaining({ search: "", filters: [], selected: ["1", "3"] }),
      expect.objectContaining({ scope: "selected" }),
    );
    expect(await saved[0]?.text).toBe("Buyer,Amount\r\nMia,20.5\r\nLi,100\r\n");
  });

  it("saves nothing once it is cancelled, though the rows come", async () => {
    const user = setup();
    let answer = (_rows: Order[]) => {};
    let signal: AbortSignal | undefined;
    render(
      <Page
        options={{ mode: "server", rowCount: 340 }}
        loadAll={(_state, options) => {
          signal = options.signal;
          return new Promise((resolve) => {
            answer = resolve;
          });
        }}
      />,
    );
    await choose(user, "CSV file");
    expect(button()).toHaveAttribute("aria-busy", "true");
    // The first menu fades, and has the same words by then.
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await user.click(button());
    await user.click(await screen.findByRole("menuitem", { name: "Cancel export" }));
    expect(signal?.aborted).toBe(true);
    await act(async () => answer(orders));
    expect(button()).not.toHaveAttribute("aria-busy");
    expect(saved).toHaveLength(0);
    expect(screen.queryByRole("alert")).toBeNull();
    await heard("Export cancelled");
  });

  it("says what went wrong, in the app's words", async () => {
    const user = setup();
    render(
      <Page
        options={{ mode: "server", rowCount: 340 }}
        loadAll={async () => {
          throw new Error("The archive is asleep.");
        }}
        labels={{ error: (error) => (error as Error).message }}
      />,
    );
    await choose(user, "Copy");
    expect(await screen.findByRole("alert")).toHaveTextContent("The archive is asleep.");
  });

  it("runs a format of one's own with the rows, the columns and the name", async () => {
    const user = setup();
    const run = vi.fn();
    render(
      <Page
        formats={["csv", { id: "labels", label: "Address labels", run }]}
        options={{ defaultState: { hidden: ["amount"] } }}
      />,
    );
    await choose(user, "Address labels");
    await heard("Address labels, 3 rows");
    const [rows, shown, { fileName }] = run.mock.calls[0] ?? [];
    expect(rows).toEqual(orders);
    expect(shown.map(({ id }: DataColumn<Order>) => id)).toEqual(["buyer"]);
    expect(fileName).toMatch(day);
  });

  it("prints every row as the table draws it, and clears up", async () => {
    const user = setup();
    let paper = "";
    const print = vi.fn(() => {
      const table = document.querySelector("[data-slot=data-table-export-sheet]");
      paper = [...(table?.querySelectorAll("tr") ?? [])]
        .map((row) => [...row.children].map((cell) => cell.textContent).join("|"))
        .join("\n");
    });
    vi.stubGlobal("print", print);
    render(<Page options={{ defaultState: { pageSize: 1 } }} />);
    await choose(user, "Print");
    await waitFor(() => expect(print).toHaveBeenCalledTimes(1));
    expect(paper).toBe("Buyer|Amount\nMia|€ 20.5\nAna|€ 7\nLi|€ 100");
    // The first key after the dialog, as jsdom calls itself a Safari.
    await user.keyboard("{Shift}");
    await waitFor(() =>
      expect(document.querySelector("[data-slot=data-table-export-sheet]")).toBeNull(),
    );
  });

  it("has nothing to give without rows", async () => {
    const user = setup();
    const { rerender } = render(<Page options={{ rows: [] }} />);
    await user.click(button());
    expect(await screen.findByRole("group", { name: "0 rows" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "CSV file" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    // Only the ticked ones were wanted, and there are none.
    rerender(<Page scope="selected" />);
    expect(screen.getByRole("group", { name: "0 rows" })).toBeInTheDocument();
    rerender(<Page scope="matching" />);
    expect(screen.getByRole("group", { name: "3 rows" })).toBeInTheDocument();
  });

  it("gives its ref and props to the button, and is accessible", async () => {
    const user = setup();
    const ref = createRef<HTMLElement>();
    render(<Ref buttonRef={ref} />);
    expect(ref.current).toBe(screen.getByRole("button", { name: "Export" }));
    expect(ref.current).toHaveAttribute("data-testid", "it");
    await user.click(button());
    await screen.findByRole("menu");
    await expectNoA11yViolations(document.body);
    expect(renderToString(<Page />)).toContain("Export");
  });
});

function Ref({ buttonRef }: { buttonRef: React.Ref<HTMLElement> }) {
  const table = useDataTable({ rows: orders, columns, getRowId: ({ id }) => id });
  return <DataTableExport ref={buttonRef} table={table} showLabel={false} data-testid="it" />;
}
