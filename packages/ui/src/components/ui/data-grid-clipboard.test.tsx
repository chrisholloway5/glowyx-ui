import { act, createEvent, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { useDataTable } from "../../hooks/use-data-table.js";
import { useGridHistory } from "../../hooks/use-grid-history.js";
import {
  applyGridChanges,
  type DataGridHandle,
  type GridChange,
} from "../../lib/data-grid-store.js";
import { readBlock, runOn } from "../../lib/grid-block.js";
import type { DataColumn } from "../../lib/table-model.js";
import { DataGrid, type DataGridProps } from "./data-grid.js";
import {
  type GridClipboard,
  type UseGridClipboardOptions,
  useGridClipboard,
} from "./data-grid-clipboard.js";
import { gridEditors } from "./data-grid-editing.js";

interface Row {
  id: string;
  name: string;
  price: number | string | null;
  stock: number | string | null;
  due: string | null;
}
const row = (id: string, more: Partial<Row> = {}): Row => ({
  id,
  name: "",
  price: null,
  stock: null,
  due: null,
  ...more,
});
const start = [
  row("a", { name: "Oak", price: 1200.5, stock: 1, due: "2026-12-30" }),
  row("b", { name: "Elm", price: 80, stock: 2 }),
  row("c", { name: "Ash", price: 95 }),
  row("d", { name: "Fir", price: 10 }),
];
const columns: DataColumn<Row>[] = [
  { id: "id", header: "Number" },
  { id: "name", header: "Name", edit: "text", sortable: true },
  { id: "price", header: "Price", edit: "number" },
  { id: "stock", header: "Stock", edit: "number" },
  { id: "due", header: "Due", edit: "date" },
];
const names = columns.map(({ id }) => id);
const getRowId = ({ id }: Row) => id;
const grid = createRef<DataGridHandle<Row>>();
const asked = vi.fn<(changes: GridChange[]) => void>();
let clipboard: GridClipboard<Row>;
let rowsNow: readonly Row[] = [];
let put: (change: (rows: Row[]) => Row[]) => void = () => {};
let table: ReturnType<typeof useDataTable<Row>>;

function Sheet({
  options,
  rows: given = start,
  cols = columns,
  ...props
}: Partial<Omit<DataGridProps<Row>, "table">> & {
  options?: UseGridClipboardOptions<Row>;
  cols?: DataColumn<Row>[];
  rows?: Row[];
}) {
  const [rows, setRows] = useState(given);
  rowsNow = rows;
  put = setRows;
  table = useDataTable({ rows, columns: cols, getRowId, defaultState: { pageSize: "all" } });
  clipboard = useGridClipboard<Row>({ locale: "en-US", ...options });
  const history = useGridHistory<Row>();
  return (
    <DataGrid
      table={table}
      label="Prices"
      locale="en-US"
      editors={gridEditors}
      features={[clipboard, history]}
      handleRef={grid}
      onCellsChange={(changes) => {
        asked(changes);
        setRows((last) => applyGridChanges(last, changes, getRowId));
      }}
      {...props}
    />
  );
}

const cell = (at: number, column: string) =>
  document.querySelector(`[data-grid-cell="${at}:${names.indexOf(column)}"]`) as HTMLElement;
const mark = (from: [string, string], to: [string, string] = from) => {
  act(() => {
    grid.current?.focus({ id: from[0], column: from[1] });
    grid.current?.select({
      from: { id: from[0], column: from[1] },
      to: { id: to[0], column: to[1] },
    });
  });
};
const marked = () => [...document.querySelectorAll("[data-selected]")].length;
/** What a browser sends to whoever has the focus. */
function send(
  kind: "copy" | "cut" | "paste",
  data: Record<string, string> = {},
  target = document.activeElement as Element,
) {
  const event = createEvent(kind, target, { bubbles: true, cancelable: true });
  const held: Record<string, string> = { ...data };
  Object.defineProperty(event, "clipboardData", {
    value: {
      getData: (type: string) => held[type] ?? "",
      setData: (type: string, text: string) => {
        held[type] = text;
      },
    },
  });
  fireEvent(target, event);
  return { ...held, isTaken: event.defaultPrevented };
}
const pasteText = (text: string) => send("paste", { "text/plain": text });
const said = () =>
  [...document.querySelectorAll("[data-slot=announcer]")].map((each) => each.textContent).join("");
const values = (...of: (keyof Row)[]) => rowsNow.map((row) => of.map((name) => row[name]));

beforeEach(() => {
  asked.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useGridClipboard", () => {
  it("renders on a server", () => {
    expect(renderToString(<Sheet />)).toContain("Oak");
  });

  it("copies what is marked as text with tabs and as a table, and says how much", async () => {
    render(<Sheet />);
    mark(["a", "name"], ["b", "stock"]);
    const held = send("copy");
    expect(held.isTaken).toBe(true);
    expect(held).toMatchObject({
      "text/plain": "Oak\t1200.5\t1\r\nElm\t80\t2\r\n",
      "text/html":
        "<table><tr><td>Oak</td><td>1200.5</td><td>1</td></tr><tr><td>Elm</td><td>80</td><td>2</td></tr></table>",
    });
    await waitFor(() => expect(said()).toBe("Copied 2 rows by 3 columns"));
    mark(["a", "due"]);
    expect(send("copy")).toMatchObject({ "text/plain": "12/30/2026" });
    await waitFor(() => expect(said()).toBe("Copied 1 row by 1 column"));
  });

  it("puts the names of the columns above when asked, and writes values as you say", () => {
    render(
      <Sheet
        options={{
          copyHeaders: true,
          format: (value, { id }) => (id === "price" ? `€${value}` : String(value)),
        }}
      />,
    );
    mark(["b", "name"], ["b", "price"]);
    expect(send("copy")).toMatchObject({ "text/plain": "Name\tPrice\r\nElm\t€80\r\n" });
  });

  it("brings quotes, tabs, line ends and signs of HTML back as they were", () => {
    const odd = ['say "hi"', "a\tb", "one\ntwo", "<b>&amp;", "=1+1", " in between ", ""];
    render(<Sheet rows={odd.map((name, at) => row(String(at), { name }))} />);
    mark(["0", "name"], ["6", "name"]);
    const held = send("copy");
    expect(readBlock(held["text/plain" as never])).toEqual(odd.map((text) => [text]));
    expect(held["text/plain" as never]).toContain("=1+1");
    expect(held["text/html" as never]).toContain("&lt;b&gt;&amp;amp;");
    act(() => put((rows) => rows.map((each) => ({ ...each, name: "gone" }))));
    pasteText(held["text/plain" as never]);
    expect(values("name").flat()).toEqual(odd);
  });

  it("leaves the clipboard to a field, to a header and to what is outside", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    mark(["a", "name"]);
    await user.keyboard("{F2}");
    expect(send("copy").isTaken).toBe(false);
    expect(pasteText("x").isTaken).toBe(false);
    await user.keyboard("{Escape}{ArrowUp}");
    expect(send("copy").isTaken).toBe(false);
    act(() => (document.activeElement as HTMLElement).blur());
    expect(send("copy").isTaken).toBe(false);
  });

  it("leaves it to a field of the app's in a cell, and takes it at a box to tick", () => {
    const own: DataColumn<Row>[] = [
      { id: "id", header: "Number", cell: () => <input aria-label="Own" /> },
      { id: "name", header: "Name", cell: () => <input type="checkbox" aria-label="Tick" /> },
    ];
    render(<Sheet cols={own} />);
    act(() => (screen.getAllByLabelText("Own")[0] as HTMLElement).focus());
    expect(send("copy").isTaken).toBe(false);
    act(() => (screen.getAllByLabelText("Tick")[0] as HTMLElement).focus());
    expect(send("copy")).toMatchObject({ isTaken: true, "text/plain": "Oak" });
  });

  it("hears them where the focus is, though Firefox sends them to the page", () => {
    render(
      <>
        <Sheet />
        <button type="button">Beside</button>
      </>,
    );
    mark(["a", "name"]);
    expect(send("copy", {}, document.body)).toMatchObject({ isTaken: true, "text/plain": "Oak" });
    expect(send("paste", { "text/plain": "Yew" }, document.body).isTaken).toBe(true);
    expect(values("name")[0]).toEqual(["Yew"]);
    act(() => screen.getByRole("button", { name: "Beside" }).focus());
    expect(send("copy", {}, document.body).isTaken).toBe(false);
    // Nor in Safari, where a text of the grid may still be selected.
    expect(send("copy", {}, cell(0, "name")).isTaken).toBe(false);
  });

  it("asks Safari for the events, which it sends only when somebody wants them", () => {
    render(<Sheet />);
    mark(["a", "name"]);
    for (const name of ["beforecopy", "beforecut", "beforepaste"]) {
      const event = new Event(name, { bubbles: true, cancelable: true });
      document.activeElement?.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    }
  });

  it("cuts in one go what can be changed, and undoes it in one step", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    mark(["a", "id"], ["b", "price"]);
    expect(send("cut")).toMatchObject({ "text/plain": "a\tOak\t1200.5\r\nb\tElm\t80\r\n" });
    expect(asked).toHaveBeenCalledTimes(1);
    expect(values("id", "name", "price").slice(0, 2)).toEqual([
      ["a", "", null],
      ["b", "", null],
    ]);
    await waitFor(() => expect(said()).toBe("Cut 2 rows by 3 columns, 2 skipped"));
    await user.keyboard("{Control>}z{/Control}");
    expect(rowsNow).toEqual(start);
    mark(["a", "name"]);
    send("cut");
    await waitFor(() => expect(said()).toBe("Cut 1 row by 1 column"));
  });

  it("says that it copied where nothing can be cut", async () => {
    render(<Sheet readOnly />);
    mark(["a", "name"]);
    expect(send("cut")).toMatchObject({ isTaken: true, "text/plain": "Oak" });
    await waitFor(() => expect(said()).toBe("Copied 1 row by 1 column"));
    expect(asked).not.toHaveBeenCalled();
  });

  it("pastes as the columns read it, in the reader's language, marks it and undoes it in one step", async () => {
    const user = userEvent.setup();
    render(<Sheet locale="de-DE" />);
    mark(["b", "name"]);
    pasteText("Esche\t1.200,50\t7\t3.2.2027\nLinde\tviel\t\t\n");
    expect(asked).toHaveBeenCalledTimes(1);
    expect(values("name", "price", "stock", "due").slice(1, 3)).toEqual([
      ["Esche", 1200.5, 7, "2027-02-03"],
      ["Linde", "viel", null, null],
    ]);
    expect(marked()).toBe(8);
    expect(cell(1, "name")).toHaveFocus();
    expect(cell(2, "price")).toHaveAttribute("aria-invalid", "true");
    await waitFor(() => expect(said()).toBe("Pasted 8 cells, 1 marked as wrong"));
    await user.keyboard("{Control>}z{/Control}");
    expect(rowsNow).toEqual(start);
  });

  it("fills all that is marked with one cell, and repeats a block on a multiple of it", () => {
    render(<Sheet />);
    mark(["a", "price"], ["d", "stock"]);
    pasteText("5");
    expect(values("price", "stock")).toEqual([
      [5, 5],
      [5, 5],
      [5, 5],
      [5, 5],
    ]);
    pasteText("1\n2");
    expect(values("price", "stock")).toEqual([
      [1, 1],
      [2, 2],
      [1, 1],
      [2, 2],
    ]);
    // Three rows don't fit into four a whole number of times: once, from the first cell.
    pasteText("7\n8\n9");
    expect(values("price", "stock")).toEqual([
      [7, 1],
      [8, 2],
      [9, 1],
      [2, 2],
    ]);
  });

  it("empties the cells at the end of a short line, and reads texts as you say", () => {
    const { rerender } = render(<Sheet />);
    mark(["a", "price"]);
    pasteText("7\t8\r\n9");
    expect(values("price", "stock").slice(0, 2)).toEqual([
      [7, 8],
      [9, null],
    ]);
    const parse = (text: string, { id }: DataColumn<Row>, { name }: Row) => `${id} ${name} ${text}`;
    rerender(<Sheet options={{ parse }} />);
    pasteText("much");
    expect(values("price", "stock")[0]).toEqual(["price Oak much", "stock Oak much"]);
  });

  it("leaves fixed cells alone and counts them, also columns past the side", async () => {
    render(<Sheet editable={({ id }) => id !== "b"} />);
    mark(["a", "id"]);
    pasteText("x\tOne\ny\tTwo");
    expect(values("id", "name").slice(0, 2)).toEqual([
      ["a", "One"],
      ["b", "Elm"],
    ]);
    await waitFor(() => expect(said()).toBe("Pasted 1 cell, 3 skipped"));
    mark(["c", "due"]);
    pasteText("3 Feb 2027\tnowhere");
    expect(rowsNow[2]?.due).toBe("2027-02-03");
    await waitFor(() => expect(said()).toBe("Pasted 1 cell, 1 skipped"));
  });

  it("reads the table in some HTML where the text has no columns, and runs nothing of it", () => {
    const html =
      '<p>x</p><table><tr><td>Yew<br>tree</td><td>12&nbsp;</td></tr><tr><td colspan="2">Both<img src="x" onerror="globalThis.ran = true"></td></tr></table>';
    expect(readBlock("Yew tree\n12\nBoth", html)).toEqual([
      ["Yew\ntree", "12"],
      ["Both", ""],
    ]);
    expect(readBlock("a\tb", "<table><tr><td>only one</td></tr></table>")).toEqual([["a", "b"]]);
    // What is beside a cell of two lines stays in its own column.
    const joined =
      '<table><tr><td rowspan="2">Oak</td><td>1</td><td rowspan="3">x</td></tr><tr><td>2</td></tr><tr><td colspan="2">Elm</td></tr><tr><td>Fir</td></tr></table>';
    expect(readBlock("Oak 1 x 2 Elm Fir", joined)).toEqual([
      ["Oak", "1", "x"],
      ["", "2", ""],
      ["Elm", "", ""],
      ["Fir"],
    ]);
    expect(document.querySelector("img")).toBeNull();
    expect(globalThis).not.toHaveProperty("ran");
  });

  it("copies and pastes for a button, and says when the browser refuses", async () => {
    // Brings a clipboard that can be read.
    userEvent.setup();
    const onMessage = vi.fn();
    render(<Sheet options={{ onMessage }} />);
    mark(["a", "name"], ["a", "price"]);
    await act(() => clipboard.copyRange());
    expect(await navigator.clipboard.readText()).toBe("Oak\t1200.5\r\n");
    expect(onMessage).toHaveBeenLastCalledWith("Copied 1 row by 2 columns");
    act(() => clipboard.paste("Yew\t3"));
    expect(values("name", "price")[0]).toEqual(["Yew", 3]);
    vi.spyOn(navigator.clipboard, "write").mockRejectedValue(new Error("No."));
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("No."));
    await act(() => clipboard.copyRange());
    expect(onMessage).toHaveBeenLastCalledWith("The browser didn't allow it to be copied");
    // Neither does anything with nothing, or on the name of a column.
    asked.mockClear();
    onMessage.mockClear();
    act(() => clipboard.paste(""));
    act(() => cell(-1, "name").focus());
    act(() => clipboard.paste("Ash"));
    await act(() => clipboard.copyRange());
    expect(asked).not.toHaveBeenCalled();
    expect(onMessage).not.toHaveBeenCalled();
  });
});

describe("a large paste", () => {
  it("is shown first: how much, what stays and what would be wrong", async () => {
    const user = userEvent.setup();
    render(<Sheet options={{ previewFrom: 6 }} />);
    mark(["c", "id"]);
    pasteText("x\tOne\tmany\ny\tTwo\t4\nz\tThree\t5");
    expect(asked).not.toHaveBeenCalled();
    const dialog = await screen.findByRole("dialog", { name: "Paste 6 cells?" });
    expect([...dialog.querySelectorAll("li")].map(({ textContent }) => textContent)).toEqual([
      "2 can't be changed and stay as before",
      "1 would be marked as wrong, such as “many”",
      "1 row is past the end of the sheet",
    ]);
    await expectNoA11yViolations(document.body);
    await user.click(screen.getByRole("button", { name: "Paste what fits" }));
    expect(asked).toHaveBeenCalledTimes(1);
    expect(values("id", "name", "price").slice(2)).toEqual([
      ["c", "One", "many"],
      ["d", "Two", 4],
    ]);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(cell(2, "id")).toHaveFocus());
  });

  it("changes nothing when somebody says no", async () => {
    const user = userEvent.setup();
    render(<Sheet options={{ previewFrom: 2 }} />);
    mark(["a", "name"]);
    pasteText("One\nTwo");
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(asked).not.toHaveBeenCalled();
    await waitFor(() => expect(cell(0, "name")).toHaveFocus());
  });

  it("goes into the rows it was shown for, though others came or went meanwhile", async () => {
    const user = userEvent.setup();
    render(<Sheet options={{ previewFrom: 2 }} />);
    mark(["b", "name"]);
    pasteText("One\nTwo");
    await screen.findByRole("dialog");
    act(() => put(([a, ...rows]) => [row("new"), a as Row, ...rows.reverse()]));
    await user.click(screen.getByRole("button", { name: "Paste" }));
    const byId = () => Object.fromEntries(rowsNow.map(({ id, name }) => [id, name]));
    expect(byId()).toEqual({ new: "", a: "Oak", b: "One", c: "Two", d: "Fir" });

    act(() => put(() => start));
    mark(["b", "name"]);
    pasteText("Three\nFour");
    await screen.findByRole("dialog");
    act(() => put((rows) => rows.filter(({ id }) => id !== "b")));
    await user.click(screen.getByRole("button", { name: "Paste" }));
    expect(byId()).toEqual({ a: "Oak", c: "Four", d: "Fir" });
    await waitFor(() => expect(said()).toBe("Pasted 1 cell, 1 skipped"));
  });

  const addTo = (count: number) =>
    put((rows) => [
      ...rows,
      ...Array.from({ length: count }, (_, at) => row(`new ${rows.length + at}`)),
    ]);

  it("adds rows for what is past the end, once your promise is done, and shows a refusal", async () => {
    const user = userEvent.setup();
    const onAddRows = vi.fn(async (count: number) => addTo(count));
    onAddRows.mockImplementationOnce(() => Promise.reject(new Error("The list is closed.")));
    render(<Sheet options={{ onAddRows }} />);
    mark(["d", "name"]);
    pasteText("One\t1\nTwo\t2\nThree\t3");
    await user.click(await screen.findByRole("button", { name: "Add 2 rows and paste" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No rows could be added. The list is closed.",
    );
    expect(asked).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Add 2 rows and paste" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onAddRows).toHaveBeenLastCalledWith(2);
    expect(values("id", "name", "price").slice(3)).toEqual([
      ["d", "One", 1],
      ["new 4", "Two", 2],
      ["new 5", "Three", 3],
    ]);
    expect(asked).toHaveBeenCalledTimes(1);
  });

  it("can be left while rows are being added, and pastes nothing into what comes then", async () => {
    const user = userEvent.setup();
    let refuse: (reason: Error) => void = () => {};
    const onAddRows = () => new Promise<void>((_, no) => (refuse = no));
    const onMessage = vi.fn();
    render(<Sheet options={{ onAddRows, onMessage }} />);
    mark(["d", "name"]);
    pasteText("One\nTwo");
    const yes = await screen.findByRole("button", { name: "Add 1 row and paste" });
    await user.click(yes);
    expect(yes).toHaveAttribute("aria-busy", "true");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await act(async () => addTo(1));
    // Nor is a refusal news then.
    await act(async () => refuse(new Error("Too late.")));
    expect(asked).not.toHaveBeenCalled();
    expect(onMessage).not.toHaveBeenCalled();
  });

  it("offers new rows only where some can be made", async () => {
    for (const options of [
      { previewFrom: 1 },
      { previewFrom: 1, onPasteOverflow: "cut", onAddRows: addTo },
    ] as const) {
      const { unmount } = render(<Sheet options={options} />);
      mark(["d", "name"]);
      pasteText("One\nTwo");
      expect(await screen.findByRole("dialog")).toHaveTextContent("past the end");
      expect(screen.queryByRole("button", { name: /^Add/ })).toBeNull();
      unmount();
    }
  });

  it("leaves nothing behind when the sheet goes", async () => {
    const [on, off] = [
      vi.spyOn(document, "addEventListener"),
      vi.spyOn(document, "removeEventListener"),
    ];
    const kinds = ({ mock }: typeof on | typeof off) =>
      mock.calls.map(([kind]) => kind).filter((kind) => /copy|cut|paste/.test(kind));
    let refuse: (reason: Error) => void = () => {};
    const onAddRows = () => new Promise<void>((_, no) => (refuse = no));
    const onMessage = vi.fn();
    const options = { onPasteOverflow: "add-rows", onAddRows, onMessage } as const;
    const { unmount } = render(<Sheet options={options} />);
    expect(kinds(on)).toHaveLength(6);
    mark(["d", "name"]);
    pasteText("One\nTwo");
    unmount();
    expect(kinds(off)).toEqual(kinds(on));
    await act(async () => refuse(new Error("Too late.")));
    expect(onMessage).not.toHaveBeenCalled();
  });

  it("waits until all of the new rows are there, and pastes once", async () => {
    render(<Sheet options={{ onPasteOverflow: "add-rows", onAddRows: () => {} }} />);
    mark(["d", "name"]);
    pasteText("One\nTwo\nThree");
    await act(async () => addTo(1));
    expect(asked).not.toHaveBeenCalled();
    await act(async () => addTo(1));
    expect(rowsNow.map(({ name }) => name)).toEqual(["Oak", "Elm", "Ash", "One", "Two", "Three"]);
    await act(async () => addTo(1));
    expect(asked).toHaveBeenCalledTimes(1);
  });

  it("gives up when no rows come after your answer, so that it never lands in later ones", async () => {
    vi.useFakeTimers();
    const onMessage = vi.fn();
    const options = { onPasteOverflow: "add-rows", onAddRows: vi.fn(), onMessage } as const;
    render(<Sheet options={options} />);
    mark(["d", "name"]);
    pasteText("One\nTwo");
    await act(() => vi.advanceTimersByTimeAsync(9000));
    expect(onMessage).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(onMessage).toHaveBeenLastCalledWith("No rows could be added.");
    await act(async () => addTo(1));
    expect(asked).not.toHaveBeenCalled();
    // Another paste ends the wait of the one before it.
    pasteText("Three\nFour\nFive");
    mark(["a", "name"]);
    pasteText("Six");
    await act(async () => addTo(1));
    expect(rowsNow.map(({ name }) => name)).toEqual(["Six", "Elm", "Ash", "Fir", "", ""]);
    options.onAddRows.mockImplementationOnce(() => {
      throw new Error("The list is closed.");
    });
    mark(["d", "name"]);
    pasteText("1\n2\n3\n4");
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(onMessage).toHaveBeenLastCalledWith("No rows could be added. The list is closed.");
  });

  it("asks nothing when rows are to be added or left out anyway", async () => {
    const onAddRows = vi.fn(addTo);
    const { unmount } = render(<Sheet options={{ onPasteOverflow: "add-rows", onAddRows }} />);
    mark(["d", "name"]);
    // In a sorted sheet the new rows stand elsewhere, and the lines find them.
    act(() => table.setSort([{ column: "name", direction: "descending" }]));
    mark(["c", "name"]);
    await act(async () => {
      pasteText("One\nTwo\nThree");
    });
    expect(rowsNow.map(({ name }) => name)).toEqual(["Oak", "Elm", "One", "Fir", "Two", "Three"]);
    // Where there is room none are asked for.
    await act(async () => void pasteText("Four"));
    expect(onAddRows).toHaveBeenCalledTimes(1);
    unmount();
    for (const options of [
      { onPasteOverflow: "cut", onAddRows },
      { onPasteOverflow: "add-rows" },
    ] as const) {
      const { unmount } = render(<Sheet options={options} />);
      mark(["d", "name"]);
      pasteText("One\nTwo");
      expect(rowsNow.map(({ name }) => name)).toEqual(["Oak", "Elm", "Ash", "One"]);
      await waitFor(() => expect(said()).toBe("Pasted 1 cell, 1 skipped"));
      unmount();
    }
    expect(onAddRows).toHaveBeenCalledTimes(1);
  });
});

describe("filling", () => {
  it("fills from the first row or column with Ctrl and D or R, or from the cell before", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    mark(["a", "price"], ["c", "stock"]);
    await user.keyboard("{Control>}d{/Control}");
    expect(values("price", "stock")).toEqual([
      [1200.5, 1],
      [1200.5, 1],
      [1200.5, 1],
      [10, null],
    ]);
    await waitFor(() => expect(said()).toBe("Filled 4 cells"));
    mark(["d", "price"], ["d", "stock"]);
    await user.keyboard("{Control>}r{/Control}");
    expect(values("price", "stock")[3]).toEqual([10, 10]);
    mark(["b", "due"]);
    // On a keyboard with other letters the place of the key counts.
    fireEvent.keyDown(document.activeElement as Element, {
      key: "в",
      code: "KeyD",
      metaKey: true,
    });
    expect(rowsNow[1]?.due).toBe("2026-12-30");
    // Nothing stands above the first row.
    asked.mockClear();
    mark(["a", "due"]);
    await user.keyboard("{Control>}d{/Control}");
    expect(asked).not.toHaveBeenCalled();
    await user.keyboard("{Control>}z{/Control}");
    expect(rowsNow[1]?.due).toBeNull();
  });

  it("fills with a value that is still being saved, and copies it", async () => {
    const user = userEvent.setup();
    const onCellsChange = vi.fn((_: GridChange[]) => new Promise(() => {}));
    const format = (value: unknown) => `€${value}`;
    render(<Sheet onCellsChange={onCellsChange} options={{ format }} />);
    mark(["b", "price"]);
    await user.keyboard("5{Enter}{Control>}d{/Control}");
    expect(onCellsChange.mock.lastCall?.[0]).toMatchObject([{ id: "c", value: 5 }]);
    expect(send("copy")).toMatchObject({ "text/plain": "€5\r\n€5\r\n" });
  });

  it("keeps a value as it is in cells of its own kind, and counts only those that are filled", async () => {
    render(
      <Sheet
        rows={[row("a", { price: 1e-7 }), row("b"), row("c")]}
        editable={({ id }: Row) => id !== "a"}
      />,
    );
    mark(["a", "price"], ["c", "price"]);
    act(() => clipboard.fillRange("down"));
    expect(values("price")).toEqual([[1e-7], [1e-7], [1e-7]]);
    await waitFor(() => expect(said()).toBe("Filled 2 cells"));
  });

  it("leaves Ctrl and D or R to the browser in a sheet to read", () => {
    const { rerender } = render(<Sheet readOnly />);
    mark(["b", "price"]);
    const isLeft = (key: string, more = {}) =>
      fireEvent.keyDown(document.activeElement as Element, { key, ctrlKey: true, ...more });
    expect([isLeft("r"), isLeft("d")]).toEqual([true, true]);
    rerender(<Sheet />);
    expect([isLeft("r"), isLeft("d")]).toEqual([false, false]);
    // With another key they are something else, such as to load all of the page anew.
    expect([isLeft("R", { shiftKey: true }), isLeft("d", { altKey: true })]).toEqual([true, true]);
  });

  it("writes a value of one kind of column into another as a text that is read there", async () => {
    const user = userEvent.setup();
    render(<Sheet locale="de-DE" />);
    mark(["a", "price"], ["a", "due"]);
    await user.keyboard("{Control>}r{/Control}");
    expect(values("price", "stock", "due")[0]).toEqual([1200.5, 1200.5, "1200,5"]);
  });

  it("runs on when the corner is dragged, and leaves it all when it is dragged back", async () => {
    const onMessage = vi.fn();
    render(<Sheet options={{ onMessage }} />);
    mark(["a", "stock"], ["b", "due"]);
    const drag = async (to: HTMLElement) => {
      const corner = document.querySelector("[data-slot=data-grid-fill]") as HTMLElement;
      fireEvent.pointerDown(corner, { button: 0 });
      document.elementFromPoint = () => to;
      fireEvent.pointerMove(document, { buttons: 1, clientX: 5, clientY: 5 });
      fireEvent.pointerUp(document);
      await act(() => new Promise((done) => setTimeout(done, 5)));
    };
    await drag(cell(3, "due"));
    expect(asked).toHaveBeenCalledTimes(1);
    expect(values("stock", "due")).toEqual([
      [1, "2026-12-30"],
      [2, null],
      [3, "2026-12-30"],
      [4, null],
    ]);
    asked.mockClear();
    onMessage.mockClear();
    await drag(cell(1, "stock"));
    expect(asked).not.toHaveBeenCalled();
    expect(onMessage).not.toHaveBeenCalled();
    mark(["a", "due"]);
    await drag(cell(2, "due"));
    expect(rowsNow.map(({ due }) => due)).toEqual(["2026-12-30", "2026-12-31", "2027-01-01", null]);
  });

  it("has no corner and no keys when it is turned off", async () => {
    const user = userEvent.setup();
    render(<Sheet options={{ fill: false }} />);
    mark(["a", "price"], ["c", "price"]);
    expect(document.querySelector("[data-slot=data-grid-fill]")).toBeNull();
    await user.keyboard("{Control>}d{/Control}");
    expect(asked).not.toHaveBeenCalled();
  });

  it.each<[unknown[], unknown[], unknown]>([
    [[1, 2], [3, 4], 0],
    [[0.1, 0.2], [0.3, 0.4], 0],
    [[10, 5], [0, -5], 15],
    [[7], [7, 7], 7],
    [[1, 2, 5], [1, 2], 5],
    [["2027-01-31", "2027-02-28"], ["2027-03-31", "2027-04-30"], "2026-12-31"],
    [["2027-01-04", "2027-01-11"], ["2027-01-18", "2027-01-25"], "2026-12-28"],
    [["2028-02-28"], ["2028-02-29", "2028-03-01"], "2028-02-27"],
    [["Shelf 9"], ["Shelf 10", "Shelf 11"], "Shelf 8"],
    [["A-007", "A-009"], ["A-011", "A-013"], "A-005"],
    [["0049"], ["0049", "0049"], "0049"],
    [["red", "blue"], ["red", "blue"], "blue"],
    [["A 1", "B 2"], ["A 1", "B 2"], "B 2"],
    [["A 1", "A 2", "A 5"], ["A 1", "A 2"], "A 5"],
    [["2026-01-01", "2026-02-15"], ["2026-04-01", "2026-05-16"], "2025-11-17"],
    [["2026-01-01", "2026-01-02", "2026-01-05"], ["2026-01-01", "2026-01-02"], "2026-01-05"],
    [[["a 1"]], [["a 1"], ["a 1"]], ["a 1"]],
    [[1, "x"], [1, "x"], "x"],
    [[null], [null, null], null],
  ])("goes on from %j with %j, and has %j before it", (values, after, before) => {
    const next = runOn(values);
    expect([next(values.length), next(values.length + 1)]).toEqual(after);
    expect(next(-1)).toEqual(before);
  });
});
