import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type Ref, useState } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type UseDataTableOptions, useDataTable } from "../../hooks/use-data-table.js";
import {
  type DataGridHandle,
  type GridChange,
  type GridFeature,
  isSameValue,
} from "../../lib/data-grid-store.js";
import type { DataColumn, DataTableState } from "../../lib/table-model.js";
import { DataGrid, type DataGridProps } from "./data-grid.js";

/** How often a cell was drawn. Each one asks for its classes once. */
const draws = vi.hoisted(() => ({ cells: 0 }));
vi.mock("cn", async (original) => {
  const { cn } = await original<{ cn: (...names: unknown[]) => string }>();
  return {
    cn(...names: unknown[]) {
      if (String(names[0]).startsWith("group/cell")) draws.cells += 1;
      return cn(...names);
    },
  };
});

interface Product {
  id: string;
  name: string;
  price: number | null;
  stock: number | null;
  note: string;
}
const products: Product[] = [
  { id: "oak", name: "Oak chair", price: 120, stock: 4, note: "" },
  { id: "elm", name: "Elm table", price: 480.5, stock: 1, note: "Two parts" },
  { id: "ash", name: "Ash bench", price: 210, stock: 9, note: "" },
  { id: "fir", name: "Fir shelf", price: 75, stock: 0, note: "Old price" },
];
const columns: DataColumn<Product>[] = [
  { id: "name", header: "Product", rowHeader: true },
  { id: "price", header: "Price", edit: "number", align: "end", sortable: true },
  { id: "stock", header: "In stock", edit: "number", align: "end" },
  { id: "note", header: "Note", edit: "text" },
];

type Asked = (changes: GridChange[]) => undefined | Promise<unknown>;
interface SheetProps extends Partial<Omit<DataGridProps<Product>, "table">> {
  gridRef?: Ref<HTMLElement>;
  start?: Product[];
  cols?: DataColumn<Product>[];
  state?: Partial<DataTableState>;
  options?: Partial<UseDataTableOptions<Product>>;
}
let put: (change: (rows: Product[]) => Product[]) => void = () => {};
let table: ReturnType<typeof useDataTable<Product>>;
const asked = vi.fn<Asked>();
const grid = createRef<DataGridHandle<Product>>();

/** An app that puts what it is asked for into its rows. */
function Sheet({
  start = products,
  cols = columns,
  state,
  options,
  gridRef,
  ...props
}: SheetProps) {
  const [rows, setRows] = useState(start);
  put = setRows;
  table = useDataTable({
    rows,
    columns: cols,
    getRowId: ({ id }) => id,
    defaultState: { pageSize: "all", ...state },
    ...options,
  });
  return (
    <DataGrid
      ref={gridRef}
      table={table}
      label="Products"
      locale="en-US"
      handleRef={grid}
      onCellsChange={(changes) => {
        const answer = asked(changes);
        const apply = () =>
          setRows((last) =>
            last.map((row) => {
              const own = changes.filter(({ id }) => id === row.id);
              if (own.length === 0) return row;
              return {
                ...row,
                ...Object.fromEntries(own.map((each) => [each.column, each.value])),
              };
            }),
          );
        if (answer) return answer.then(apply);
        apply();
      }}
      {...props}
    />
  );
}

const cell = (row: number, column: number) =>
  document.querySelector(`[data-grid-cell="${row}:${column}"]`) as HTMLElement;
const text = (row: number, column: number) => cell(row, column).textContent;
const names = () =>
  [...document.querySelectorAll("tbody [data-column=name]")].map(({ textContent }) => textContent);
const field = () => document.querySelector("[data-slot=data-grid-editor]") as HTMLInputElement;
const said = () =>
  [...document.querySelectorAll("[data-slot=announcer]")].map((each) => each.textContent).join("");
const marked = () =>
  [...document.querySelectorAll("[data-selected]")].map((each) =>
    each.getAttribute("data-grid-cell"),
  );
/** An editor of the app's own, which says neither how to write nor how to read. */
const Bare = () => null;
const goTo = (row: number, column: number) => act(() => cell(row, column).focus());
/** Until all that is to be said has been said. */
const quiet = () => act(() => new Promise((done) => setTimeout(done, 600)));

beforeEach(() => {
  asked.mockReset();
  draws.cells = 0;
});

describe("DataGrid", () => {
  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(<Sheet gridRef={ref} className="opacity-50" id="one" />);
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
    expect(container.firstElementChild).toHaveAttribute("id", "one");
  });

  it("draws no more rows on a server than its height has room for", () => {
    const start = Array.from({ length: 50 }, (_, i) => ({
      ...(products[0] as Product),
      id: `${i}`,
    }));
    const drawn = (height?: number | string) =>
      renderToString(<Sheet start={start} height={height} />).split('data-slot="data-grid-row"')
        .length - 1;
    expect([180, "180px", "11.25rem", 100_000, "50vh", undefined].map(drawn)).toEqual([
      5, 5, 5, 20, 20, 20,
    ]);
  });

  it("reads a height with a long row of digits at once", () => {
    const began = performance.now();
    const html = renderToString(<Sheet height={`${"0".repeat(100_000)}x`} />);
    expect(performance.now() - began).toBeLessThan(2000);
    expect(html).toContain("Oak chair");
  });

  it("renders on a server", () => {
    expect(renderToString(<Sheet />)).toContain("Oak chair");
  });

  it("has no axe violations", async () => {
    render(<Sheet rowNumbers />);
    await expectNoA11yViolations(document.body);
  });

  it("is a grid with the numbers of all rows and columns, and one Tab stop", async () => {
    const user = userEvent.setup();
    render(<Sheet rowNumbers />);
    const sheet = screen.getByRole("grid", { name: "Products" });
    expect(sheet).toHaveAttribute("aria-rowcount", "5");
    expect(sheet).toHaveAttribute("aria-colcount", "4");
    expect(sheet).toHaveAttribute("aria-multiselectable", "true");
    const rows = within(sheet).getAllByRole("row");
    expect(rows.map((row) => row.getAttribute("aria-rowindex"))).toEqual(["1", "2", "3", "4", "5"]);
    expect(cell(2, 1)).toHaveAttribute("aria-colindex", "2");
    expect(cell(2, 0)).toHaveAttribute("scope", "row");
    await user.tab();
    expect(cell(0, 0)).toHaveFocus();
    await user.tab();
    expect(sheet).not.toContainElement(document.activeElement as HTMLElement);
  });

  it("names a header without its sort button, and sorts by that alone", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    const header = screen.getByRole("columnheader", { name: "Price" });
    expect(header).not.toHaveAttribute("aria-sort");
    await user.click(within(header).getByRole("button", { name: "Sort by Price" }));
    expect(header).toHaveAttribute("aria-sort", "ascending");
    expect(names()).toEqual(["Fir shelf", "Oak chair", "Ash bench", "Elm table"]);
    expect(marked()).toEqual([]);
    expect(within(cell(-1, 0)).queryByRole("button")).toBeNull();
  });
});

describe("DataGrid's cells while somebody moves", () => {
  it("draws two cells for a step, and none of them asks the app again", async () => {
    const user = userEvent.setup();
    const content = vi.fn(({ name }: Product) => <b>{name}</b>);
    render(
      <Sheet cols={[{ id: "name", header: "Product", cell: content }, ...columns.slice(1)]} />,
    );
    await user.tab();
    draws.cells = 0;
    content.mockClear();
    await user.keyboard("{ArrowDown}");
    expect(cell(1, 0)).toHaveFocus();
    expect(draws.cells).toBe(2);
    expect(content).not.toHaveBeenCalled();
  });

  it("draws what a range gains and what has an edge, however many rows are there", async () => {
    render(<Sheet />);
    fireEvent.mouseDown(cell(0, 1), { button: 0 });
    document.elementFromPoint = () => cell(1, 1);
    draws.cells = 0;
    fireEvent.mouseMove(document, { buttons: 1, clientX: 5, clientY: 5 });
    expect(marked()).toEqual(["0:1", "1:1"]);
    expect(draws.cells).toBe(2);
    document.elementFromPoint = () => cell(2, 1);
    draws.cells = 0;
    fireEvent.mouseMove(document, { buttons: 1, clientX: 5, clientY: 9 });
    expect(marked()).toEqual(["0:1", "1:1", "2:1"]);
    expect(draws.cells).toBe(2);
    fireEvent.mouseUp(document);
    expect(cell(0, 1)).toHaveAttribute("data-edge", "top start end");
    expect(cell(1, 1)).toHaveAttribute("data-edge", "start end");
    expect(cell(2, 1)).toHaveAttribute("data-edge", "bottom start end");
  });

  it("draws the rows that a step, a range or a deed is about, and no others", async () => {
    const user = userEvent.setup();
    // Each cell of a row that is drawn asks it.
    const editable = vi.fn((row: Product) => row.id !== "none");
    render(<Sheet editable={editable} />);
    const drawn = () => {
      const ids = new Set(editable.mock.calls.map(([row]) => row.id));
      editable.mockClear();
      return [...ids];
    };
    goTo(0, 1);
    drawn();
    await user.keyboard("{ArrowDown}");
    expect(drawn()).toEqual(["oak", "elm"]);
    await user.keyboard("{Shift>}{ArrowDown}{/Shift}");
    expect(drawn()).toEqual(["elm", "ash"]);
    await user.keyboard("{Shift>}{ArrowDown}{/Shift}");
    expect(drawn()).toEqual(["ash", "fir"]);
    expect(cell(2, 1)).toHaveAttribute("data-edge", "start end");
    await user.keyboard("{Shift>}{ArrowUp}{/Shift}");
    expect(drawn()).toEqual(["ash", "fir"]);
    expect(cell(2, 1)).toHaveAttribute("data-edge", "bottom start end");
  });

  it("draws no cell when the app draws with words, rights and editors written anew", async () => {
    const written = (language: string) => ({
      labels: {
        misread: (kind: string) => `${language}: no ${kind}`,
        sortBy: (column: string) => `Sort by ${column}`,
      },
      editable: () => true,
      editors: {},
      features: [],
    });
    const start = [{ ...(products[0] as Product), price: "many" as never }];
    const { rerender } = render(<Sheet start={start} {...written("en")} />);
    draws.cells = 0;
    rerender(<Sheet start={start} {...written("en")} />);
    expect(draws.cells).toBe(0);
    // But other words are drawn.
    rerender(<Sheet start={start} {...written("de")} />);
    expect(cell(0, 1)).toHaveAccessibleDescription("de: no number");
  });

  it("marks with Shift, says how much once it rests, and tells the app by ids", async () => {
    const user = userEvent.setup();
    const onRangeChange = vi.fn();
    const onActiveChange = vi.fn();
    render(<Sheet onRangeChange={onRangeChange} onActiveChange={onActiveChange} />);
    await user.tab();
    await user.keyboard("{Shift>}{ArrowDown}{ArrowDown}{ArrowRight}{/Shift}");
    expect(marked()).toHaveLength(6);
    expect(onRangeChange).toHaveBeenLastCalledWith({
      from: { id: "oak", column: "name" },
      to: { id: "ash", column: "price" },
    });
    expect(onActiveChange).toHaveBeenLastCalledWith({ id: "ash", column: "price" });
    await waitFor(() => expect(said()).toBe("3 rows by 2 columns marked"));
    await user.keyboard("{ArrowUp}");
    expect(marked()).toEqual(["1:1"]);
  });

  it("marks a column by its header, a row by its number, and more with Shift", () => {
    render(<Sheet rowNumbers />);
    fireEvent.click(cell(-1, 1));
    expect(marked()).toEqual(["0:1", "1:1", "2:1", "3:1"]);
    expect(cell(0, 1)).toHaveFocus();
    fireEvent.click(cell(-1, 3), { shiftKey: true });
    expect(marked()).toHaveLength(12);
    const numbers = document.querySelectorAll("tbody [data-slot=data-grid-number]");
    expect([...numbers].map(({ textContent }) => textContent)).toEqual(["1", "2", "3", "4"]);
    fireEvent.click(numbers[2] as Element);
    expect(marked()).toEqual(["2:0", "2:1", "2:2", "2:3"]);
    expect(numbers[2]).toHaveAttribute("data-marked");
    fireEvent.click(document.querySelector("thead [data-slot=data-grid-number]") as Element);
    expect(marked()).toHaveLength(16);
  });

  it("marks whole rows, or one cell without a frame round a range", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Sheet selection="rows" />);
    await user.click(cell(1, 2));
    expect(marked()).toEqual(["1:0", "1:1", "1:2", "1:3"]);
    await user.keyboard("{Shift>}{ArrowDown}{/Shift}");
    expect(marked()).toHaveLength(8);
    rerender(<Sheet selection="cell" />);
    await user.click(cell(1, 2));
    await user.keyboard("{Shift>}{ArrowDown}{/Shift}");
    expect(document.querySelectorAll("[role=grid] [aria-selected=true]")).toHaveLength(1);
    expect(screen.getByRole("grid")).not.toHaveAttribute("aria-multiselectable");
  });
});

describe("DataGrid's edits", () => {
  it("begins with a letter in place of the old value, and draws nothing else while one types", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    goTo(0, 1);
    await user.keyboard("7");
    expect(field()).toHaveFocus();
    expect(field()).toHaveValue("7");
    expect(field()).toHaveAccessibleName("Price, Oak chair");
    draws.cells = 0;
    await user.keyboard("5");
    expect(draws.cells).toBe(0);
    await user.keyboard("{Enter}");
    expect(asked.mock.calls).toEqual([[[{ id: "oak", column: "price", value: 75, before: 120 }]]]);
    expect(text(0, 1)).toBe("75");
    expect(cell(1, 1)).toHaveFocus();
  });

  it("draws the changed cell, the one that is left and the next one, and no others", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    goTo(0, 1);
    await user.keyboard("7");
    draws.cells = 0;
    await user.keyboard("{Enter}");
    // The edit ends, the value comes, the next cell gets the focus: three draws of the one and one of the other.
    expect(draws.cells).toBeLessThanOrEqual(4);
    draws.cells = 0;
    act(() => put((rows) => rows.map((row) => (row.id === "fir" ? { ...row, stock: 3 } : row))));
    expect(text(3, 2)).toBe("3");
    expect(draws.cells).toBe(1);
  });

  it("keeps the old value with Enter, F2 or a double click, and with Escape", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    goTo(1, 3);
    for (const key of ["{Enter}", "{F2}"]) {
      await user.keyboard(key);
      expect(field()).toHaveValue("Two parts");
      await user.keyboard("!{Escape}");
      expect(field()).toBeNull();
      expect(cell(1, 3)).toHaveFocus();
    }
    fireEvent.doubleClick(cell(1, 1));
    expect(field()).toHaveValue("480.5");
    await user.keyboard("{Enter}");
    expect(asked).not.toHaveBeenCalled();
  });

  it("goes on with Tab over fixed cells, and Enter goes back to where the row began", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Sheet editable={(_, { id }) => id !== "stock"} />);
    goTo(0, 1);
    await user.keyboard("1{Tab}");
    expect(cell(0, 3)).toHaveFocus();
    await user.keyboard("a{Enter}");
    expect(cell(1, 1)).toHaveFocus();
    await user.keyboard("2{Shift>}{Tab}{/Shift}");
    expect(cell(0, 3)).toHaveFocus();
    rerender(<Sheet />);
    await user.click(cell(0, 3));
    await user.keyboard("b{Enter}c{Enter}");
    expect(cell(2, 3)).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    await user.keyboard("c{Shift>}{Enter}{/Shift}");
    expect(cell(0, 3)).toHaveFocus();
    // Up it goes in its own column, also after a run.
    goTo(1, 1);
    await user.keyboard("1{Tab}2{Shift>}{Enter}{/Shift}");
    expect(cell(0, 2)).toHaveFocus();
  });

  it("leaves a cell of a run as it is with another Tab, until Escape or an arrow key ends the run", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    const isLeft = () => !screen.getByRole("grid").contains(document.activeElement);
    goTo(0, 1);
    await user.keyboard("1{Tab}{Tab}");
    expect(cell(0, 3)).toHaveFocus();
    await user.keyboard("{Shift>}{Tab}{/Shift}");
    expect(cell(0, 2)).toHaveFocus();
    // Over the name of the next row, which is fixed.
    await user.keyboard("{Tab}{Tab}5{Enter}");
    expect(text(1, 1)).toBe("5");
    // Enter went down in the column where the run began.
    expect(cell(2, 1)).toHaveFocus();
    await user.keyboard("{Tab}");
    expect(isLeft()).toBe(true);

    for (const key of ["{Escape}", "{ArrowUp}{ArrowDown}", "{ArrowLeft}{ArrowRight}"]) {
      goTo(1, 1);
      await user.keyboard(`2{Tab}${key}`);
      expect(cell(1, 2)).toHaveFocus();
      await user.keyboard("{Tab}");
      expect(isLeft()).toBe(true);
    }
    // Nor does it hold anybody at the end of the sheet.
    goTo(3, 2);
    await user.keyboard("3{Tab}");
    expect(cell(3, 3)).toHaveFocus();
    await user.keyboard("{Tab}");
    expect(isLeft()).toBe(true);
    goTo(3, 3);
    await user.keyboard("x{Tab}");
    expect(cell(3, 3)).toHaveFocus();
    // There is no row below: Enter stays, and ends the run.
    goTo(3, 1);
    await user.keyboard("4{Tab}5{Enter}");
    expect(cell(3, 2)).toHaveFocus();
    await user.keyboard("{Tab}");
    expect(isLeft()).toBe(true);
  });

  it("ends once when Enter and a blur come together, and keeps the text when one clicks elsewhere", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    goTo(0, 3);
    await user.keyboard("x{Enter}");
    expect(asked).toHaveBeenCalledTimes(1);
    await user.keyboard("y");
    await user.click(cell(3, 1));
    expect(asked).toHaveBeenCalledTimes(2);
    expect(text(1, 3)).toBe("y");
    expect(cell(3, 1)).toHaveFocus();
  });

  it("keeps Escape from a dialog around it, and writes nothing when the field loses the focus behind it", async () => {
    const user = userEvent.setup();
    const heard = vi.fn();
    document.body.addEventListener("keydown", heard);
    render(<Sheet />);
    goTo(0, 3);
    await user.keyboard("{F2}Pale");
    heard.mockClear();
    const box = field();
    act(() => {
      fireEvent.keyDown(box, { key: "Escape" });
      box.blur();
    });
    document.body.removeEventListener("keydown", heard);
    expect(field()).toBeNull();
    expect(heard).not.toHaveBeenCalled();
    expect(asked).not.toHaveBeenCalled();
  });

  it("puts a space between the lines of a pasted text in its one line, and leaves them where nobody writes", async () => {
    const user = userEvent.setup();
    render(<Sheet start={[{ ...(products[0] as Product), note: "Oak\r\nand elm" }]} />);
    goTo(0, 3);
    await user.keyboard("{F2}{Enter}");
    expect(asked).not.toHaveBeenCalled();
    await user.keyboard("{F2}!{Enter}");
    expect(text(0, 3)).toBe("Oak and elm!");
  });

  it("goes on with the edit when another window was in front, also in a shadow root", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = host.attachShadow({ mode: "open" });
    const container = root.appendChild(document.createElement("div"));
    render(<Sheet />, { container });
    const find = (name: string) => root.querySelector(name) as HTMLInputElement;
    const note = find('[data-grid-cell="0:3"]');
    act(() => note.focus());
    fireEvent.keyDown(note, { key: "x" });
    fireEvent.blur(find("[data-slot=data-grid-editor]"));
    expect(find("[data-slot=data-grid-editor]")).toHaveValue("x");
    act(() => find("[data-slot=data-grid-editor]").blur());
    expect(note).toHaveTextContent("x");
    host.remove();
  });

  it("leaves the keys to a word that is being composed", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    goTo(0, 3);
    await user.keyboard("{F2}");
    fireEvent.change(field(), { target: { value: "\u6728" } });
    fireEvent.keyDown(field(), { key: "Enter", isComposing: true });
    fireEvent.keyDown(field(), { key: "Enter", keyCode: 229 });
    expect(field()).toHaveValue("\u6728");
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(text(0, 3)).toBe("\u6728");
  });

  it("leaves Enter with Ctrl, Alt or the Mac's key to the field and the app", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    goTo(0, 3);
    await user.keyboard("Pale");
    for (const held of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }]) {
      // `true`: nobody has taken the key for themselves.
      expect(fireEvent.keyDown(field(), { key: "Enter", ...held })).toBe(true);
      expect(field()).toHaveValue("Pale");
    }
  });

  it("ends with an arrow up or down after typing over a cell, and not after F2", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    goTo(1, 3);
    await user.keyboard("Pale{ArrowUp}");
    expect([text(1, 3), document.activeElement]).toEqual(["Pale", cell(0, 3)]);
    await user.keyboard("Dark{ArrowDown}");
    expect([text(0, 3), document.activeElement]).toEqual(["Dark", cell(1, 3)]);
    await user.keyboard("{F2}{ArrowUp}{ArrowDown}");
    expect(field()).toHaveFocus();
  });

  it("reads numbers as the reader's language writes them, and keeps and marks what is none", async () => {
    const user = userEvent.setup();
    render(<Sheet locale="de-DE" />);
    goTo(1, 1);
    await user.keyboard("{F2}");
    expect(field()).toHaveValue("480,5");
    await user.clear(field());
    await user.keyboard("1.234,5{Enter}");
    expect(asked.mock.lastCall?.[0][0]?.value).toBe(1234.5);
    await user.keyboard("many{Enter}");
    expect(text(2, 1)).toContain("many");
    expect(cell(2, 1)).toHaveAttribute("aria-invalid", "true");
    expect(cell(2, 1)).toHaveAccessibleDescription("This is not a number");
    await waitFor(() => expect(said()).toBe("Price, Ash bench: This is not a number"));
    goTo(3, 1);
    await user.keyboard("{F2}");
    await user.clear(field());
    await user.keyboard("{Enter}");
    expect(asked.mock.lastCall?.[0][0]?.value).toBeNull();
  });

  it("marks a value that `validate` objects to, also one that came with the rows", async () => {
    const user = userEvent.setup();
    const cols = columns.map((column) =>
      column.id === "stock"
        ? { ...column, validate: (value: unknown) => (value === 0 ? "None left" : undefined) }
        : column,
    );
    render(<Sheet cols={cols} />);
    expect(cell(3, 2)).toHaveAccessibleDescription("None left");
    expect(cell(0, 2)).not.toHaveAttribute("aria-invalid");
    goTo(0, 2);
    await user.keyboard("0{Enter}");
    expect(cell(0, 2)).toHaveAttribute("aria-invalid", "true");
    expect(asked).toHaveBeenCalledTimes(1);
  });

  it("opens a field that is marked as wrong for a wrong value alone, and empty for a value that is missing", async () => {
    const user = userEvent.setup();
    const bare = products.map((each, at) => ({ ...each, price: at ? "" : "many", note: null }));
    render(<Sheet start={bare as unknown as Product[]} />);
    expect(cell(1, 1)).not.toHaveAttribute("aria-invalid");
    goTo(0, 1);
    await user.keyboard("{F2}");
    expect(field()).toHaveValue("many");
    expect(field()).toBeInvalid();
    expect(field()).toHaveAccessibleDescription("This is not a number");
    await user.keyboard("{Escape}{ArrowRight}{ArrowRight}{F2}");
    expect(field()).toBeValid();
    expect(field()).toHaveValue("");
  });

  it("asks `validate` only of what could be read", () => {
    const validate = vi.fn((value: unknown) => ((value as number).toFixed(0) ? "Too dear" : ""));
    render(
      <Sheet
        start={[{ ...(products[0] as Product), price: "many" as never }, products[1] as Product]}
        cols={columns.map((column) => (column.id === "price" ? { ...column, validate } : column))}
      />,
    );
    expect(cell(0, 1)).toHaveAccessibleDescription("This is not a number");
    expect(cell(1, 1)).toHaveAccessibleDescription("Too dear");
  });

  it("says that a cell is fixed, and only once for a grid that is", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Sheet />);
    expect(cell(0, 0)).toHaveAttribute("aria-readonly", "true");
    expect(cell(0, 1)).not.toHaveAttribute("aria-readonly");
    goTo(0, 0);
    await user.keyboard("a");
    expect(field()).toBeNull();
    await waitFor(() => expect(said()).toBe("This cell can't be changed"));
    for (const props of [{ readOnly: true }, { editable: false }, { onCellsChange: undefined }]) {
      rerender(<Sheet {...props} />);
      expect(screen.getByRole("grid")).toHaveAttribute("aria-readonly", "true");
      expect(cell(0, 0)).not.toHaveAttribute("aria-readonly");
      goTo(0, 1);
      await user.keyboard("1");
      expect(field()).toBeNull();
    }
  });

  it("empties what is marked in one go and counts what is fixed", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    await user.click(cell(0, 0));
    await user.keyboard("{Shift>}{ArrowDown}{ArrowRight}{/Shift}{Delete}");
    expect(asked.mock.calls).toEqual([
      [
        [
          { id: "oak", column: "price", value: null, before: 120 },
          { id: "elm", column: "price", value: null, before: 480.5 },
        ],
      ],
    ]);
    await waitFor(() => expect(said()).toBe("2 cells emptied, 2 can't be changed"));
    await user.click(cell(1, 3));
    await user.keyboard("{Backspace}");
    expect(asked.mock.lastCall?.[0][0]?.value).toBe("");
    await user.click(cell(1, 0));
    await user.keyboard("{Escape}{Delete}");
    await waitFor(() => expect(said()).toBe("This cell can't be changed"));
    goTo(0, 2);
    await user.keyboard("{Delete}");
    await waitFor(() => expect(said()).toBe("1 cell emptied"));
  });

  it("says nothing where all is well", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    goTo(0, 3);
    // It is empty already.
    await user.keyboard("{Delete}");
    await quiet();
    expect(said()).toBe("");
    await user.keyboard("New{Enter}");
    // Somebody else had the same thought.
    await user.keyboard("Both");
    act(() =>
      put((rows) => rows.map((row) => (row.id === "elm" ? { ...row, note: "Both" } : row))),
    );
    await user.keyboard("{Enter}");
    expect(cell(1, 3)).not.toHaveAccessibleDescription();
    await quiet();
    expect(said()).toBe("");
  });

  it("leaves Delete to the field while somebody writes", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    goTo(1, 3);
    await user.keyboard("{F2}{Backspace}");
    expect(field()).toHaveValue("Two part");
    expect(asked).not.toHaveBeenCalled();
  });

  it("edits on the second tap of a finger, and not on the first", async () => {
    render(<Sheet />);
    const tap = (on: Element) => {
      fireEvent.pointerDown(on, { pointerType: "touch" });
      fireEvent.mouseDown(on, { button: 0 });
      fireEvent.mouseUp(on);
      fireEvent.click(on);
    };
    tap(cell(1, 3));
    expect(cell(1, 3)).toHaveFocus();
    expect(field()).toBeNull();
    tap(cell(1, 3));
    expect(field()).toHaveFocus();
  });

  it("says a value that came from elsewhere while somebody wrote", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    goTo(0, 2);
    await user.keyboard("8");
    act(() => put((rows) => rows.map((row) => (row.id === "oak" ? { ...row, stock: 12 } : row))));
    expect(field()).toHaveValue("8");
    await user.keyboard("{Enter}");
    expect(within(cell(0, 2)).getByText("8")).toBeVisible();
    await waitFor(() => expect(said()).toBe("In stock, Oak chair: It said 12 in the meantime"));
    // Others see it at the cell, until the next edit.
    expect(cell(0, 2)).toHaveAccessibleDescription("It said 12 in the meantime");
    expect(cell(0, 2)).toHaveAttribute("data-tone", "info");
    await user.keyboard("3{Enter}");
    expect(cell(0, 2)).not.toHaveAccessibleDescription();
  });
});

describe("DataGrid while a change is saved", () => {
  it("shows the new value and that it is on its way, then the row's own", async () => {
    const user = userEvent.setup();
    let finish = () => {};
    asked.mockReturnValue(new Promise<void>((done) => (finish = done)));
    render(<Sheet />);
    goTo(0, 1);
    await user.keyboard("9{Enter}");
    expect(text(0, 1)).toContain("9");
    expect(cell(0, 1)).toHaveAttribute("data-busy");
    expect(cell(0, 1)).toHaveAccessibleDescription("Being saved");
    await act(async () => finish());
    expect(cell(0, 1)).not.toHaveAttribute("data-busy");
    expect(text(0, 1)).toBe("9");
  });

  it("gives the old value back when it is refused, says why, and forgets it with the next one", async () => {
    const user = userEvent.setup();
    asked.mockImplementationOnce(() => Promise.reject(new Error("The order is closed.")));
    render(<Sheet />);
    goTo(0, 1);
    await user.keyboard("9{Enter}");
    await waitFor(() =>
      expect(cell(0, 1)).toHaveAccessibleDescription("Not saved. The order is closed."),
    );
    expect(cell(0, 1)).toHaveAttribute("aria-invalid", "true");
    expect(within(cell(0, 1)).getByText("120")).toBeVisible();
    // The focus is in another cell by then.
    await waitFor(() => expect(said()).toBe("Price, Oak chair: Not saved. The order is closed."));
    goTo(0, 1);
    await user.keyboard("8{Enter}");
    expect(cell(0, 1)).not.toHaveAttribute("aria-invalid");
  });

  it("shows the newest of two values for one cell while both are on their way", async () => {
    const user = userEvent.setup();
    const ends: (() => void)[] = [];
    asked.mockImplementation(() => new Promise<void>((done) => ends.push(done)));
    render(<Sheet />);
    goTo(0, 1);
    await user.keyboard("8{Enter}");
    goTo(0, 1);
    await user.keyboard("9{Enter}");
    expect(asked.mock.lastCall?.[0][0]).toMatchObject({ value: 9, before: 8 });
    await act(async () => ends[0]?.());
    expect(text(0, 1)).toContain("9");
    await act(async () => ends[1]?.());
    expect(text(0, 1)).toBe("9");
  });

  it("says that it wasn't saved also when nobody says why", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    goTo(0, 3);
    for (const reason of [undefined, "No", new Error("")]) {
      asked.mockImplementationOnce(() => Promise.reject(reason));
      await user.keyboard("x{Enter}{ArrowUp}");
      await waitFor(() => expect(cell(0, 3)).toHaveAccessibleDescription("Not saved"));
      await user.keyboard("{F2}{Escape}");
      expect(cell(0, 3)).not.toHaveAccessibleDescription();
    }
  });

  it("says once that a whole block was refused, without a name for each cell", async () => {
    asked.mockImplementationOnce(() => Promise.reject(new Error("Closed.")));
    render(<Sheet />);
    act(() => {
      grid.current?.change([
        { id: "oak", column: "price", value: 8 },
        { id: "elm", column: "price", value: 8 },
      ]);
    });
    await waitFor(() => expect(said()).toBe("Not saved. Closed."));
    expect(document.querySelectorAll("[role=grid] [aria-invalid]")).toHaveLength(2);
  });

  it("brings back what was refused for another try, and Escape or the old value ends it", async () => {
    const user = userEvent.setup();
    const refuse = () => Promise.reject(new Error("The server is asleep."));
    asked.mockImplementationOnce(refuse).mockImplementationOnce(refuse);
    render(<Sheet />);
    goTo(1, 3);
    await user.keyboard("Three parts{Enter}");
    await waitFor(() => expect(cell(1, 3)).toHaveAttribute("aria-invalid", "true"));
    goTo(1, 3);
    await user.keyboard("{F2}");
    expect(field()).toHaveValue("Three parts");
    // Enter alone asks for it again.
    await user.keyboard("{Enter}");
    expect(asked).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(cell(1, 3)).toHaveAttribute("aria-invalid", "true"));
    goTo(1, 3);
    // A letter begins anew, and leaving that is no answer to the refusal.
    await user.keyboard("x");
    expect(field()).toHaveValue("x");
    await user.keyboard("{Escape}");
    expect(cell(1, 3)).toHaveAttribute("aria-invalid", "true");
    await user.keyboard("{F2}{Escape}");
    expect(cell(1, 3)).not.toHaveAttribute("aria-invalid");
    await user.keyboard("{F2}");
    expect(field()).toHaveValue("Two parts");
    await user.keyboard("{Escape}");
    asked.mockImplementationOnce(refuse);
    await user.keyboard("Four{Enter}");
    await waitFor(() => expect(cell(1, 3)).toHaveAttribute("aria-invalid", "true"));
    goTo(1, 3);
    asked.mockClear();
    await user.keyboard("Two parts{Enter}");
    expect(asked).not.toHaveBeenCalled();
    expect(cell(1, 3)).not.toHaveAttribute("aria-invalid");
  });

  it("says nothing of an old value that is refused while a newer one is on its way", async () => {
    const user = userEvent.setup();
    const ends: { save: () => void; refuse: (reason: Error) => void }[] = [];
    asked.mockImplementation(
      () => new Promise<void>((save, refuse) => ends.push({ save, refuse })),
    );
    render(<Sheet />);
    goTo(0, 1);
    await user.keyboard("8{Enter}");
    goTo(0, 1);
    await user.keyboard("9{Enter}");
    await act(async () => ends[0]?.refuse(new Error("Late.")));
    await quiet();
    expect(said()).toBe("");
    expect(text(0, 1)).toContain("9");
    expect(cell(0, 1)).toHaveAccessibleDescription("Being saved");
    await act(async () => ends[1]?.save());
    expect(text(0, 1)).toBe("9");
    expect(cell(0, 1)).not.toHaveAttribute("aria-invalid");
  });

  it("keeps the newest value when its answer comes before that to an older one", async () => {
    const user = userEvent.setup();
    const ends: (() => void)[] = [];
    asked.mockImplementation(() => new Promise<void>((done) => ends.push(done)));
    render(<Sheet />);
    act(() => {
      grid.current?.change([
        { id: "oak", column: "price", value: 8 },
        { id: "elm", column: "price", value: 8 },
      ]);
    });
    goTo(0, 1);
    await user.keyboard("9{Enter}");
    await act(async () => ends[1]?.());
    expect(text(0, 1)).toBe("9");
    // The other cell of the older deed is still on its way.
    expect(cell(1, 1)).toHaveAccessibleDescription("Being saved");
    // Nor does an old one stand over a value that needs no saving.
    asked.mockReturnValue(undefined);
    act(() => void grid.current?.change([{ id: "elm", column: "price", value: 7 }]));
    expect(text(1, 1)).toBe("7");
    expect(cell(1, 1)).not.toHaveAttribute("data-busy");
  });
});

describe("DataGrid's rows while they change", () => {
  const byPrice = { sort: [{ column: "price", direction: "ascending" }] } as const;

  it("sorts and filters again when somebody asks, and not after a change", async () => {
    const user = userEvent.setup();
    render(<Sheet state={byPrice} />);
    expect(names()).toEqual(["Fir shelf", "Oak chair", "Ash bench", "Elm table"]);
    goTo(0, 1);
    await user.keyboard("999{Enter}");
    expect(names()).toEqual(["Fir shelf", "Oak chair", "Ash bench", "Elm table"]);
    expect(text(0, 1)).toBe("999");
    act(() => table.toggleSort("price"));
    expect(names()).toEqual(["Fir shelf", "Elm table", "Ash bench", "Oak chair"]);
    act(() => table.setSearch("elm"));
    expect(names()).toEqual(["Elm table"]);
    act(() => put((rows) => rows.map((row) => ({ ...row, name: "Yew stool", note: "" }))));
    expect(names()).toEqual(["Yew stool"]);
  });

  it("puts a new row behind the one it follows, takes a deleted one away and sorts another list", () => {
    render(<Sheet state={byPrice} />);
    const yew = { id: "yew", name: "Yew stool", price: 1, stock: 1, note: "" };
    // Behind the oak, which stands second in this order.
    act(() => put(([first, ...others]) => [first as Product, yew, ...others]));
    expect(names()).toEqual(["Fir shelf", "Oak chair", "Yew stool", "Ash bench", "Elm table"]);
    act(() => put((rows) => rows.filter(({ id }) => id !== "ash")));
    expect(names()).toEqual(["Fir shelf", "Oak chair", "Yew stool", "Elm table"]);
    act(() => put(() => products.map((row) => ({ ...row, id: `${row.id} 2` }))));
    expect(names()).toEqual(["Fir shelf", "Oak chair", "Ash bench", "Elm table"]);
  });

  it("stays with its row when others come in above, and with its place after a new sort", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    await user.click(cell(1, 1));
    await user.keyboard("{Shift>}{ArrowDown}{/Shift}");
    const yew = { id: "yew", name: "Yew stool", price: 1, stock: 1, note: "" };
    act(() => put((rows) => [yew, ...rows]));
    expect(marked()).toEqual(["2:1", "3:1"]);
    expect(cell(3, 1)).toHaveFocus();
    expect(grid.current?.getState().active).toEqual({ row: 3, column: 1 });
    act(() => table.toggleSort("price"));
    expect(cell(3, 1)).toHaveFocus();
    expect(marked()).toEqual([]);
  });

  it("keeps the focus and the marks right when columns change places", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    await user.click(cell(1, 1));
    act(() => table.setOrder(["stock", "name", "price", "note"]));
    expect(cell(1, 2)).toHaveFocus();
    expect(cell(1, 2)).toHaveAttribute("data-column", "price");
    expect(marked()).toEqual(["1:2"]);
  });

  it("goes on at the same place when the row with the focus is deleted", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    goTo(1, 3);
    act(() => put((rows) => rows.filter(({ id }) => id !== "elm")));
    expect(cell(1, 3)).toHaveFocus();
    await user.keyboard("{Delete}b{Enter}");
    expect(asked.mock.lastCall?.[0][0]).toMatchObject({ id: "ash", value: "b" });
    goTo(2, 3);
    act(() => put((rows) => rows.slice(0, 1)));
    expect(cell(0, 3)).toHaveFocus();
  });
});

describe("DataGrid that is sorted while somebody writes", () => {
  it("lets them write on in the same row", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    goTo(1, 3);
    await user.keyboard("he");
    act(() => table.setSort([{ column: "price", direction: "ascending" }]));
    expect(names()[3]).toBe("Elm table");
    expect(field()).toHaveFocus();
    await user.keyboard("llo{Enter}");
    expect(asked.mock.calls).toEqual([
      [[{ id: "elm", column: "note", value: "hello", before: "Two parts" }]],
    ]);
    expect(cell(3, 3)).toHaveFocus();
  });
});

describe("DataGrid when a cell goes from under somebody who writes in it", () => {
  it("keeps the rest of the word out of the row that moves up", async () => {
    const now = vi.spyOn(performance, "now").mockReturnValue(0);
    const user = userEvent.setup();
    render(<Sheet />);
    goTo(1, 3);
    await user.keyboard("Thr");
    act(() => put((rows) => rows.filter(({ id }) => id !== "elm")));
    expect(field()).toBeNull();
    expect(cell(1, 3)).toHaveFocus();
    now.mockReturnValue(900);
    await user.keyboard("ee{Backspace}{Enter}");
    now.mockReturnValue(1800);
    await user.keyboard("x");
    expect(field()).toBeNull();
    expect(asked).not.toHaveBeenCalled();
    await waitFor(() => expect(said()).toBe("The cell you wrote in is gone"));
    // After a rest it is a new word.
    now.mockReturnValue(2900);
    await user.keyboard("b{Enter}");
    expect(asked.mock.lastCall?.[0][0]).toMatchObject({ id: "ash", value: "b" });
    now.mockRestore();
  });

  it("writes at once where somebody goes themselves, and after a double click", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    goTo(1, 3);
    await user.keyboard("T");
    act(() => put((rows) => rows.filter(({ id }) => id !== "elm")));
    fireEvent.doubleClick(cell(1, 3));
    expect(field()).toHaveFocus();
    await user.keyboard("{Escape}{ArrowUp}n{Enter}");
    expect(asked.mock.lastCall?.[0][0]).toMatchObject({ id: "oak", value: "n" });
    await user.keyboard("T");
    act(() => put((rows) => rows.filter(({ id }) => id !== "ash")));
    await user.keyboard("{ArrowLeft}5{Enter}");
    expect(asked.mock.lastCall?.[0][0]).toMatchObject({ id: "fir", column: "stock", value: 5 });
  });

  it("ends the edit of a cell that is locked, and leaves the keys to the others", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Sheet />);
    goTo(0, 1);
    await user.keyboard("7");
    rerender(<Sheet editable={({ id }) => id !== "oak"} />);
    expect(field()).toBeNull();
    expect(cell(0, 1)).toHaveFocus();
    await waitFor(() => expect(said()).toBe("This cell can't be changed"));
    goTo(1, 1);
    await user.keyboard("{Delete}");
    expect(asked.mock.calls).toEqual([
      [[{ id: "elm", column: "price", value: null, before: 480.5 }]],
    ]);
  });
});

describe("DataGrid with many rows and columns", () => {
  const wide: DataColumn<Product>[] = Array.from({ length: 200 }, (_, i) => ({
    id: `c${i}`,
    header: `Column ${i}`,
    value: ({ id }) => `${id}/${i}`,
    edit: "text",
  }));
  const many: Product[] = Array.from({ length: 10_000 }, (_, i) => ({
    ...(products[0] as Product),
    id: `r${i}`,
  }));

  it("draws those in view, and tells of all", async () => {
    const user = userEvent.setup();
    render(<Sheet start={many} cols={wide} state={{ pinned: { start: ["c0"], end: ["c199"] } }} />);
    const sheet = screen.getByRole("grid");
    expect(sheet).toHaveAttribute("aria-rowcount", "10001");
    expect(sheet).toHaveAttribute("aria-colcount", "200");
    const first = document.querySelector("tbody tr") as HTMLTableRowElement;
    const inView = first.querySelectorAll("[data-grid-cell]");
    expect(inView.length).toBeLessThan(15);
    // Each row has all 200 columns, and the pinned ones are always there.
    expect([...first.cells].reduce((sum, { colSpan }) => sum + colSpan, 0)).toBe(200);
    expect(inView[0]).toHaveAttribute("aria-colindex", "1");
    expect(inView[inView.length - 1]).toHaveAttribute("aria-colindex", "200");
    expect(document.querySelectorAll("[data-grid-cell]").length).toBeLessThan(400);
    await user.tab();
    draws.cells = 0;
    await user.keyboard("{ArrowRight}");
    expect(draws.cells).toBe(2);
    draws.cells = 0;
    act(() => put((rows) => rows.map((row, at) => (at === 3 ? { ...row, name: "Other" } : row))));
    expect(draws.cells).toBe(0);
    await user.keyboard("{Control>}{End}{/Control}");
    expect(cell(9999, 199)).toHaveFocus();
    expect(document.activeElement?.closest("tr")).toHaveAttribute("aria-rowindex", "10001");
  });
});

describe("DataGrid's other states", () => {
  it("says what it has none of, and clears what hides them", async () => {
    const user = userEvent.setup();
    render(<Sheet empty="No products" />);
    act(() => table.setSearch("zebra"));
    expect(screen.getByText("Nothing matches")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(names()).toHaveLength(4);
    act(() => put(() => []));
    expect(screen.getByText("No products")).toBeVisible();
    expect(screen.getByRole("grid")).toHaveAttribute("aria-rowcount", "1");
  });

  it("shows grey bars for the first rows, an error above those that are there, and a way to try again", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const { rerender } = render(<Sheet start={[]} loading />);
    expect(document.querySelectorAll("[data-slot=data-grid-loading]")).toHaveLength(8);
    act(() => put(() => products));
    rerender(<Sheet loading />);
    expect(document.querySelectorAll("[data-slot=data-grid-loading]")).toHaveLength(0);
    rerender(<Sheet error="The server is asleep." onRetry={onRetry} />);
    expect(names()).toHaveLength(4);
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("says that nobody knows how many rows there are, when a server hasn't told", () => {
    const { unmount } = render(<Sheet options={{ mode: "server" }} />);
    expect(screen.getByRole("grid")).toHaveAttribute("aria-rowcount", "-1");
    unmount();
    render(<Sheet options={{ mode: "server", rowCount: 900 }} />);
    expect(screen.getByRole("grid")).toHaveAttribute("aria-rowcount", "901");
  });

  it("counts the rows of all pages, as the numbers at their start do", () => {
    const state = { pageSize: 3, page: 2 };
    const { unmount } = render(<Sheet rowNumbers state={state} />);
    expect(screen.getByRole("grid")).toHaveAttribute("aria-rowcount", "5");
    const last = cell(0, 0).closest("tr");
    expect(last).toHaveAttribute("aria-rowindex", "5");
    expect(last?.firstElementChild).toHaveTextContent("4");
    unmount();
    // A server may not know how many there are.
    render(<Sheet state={state} options={{ mode: "server" }} />);
    expect(screen.getByRole("grid")).toHaveAttribute("aria-rowcount", "-1");
  });

  it("warns once of an editor that nobody gave, and leaves its cells fixed", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Sheet cols={[{ id: "name", header: "Product", edit: "colour" }]} />);
    expect(cell(0, 0)).toHaveAttribute("aria-readonly", "true");
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.lastCall?.[0]).toContain('"colour"');
    warn.mockRestore();
  });
});

describe("DataGrid's handle and features", () => {
  it("goes to a cell, marks, writes and changes from outside, and says no to what isn't there", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    const { current } = grid;
    act(() => void current?.focus({ id: "ash", column: "stock" }));
    expect(cell(2, 2)).toHaveFocus();
    expect(current?.focus({ id: "gone", column: "stock" })).toBe(false);
    act(() =>
      current?.select({ from: { id: "ash", column: "note" }, to: { id: "elm", column: "stock" } }),
    );
    expect(marked()).toEqual(["1:2", "1:3", "2:2", "2:3"]);
    // Whoever marks from outside says so in words of their own.
    await new Promise((done) => setTimeout(done, 600));
    expect(said()).toBe("");
    act(() => void current?.edit({ id: "fir", column: "note" }));
    expect(field()).toHaveValue("Old price");
    await user.keyboard("{Escape}");
    let answer: unknown;
    act(() => {
      answer = current?.change([
        { id: "oak", column: "stock", value: 5 },
        { id: "elm", column: "stock", value: 1 },
        { id: "elm", column: "name", value: "Other" },
        { id: "gone", column: "stock", value: 5 },
        { id: "elm", column: "gone", value: 5 },
      ]);
    });
    // One is new, one is what it was, and three can't be changed.
    expect(answer).toEqual({
      changes: [{ id: "oak", column: "stock", value: 5, before: 4 }],
      skipped: 3,
    });
    expect(grid.current).toBe(current);
  });

  it("takes any answer that is no promise for done", async () => {
    const lists: GridChange[][] = [];
    render(<Sheet onCellsChange={(changes) => lists.push(changes) as unknown as undefined} />);
    act(() => void grid.current?.change([{ id: "oak", column: "stock", value: 5 }]));
    expect(lists).toHaveLength(1);
    expect(cell(0, 2)).not.toHaveAttribute("data-busy");
  });

  it("runs a feature's parts: once on the page, for its keys, and for each change", async () => {
    const user = userEvent.setup();
    const detach = vi.fn();
    const feature = {
      id: "test",
      attach: vi.fn(() => detach),
      onKeyDown: vi.fn(),
      onChange: vi.fn(),
      columns: (all) => [...all, { id: "extra", header: "Extra", value: () => "more" }],
      head: ({ id }) => (id === "price" ? <i>EUR</i> : null),
      headProps: () => ({ title: "Head" }),
      cellProps: (_, { column }) => ({ title: column.id }),
      cell: (_, { value }, content) => (value === "Two parts" ? <mark>{content}</mark> : content),
      corner: <i data-testid="corner" />,
      aside: <p>Beside</p>,
      gridProps: { "aria-describedby": "help" },
    } satisfies GridFeature<Product>;
    const { rerender, unmount } = render(<Sheet features={[feature]} />);
    expect(text(0, 4)).toBe("more");
    expect(cell(-1, 1)).toHaveTextContent("EUR");
    expect(cell(-1, 0)).toHaveAttribute("title", "Head");
    expect(cell(0, 1)).toHaveAttribute("title", "price");
    expect(cell(1, 3).querySelector("mark")).toHaveTextContent("Two parts");
    expect(screen.getByRole("grid")).toHaveAttribute("aria-describedby", "help");
    expect(screen.getByText("Beside")).toBeVisible();
    await user.click(cell(1, 1));
    expect(cell(1, 1)).toContainElement(screen.getByTestId("corner"));
    await user.keyboard("{Control>}z{/Control}");
    expect(feature.onKeyDown.mock.calls.some(([event]) => event.key === "z")).toBe(true);
    feature.onKeyDown.mockClear();
    await user.keyboard("{F2}{Control>}z{/Control}");
    expect(feature.onKeyDown).not.toHaveBeenCalled();
    await user.keyboard("{Escape}5{Enter}");
    expect(feature.onChange).toHaveBeenCalledWith(
      [{ id: "elm", column: "price", value: 5, before: 480.5 }],
      "edit",
      undefined,
    );
    // A new object with the same parts draws no cell again.
    draws.cells = 0;
    rerender(<Sheet features={[{ ...feature }]} />);
    expect(draws.cells).toBe(0);
    expect(feature.attach).toHaveBeenCalledTimes(1);
    expect(feature.attach).toHaveBeenCalledWith(grid.current);
    unmount();
    expect(detach).toHaveBeenCalledTimes(1);
  });

  it("tells what is wrong with a cell, by its value or because it wasn't saved", async () => {
    asked.mockImplementationOnce(() => Promise.reject(new Error("Closed.")));
    render(<Sheet />);
    const { current } = grid;
    const [oak] = products as [Product];
    const [, price] = columns as [DataColumn<Product>, DataColumn<Product>];
    expect(current?.problem(oak, price)).toBeUndefined();
    expect(current?.problem({ ...oak, price: "much" as never }, price)).toBe(
      "This is not a number",
    );
    await act(async () => void current?.change([{ id: "oak", column: "price", value: 1 }]));
    expect(current?.problem(oak, price)).toBe("Not saved. Closed.");
    // Of a value that isn't there yet it tells the same.
    expect(current?.problem(oak, price, "much")).toBe("This is not a number");
    expect(current?.problem(oak, price, 3)).toBeUndefined();
  });

  it("writes a cell as its editor does, and reads such a text again", () => {
    const { rerender } = render(<Sheet locale="de" />);
    const [, elm] = products as [Product, Product];
    const [name, price, , note] = columns;
    const { current } = grid;
    if (!current || !name || !price || !note) throw new Error("no grid");
    expect(current.write(elm, price)).toBe("480,5");
    expect(current.write(elm, price, 1200.25)).toBe("1200,25");
    expect(current.write(elm, price, null)).toBe("");
    expect(current.write(elm, name)).toBe("Elm table");
    expect(current.parse("1.200,25", price)).toBe(1200.25);
    expect(current.parse("much", price)).toBe("much");
    expect(current.parse("1.200,25", note)).toBe("1.200,25");
    expect([name, price].map((column) => current.canEdit(elm, column))).toEqual([false, true]);
    rerender(<Sheet locale="de" readOnly />);
    expect(current.canEdit(elm, price)).toBe(false);
  });

  it("writes and empties by what a cell holds where no editor says how", async () => {
    const user = userEvent.setup();
    const kinds = ["name", "price", "stock", "note"].map((id) => ({ id, header: id, edit: Bare }));
    const row = { id: "oak", name: "Oak", price: 1480.5, stock: true, note: null };
    render(
      <Sheet
        locale="de"
        start={[row as unknown as Product]}
        cols={[...kinds, { id: "fixed", header: "Fixed", value: () => 1e-7 }]}
      />,
    );
    const { write } = grid.current as DataGridHandle<Product>;
    const [first] = table.rows as [Product];
    expect(table.columns.map((column) => write(first, column))).toEqual([
      "Oak",
      "1480,5",
      text(0, 2),
      "",
      "1e-7",
    ]);
    goTo(0, 0);
    await user.keyboard("{Shift>}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{/Shift}{Delete}");
    // What is empty already is no change, and what is fixed stays.
    expect(asked.mock.lastCall?.[0].map(({ column, value }) => [column, value])).toEqual([
      ["name", ""],
      ["price", null],
      ["stock", false],
    ]);
  });

  it("leaves a cell alone that no longer holds what somebody thinks it does", () => {
    render(<Sheet />);
    let answer: unknown;
    act(() => {
      answer = grid.current?.change([
        { id: "oak", column: "stock", value: 7, before: 4 },
        { id: "elm", column: "stock", value: 7, before: 4 },
      ]);
    });
    expect(answer).toEqual({
      changes: [{ id: "oak", column: "stock", value: 7, before: 4 }],
      skipped: 1,
    });
    expect([text(0, 2), text(1, 2)]).toEqual(["7", "1"]);
  });

  it("says what a feature says of a cell, the worst of several first", () => {
    render(<Sheet />);
    act(() => {
      grid.current?.mark("a", [
        { id: "oak", column: "stock", text: "Counted by Mia.", tone: "info" },
      ]);
      grid.current?.mark("b", [{ id: "oak", column: "stock", text: "Low.", tone: "warning" }]);
    });
    expect(cell(0, 2)).toHaveAttribute("data-tone", "warning");
    expect(cell(0, 2)).toHaveAccessibleDescription("Counted by Mia. Low.");
    act(() => grid.current?.mark("b", []));
    expect(cell(0, 2)).toHaveAttribute("data-tone", "info");
    act(() => {
      grid.current?.mark("a", [
        { id: "oak", column: "price", text: "Too dear.", tone: "error" },
        { id: "oak", column: "stock", text: "Too few.", busy: true },
      ]);
      grid.current?.mark("b", [
        { id: "oak", column: "price", text: "Seen.", tone: "info" },
        { id: "oak", column: "stock", text: "Low." },
      ]);
    });
    expect(cell(0, 1)).toHaveAttribute("data-tone", "error");
    expect(cell(0, 1)).toHaveAccessibleDescription("Too dear. Seen.");
    expect(cell(0, 2)).toHaveAttribute("data-busy");
    expect(cell(0, 2)).toHaveAccessibleDescription("Too few. Low.");
  });

  it.each([
    [["home"], ["home"], true],
    [["home"], ["garden"], false],
    [undefined, null, true],
    [null, "", false],
    [1, "1", false],
    [["1"], "1", false],
  ])("takes %j and %j for the same value: %s", (one, other, isSame) => {
    expect(isSameValue(one, other)).toBe(isSame);
    expect(isSameValue(other, one)).toBe(isSame);
  });
});
