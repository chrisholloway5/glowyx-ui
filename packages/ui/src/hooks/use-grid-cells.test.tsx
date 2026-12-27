import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ReactNode, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  type CellPosition,
  type CellRange,
  type UseGridCellsOptions,
  type UseGridCellsReturn,
  useGridCells,
} from "./use-grid-cells.js";

// Dragging, scrolling and what stands under a pointer are tested in browsers: e2e/items/use-grid-cells.spec.ts.

interface GridProps extends Partial<UseGridCellsOptions> {
  children?: ((cell: CellPosition) => ReactNode) | undefined;
  /** Which rows are drawn. Default: all. */
  drawn?: readonly number[] | undefined;
  dir?: "rtl" | undefined;
}

let grid: UseGridCellsReturn;

function Grid({ children, drawn, dir, ...options }: GridProps) {
  const { rowCount = 4, columnCount = 3, headerRow } = options;
  grid = useGridCells({ rowCount, columnCount, ...options });
  const columns = Array.from({ length: columnCount }, (_, column) => column);
  const rows = drawn ?? Array.from({ length: rowCount }, (_, row) => row);
  return (
    <>
      <button type="button">Before</button>
      <table {...grid.gridProps} aria-label="Stock" style={{ direction: dir }}>
        {headerRow && (
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column} {...grid.cellProps({ row: -1, column })}>
                  h{column}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map((row) => (
            <tr key={row}>
              {columns.map((column) => (
                <td key={column} {...grid.cellProps({ row, column })} style={{ direction: dir }}>
                  {children ? children({ row, column }) : `${row}${column}`}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button">After</button>
    </>
  );
}

function Sorted() {
  const [rows, setRows] = useState(["a", "b", "c"]);
  const { gridProps, cellProps } = useGridCells({ rowCount: 3, columnCount: 1 });
  return (
    <>
      <button type="button" onClick={() => setRows(["c", "b", "a"])}>
        Sort
      </button>
      <table {...gridProps}>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row}>
              <td {...cellProps({ row: index, column: 0 })}>{row}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

let show: (what: string) => void;

function Later() {
  const [what, setWhat] = useState("nothing");
  show = setWhat;
  if (what === "nothing") return "empty";
  return (
    <button type="button" disabled={what === "disabled"}>
      Late
    </button>
  );
}

function Inner() {
  const inner = useGridCells({ rowCount: 1, columnCount: 2 });
  return (
    <div {...inner.gridProps} data-testid="inner">
      <span {...inner.cellProps({ row: 0, column: 0 })}>i0</span>
      <span {...inner.cellProps({ row: 0, column: 1 })}>i1</span>
    </div>
  );
}

function Sheet() {
  const [edited, setEdited] = useState<CellPosition | null>(null);
  return (
    <Grid onEdit={setEdited}>
      {({ row, column }) =>
        edited?.row === row && edited.column === column ? (
          <input
            aria-label="Edit"
            // biome-ignore lint/a11y/noAutofocus: somebody asked for it
            autoFocus
            onKeyDown={({ key }) => {
              if (key === "F4" || key === "Enter") setEdited(null);
              if (key === "Enter") grid.focus({ row: row + 1, column });
            }}
          />
        ) : (
          `${row}${column}`
        )
      }
    </Grid>
  );
}

/** A gridcell to browsers: Testing Library doesn't look at the table's role. */
const cell = (name: string) => screen.getByRole("cell", { name });
const marked = () =>
  screen
    .getAllByRole("cell")
    .filter((each) => each.getAttribute("aria-selected") === "true")
    .map(({ textContent }) => textContent);
/** What Tab can stop at inside the grid. */
const stops = () =>
  [...screen.getByRole("grid").querySelectorAll<HTMLElement>("*")].filter(
    (element) => element.tabIndex >= 0,
  );
/** Changes of the page are told a moment later. */
const told = () => act(async () => {});

describe("useGridCells", () => {
  it("is one Tab stop, wherever somebody is", async () => {
    const user = userEvent.setup();
    render(<Grid />, { wrapper: StrictMode });
    expect(stops()).toEqual([cell("00")]);
    await user.tab();
    await user.tab();
    expect(cell("00")).toHaveFocus();
    await user.keyboard("{ArrowDown}{ArrowRight}");
    expect(cell("11")).toHaveFocus();
    expect(cell("11")).toHaveAttribute("data-active", "");
    expect(stops()).toEqual([cell("11")]);
    await user.tab();
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
    await user.tab({ shift: true });
    expect(cell("11")).toHaveFocus();
    await user.click(cell("20"));
    expect(stops()).toEqual([cell("20")]);
  });

  it("goes with the keys of a grid, and stays at its edges", async () => {
    const user = userEvent.setup();
    render(<Grid rowCount={12} pageRows={5} />);
    act(() => cell("00").focus());
    for (const [keys, name] of [
      ["{ArrowUp}{ArrowLeft}", "00"],
      ["{End}", "02"],
      ["{ArrowRight}", "02"],
      ["{PageDown}", "52"],
      ["{Home}", "50"],
      ["{PageUp}{PageUp}", "00"],
      ["{Control>}{End}{/Control}", "112"],
      ["{PageDown}{ArrowDown}", "112"],
      ["{Control>}{Home}{/Control}", "00"],
      ["{Meta>}{End}{/Meta}", "112"],
      ["{Control>}{ArrowLeft}{ArrowUp}{/Control}", "00"],
      ["{ArrowDown}{Control>}{ArrowRight}{/Control}", "12"],
      ["{Meta>}{ArrowDown}{/Meta}", "112"],
      // This belongs to the browser.
      ["{Alt>}{ArrowLeft}{/Alt}", "112"],
    ] as const) {
      await user.keyboard(keys);
      expect(cell(name), keys).toHaveFocus();
    }
  });

  it("mirrors the arrows from right to left", async () => {
    const user = userEvent.setup();
    render(<Grid dir="rtl" />);
    act(() => cell("00").focus());
    await user.keyboard("{ArrowLeft}{ArrowLeft}{ArrowRight}");
    expect(cell("01")).toHaveFocus();
    await user.keyboard("{Control>}{ArrowLeft}{/Control}");
    expect(cell("02")).toHaveFocus();
    await user.keyboard("{Control>}{ArrowRight}{/Control}");
    expect(cell("00")).toHaveFocus();
  });

  it("reaches the header with Up from the first row alone", async () => {
    const user = userEvent.setup();
    render(<Grid headerRow selection="range" />);
    act(() => cell("21").focus());
    await user.keyboard("{PageUp}");
    expect(cell("01")).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("columnheader", { name: "h1" })).toHaveFocus();
    expect(grid.active).toEqual({ row: -1, column: 1 });
    // It isn't marked, and doesn't say that it could be.
    expect(grid.range).toBeNull();
    expect(screen.getByRole("columnheader", { name: "h1" })).not.toHaveAttribute("aria-selected");
    await user.keyboard("{Control>}{ArrowUp}{/Control}");
    expect(grid.active).toEqual({ row: -1, column: 1 });
    await user.keyboard("{ArrowDown}");
    expect(cell("01")).toHaveFocus();
    await user.keyboard("{Control>}{ArrowDown}{ArrowUp}{/Control}");
    expect(cell("01")).toHaveFocus();
  });

  it("stays in the grid when the row with the focus goes", async () => {
    const { rerender } = render(<Grid />);
    act(() => cell("32").focus());
    rerender(<Grid rowCount={2} />);
    expect(grid.active).toEqual({ row: 1, column: 2 });
    expect(cell("12")).toHaveFocus();
    expect(stops()).toEqual([cell("12")]);
  });

  it("finds its place again when rows that had gone come back", () => {
    const { rerender } = render(<Grid defaultActive={{ row: 3, column: 2 }} />);
    rerender(<Grid rowCount={0} />);
    expect(grid.active).toBeNull();
    rerender(<Grid rowCount={0} headerRow />);
    expect(stops()).toEqual([screen.getByRole("columnheader", { name: "h2" })]);
    rerender(<Grid />);
    expect(stops()).toEqual([cell("32")]);
  });

  it("stays at its place when the rows are sorted", () => {
    render(<Sorted />);
    act(() => cell("a").focus());
    fireEvent.click(screen.getByRole("button"));
    expect(cell("c")).toHaveFocus();
  });

  it("lets its owner decide", async () => {
    const user = userEvent.setup();
    const onActiveChange = vi.fn();
    const props = { active: { row: 0, column: 0 }, onActiveChange };
    const { rerender } = render(<Grid {...props} />);
    act(() => cell("00").focus());
    await user.keyboard("{ArrowDown}");
    expect(onActiveChange.mock.calls).toEqual([[{ row: 1, column: 0 }]]);
    expect(cell("00")).toHaveFocus();
    rerender(<Grid {...props} active={{ row: 2, column: 2 }} />);
    expect(cell("22")).toHaveFocus();
  });

  it("renders on a server with one stop", () => {
    const html = renderToString(<Grid defaultActive={{ row: 1, column: 1 }} selection="cell" />);
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
    expect(html).toContain(
      'tabindex="0" aria-selected="false" data-active="" data-grid-cell="1:1"',
    );
  });
});

describe("rows that aren't drawn", () => {
  it("reveals a cell before it takes the focus", async () => {
    const user = userEvent.setup();
    const onReveal = vi.fn();
    const props = { rowCount: 100, onReveal };
    const { rerender } = render(<Grid {...props} drawn={[0, 1]} />);
    act(() => cell("10").focus());
    await user.keyboard("{PageDown}");
    expect(onReveal.mock.lastCall).toEqual([{ row: 11, column: 0 }]);
    // Meanwhile the row that had the focus is kept, as useVirtualRows does.
    expect(cell("10")).toHaveFocus();
    rerender(<Grid {...props} drawn={[1, 10, 11]} />);
    expect(cell("110")).toHaveFocus();
  });

  it("keeps a way in for Tab while the active cell isn't there", () => {
    const { rerender } = render(<Grid rowCount={100} drawn={[50, 51]} />);
    expect(stops()).toEqual([cell("500")]);
    rerender(<Grid rowCount={100} drawn={[0, 50]} />);
    expect(stops()).toEqual([cell("00")]);
  });
});

describe("marking", () => {
  it("grows a range with Shift, and clears it with Escape", async () => {
    const user = userEvent.setup();
    const onRangeChange = vi.fn();
    const onKeyDown = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: a dialog, say, that Escape closes
      <div onKeyDown={onKeyDown}>
        <Grid selection="range" onRangeChange={onRangeChange} />
      </div>,
    );
    act(() => cell("11").focus());
    expect(marked()).toEqual([]);
    expect(cell("11")).toHaveAttribute("aria-selected", "false");
    await user.keyboard("{Shift>}{ArrowDown}{ArrowLeft}{/Shift}");
    expect(marked()).toEqual(["10", "11", "20", "21"]);
    expect(cell("20")).toHaveFocus();
    // Back over where it began.
    await user.keyboard("{Shift>}{ArrowRight}{ArrowRight}{/Shift}");
    expect(marked()).toEqual(["11", "12", "21", "22"]);
    expect(onRangeChange.mock.lastCall).toEqual([
      { start: { row: 1, column: 1 }, end: { row: 2, column: 2 } } satisfies CellRange,
    ]);
    await user.keyboard("{Escape}");
    expect(marked()).toEqual([]);
    expect(onKeyDown.mock.calls.filter(([event]) => event.key === "Escape")).toEqual([]);
    // With nothing marked it is for what is round the grid.
    await user.keyboard("{Escape}");
    expect(onKeyDown.mock.calls.filter(([event]) => event.key === "Escape")).toHaveLength(1);
    await user.keyboard("{ArrowUp}");
    expect(marked()).toEqual(["12"]);
  });

  it("marks a row, a column and all", async () => {
    const user = userEvent.setup();
    render(<Grid rowCount={3} selection="range" />);
    act(() => cell("11").focus());
    await user.keyboard("{Shift>} {/Shift}");
    expect(marked()).toEqual(["10", "11", "12"]);
    // The row stays whole while it grows.
    await user.keyboard("{Shift>}{ArrowDown}{/Shift}");
    expect(marked()).toEqual(["10", "11", "12", "20", "21", "22"]);
    await user.keyboard("{Control>} {/Control}");
    expect(marked()).toEqual(["01", "11", "21"]);
    await user.keyboard("{Control>}a{/Control}");
    expect(marked()).toHaveLength(9);
    await user.keyboard("{ArrowUp}{ArrowDown}");
    // On a keyboard with other letters the place of the key counts.
    fireEvent.keyDown(cell("21"), { key: "ф", code: "KeyA", ctrlKey: true });
    expect(marked()).toHaveLength(9);
    // From where somebody is to the end.
    await user.keyboard("{ArrowUp}{Control>}{Shift>}{ArrowRight}{ArrowDown}{/Shift}{/Control}");
    expect(marked()).toEqual(["11", "12", "21", "22"]);
    act(() => grid.clear());
    expect(marked()).toEqual([]);
  });

  it("marks by a press, and up to one with Shift", async () => {
    const user = userEvent.setup();
    render(<Grid selection="range" />);
    await user.click(cell("11"));
    await user.keyboard("{Shift>}");
    await user.click(cell("22"));
    await user.click(cell("00"));
    await user.keyboard("{/Shift}");
    expect(marked()).toEqual(["00", "01", "10", "11"]);
    // The other button opens a menu for what is marked.
    await user.pointer({ keys: "[MouseRight]", target: cell("10") });
    expect(marked()).toHaveLength(4);
    await user.pointer({ keys: "[MouseRight]", target: cell("32") });
    expect(marked()).toEqual(["32"]);
  });

  it("marks one cell only with cell, and none with none", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Grid selection="cell" />);
    await user.click(cell("11"));
    await user.keyboard("{Shift>}{ArrowDown}{/Shift}");
    expect(marked()).toEqual(["21"]);
    expect(screen.getByRole("grid")).not.toHaveAttribute("aria-multiselectable");
    rerender(<Grid selection="range" />);
    expect(screen.getByRole("grid")).toHaveAttribute("aria-multiselectable", "true");
    rerender(<Grid />);
    expect(cell("21")).not.toHaveAttribute("aria-selected");
  });

  it("cuts a range that rows have left", () => {
    const range = { start: { row: 1, column: 0 }, end: { row: 3, column: 0 } };
    const { rerender } = render(<Grid selection="range" range={range} />);
    rerender(<Grid selection="range" range={range} rowCount={2} />);
    expect(marked()).toEqual(["10"]);
    rerender(<Grid selection="range" range={range} rowCount={1} />);
    expect(grid.range).toBeNull();
  });
});

describe("controls in cells", () => {
  const controls = ({ row, column }: CellPosition) => {
    const id = `${row}${column}`;
    if (column === 0) return <button type="button">Open {id}</button>;
    if (column === 1) return <input aria-label={`Field ${id}`} defaultValue="abc" />;
    return (
      <>
        <button type="button">Edit {id}</button>
        <button type="button">Delete {id}</button>
      </>
    );
  };
  const button = (name: string) => screen.getByRole("button", { name });
  const field = (name: string) => screen.getByRole("textbox", { name });
  const cellAround = (element: HTMLElement) => element.closest("td") as HTMLElement;

  it("gives the focus of a cell to its one control", async () => {
    const user = userEvent.setup();
    render(<Grid>{controls}</Grid>);
    expect(stops()).toEqual([button("Open 00")]);
    await user.tab();
    await user.tab();
    expect(button("Open 00")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(button("Open 10")).toHaveFocus();
    expect(stops()).toEqual([button("Open 10")]);
    // Back out, and not to the cell, which would give the focus back at once.
    await user.tab({ shift: true });
    expect(button("Before")).toHaveFocus();
  });

  it("goes into a cell with several, and comes back with Escape", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: it only counts
      // biome-ignore lint/a11y/useKeyWithClickEvents: it only counts
      <div onClick={onClick}>
        <Grid defaultActive={{ row: 0, column: 2 }}>{controls}</Grid>
      </div>,
    );
    const around = cellAround(button("Edit 02"));
    expect(stops()).toEqual([around]);
    act(() => around.focus());
    await user.keyboard("{Enter}");
    expect(button("Edit 02")).toHaveFocus();
    // The key that went in presses nothing.
    expect(onClick).not.toHaveBeenCalled();
    await user.tab();
    expect(button("Delete 02")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(button("Delete 02")).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(around).toHaveFocus();
    expect(stops()).toEqual([around]);
    await user.keyboard("{F2}{Tab}{Tab}");
    expect(button("After")).toHaveFocus();
    expect(stops()).toEqual([around]);
  });

  it("leaves the keys of a field to the field", async () => {
    const user = userEvent.setup();
    render(
      <Grid selection="range" onEdit={vi.fn()}>
        {controls}
      </Grid>,
    );
    act(() => button("Open 00").focus());
    await user.keyboard("{ArrowRight}");
    const around = cellAround(field("Field 01"));
    // It would swallow the arrows, so nobody lands in it on the way.
    expect(around).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(field("Field 01")).toHaveFocus();
    await user.keyboard("{Home}x{ArrowRight}{ArrowDown}{End}y");
    expect(field("Field 01")).toHaveFocus();
    expect(field("Field 01")).toHaveValue("xabcy");
    await user.keyboard("{Escape}{ArrowRight}");
    expect(cellAround(button("Edit 02"))).toHaveFocus();
  });

  it("finds a control that comes, goes or is disabled later", async () => {
    render(
      <Grid>{({ row, column }) => (row + column === 0 ? <Later /> : `${row}${column}`)}</Grid>,
    );
    act(() => cell("empty").focus());
    act(() => show("button"));
    await told();
    expect(stops()).toEqual([button("Late")]);
    act(() => cell("10").focus());
    expect(stops()).toEqual([cell("10")]);
    act(() => cell("Late").focus());
    expect(button("Late")).toHaveFocus();
    act(() => show("disabled"));
    await told();
    expect(stops()).toEqual([cell("Late")]);
    expect(cell("Late")).toHaveFocus();
  });

  it("leaves a grid inside a cell alone", async () => {
    const user = userEvent.setup();
    render(<Grid columnCount={1}>{({ row }) => (row === 0 ? <Inner /> : `${row}`)}</Grid>);
    act(() => screen.getByText("i0").focus());
    await user.keyboard("{ArrowRight}{ArrowDown}");
    expect(screen.getByText("i1")).toHaveFocus();
  });
});

describe("editing", () => {
  it("asks for an edit by a key or a letter", async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    render(<Grid headerRow onEdit={onEdit} />);
    act(() => cell("11").focus());
    await user.keyboard("{Enter}{F2}é {Control>}c{/Control}");
    const at = { row: 1, column: 1 };
    expect(onEdit.mock.calls).toEqual([[at], [at], [at, "é"]]);
    act(() => screen.getByRole("columnheader", { name: "h0" }).focus());
    await user.keyboard("{Enter}x");
    expect(onEdit).toHaveBeenCalledTimes(3);
  });

  it("has the focus again when the field goes", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    act(() => cell("11").focus());
    await user.keyboard("{Enter}");
    expect(screen.getByRole("textbox")).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(cell("21")).toHaveFocus();
    await user.keyboard("{F2}");
    expect(screen.getByRole("textbox")).toHaveFocus();
    await user.keyboard("{F4}");
    expect(cell("21")).toHaveFocus();
  });
});
