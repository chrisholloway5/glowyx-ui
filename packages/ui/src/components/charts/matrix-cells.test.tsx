import { render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { noValueFill } from "../../lib/chart-color-scale.js";
import {
  cellUnder,
  type MatrixCell,
  MatrixCells,
  type MatrixCellsProps,
  type MatrixName,
} from "./matrix-cells.js";

const names = (count: number, word: string): MatrixName[] =>
  Array.from({ length: count }, (_, i) => ({ id: `${word}-${i}`, label: `${word} ${i}` }));

const cellOf = (row: number, column: number): MatrixCell => ({
  fill: `var(--step-${(row + column) % 3})`,
  onFill: "white",
  text: `${row}${column}`,
});

const draw = (props: Partial<MatrixCellsProps> = {}) => (
  <MatrixCells
    slot="heat"
    rows={names(2, "row")}
    columns={names(3, "column")}
    cellAt={cellOf}
    {...props}
  />
);

const all = (slot: string) => [
  ...document.querySelectorAll<HTMLElement>(`[data-slot=heat-${slot}]`),
];
const matrix = () => all("matrix")[0] as HTMLElement;
const areas = (slot: string) => all(slot).map(({ style }) => style.gridArea);

afterEach(() => vi.restoreAllMocks());

describe("MatrixCells", () => {
  it("draws a cell for each place, beside the names of its row and column", () => {
    render(draw());
    expect(all("cell").map(({ textContent }) => textContent)).toEqual([
      ..."00 01 02 10 11 12".split(" "),
    ]);
    expect(areas("cell")).toEqual(["2 / 2", "2 / 3", "2 / 4", "3 / 2", "3 / 3", "3 / 4"]);
    expect(all("row-name").map(({ textContent }) => textContent)).toEqual(["row 0", "row 1"]);
    expect(all("column-name")).toHaveLength(3);
    expect(all("cell")[1]?.style.background).toBe("var(--step-1)");
  });

  it("is hidden from screen readers and is no stop of Tab", () => {
    render(draw());
    expect(matrix()).toHaveAttribute("aria-hidden", "true");
    expect(matrix()).toHaveAttribute("tabindex", "-1");
  });

  it("tells a missing value from an empty place", () => {
    const cellAt = (row: number, column: number) =>
      column === 0 ? null : column === 1 ? { missing: true } : cellOf(row, column);
    render(draw({ cellAt }));
    expect(areas("cell")).toEqual(["2 / 3", "2 / 4", "3 / 3", "3 / 4"]);
    const [missing, there] = all("cell");
    expect(missing).toHaveAttribute("data-missing");
    for (const name of noValueFill.split(" ")) expect(missing).toHaveClass(name);
    expect(there).not.toHaveAttribute("data-missing");
  });

  it("writes values by the room there is, always, or only in forced colours", () => {
    const { rerender } = render(draw());
    const text = () => all("value")[0]?.className ?? "";
    expect(text()).toContain("hidden @min-[1.25rem]:block forced-colors:block");
    rerender(draw({ cellAt: () => ({ text: "1,234" }) }));
    expect(text()).toContain("@min-[2.75rem]:block");
    rerender(draw({ showValues: "always" }));
    expect(text()).not.toContain("hidden");
    rerender(draw({ mark: "number" }));
    expect(text()).not.toContain("hidden");
    expect(all("cell")[0]?.style.background).toBe("");
    rerender(draw({ showValues: "never" }));
    expect(text()).toContain("hidden forced-colors:block");
    expect(text()).not.toContain("@min");
  });

  it("makes cells wide enough for values that are always written", () => {
    render(draw({ showValues: "always", cellAt: () => ({ text: "1,234,567" }) }));
    expect(matrix().style.getPropertyValue("--glowyx-matrix-cells-cell")).toBe(
      "max(24px, 4.58rem)",
    );
  });

  it("draws circles by their size", () => {
    const cellAt = (_: number, column: number) => ({ fill: "red", size: (column + 1) / 4 });
    render(draw({ mark: "circle", cellAt }));
    const shares = all("circle").map(({ style }) => /0\.\d+/.exec(style.width)?.[0]);
    expect(shares).toEqual(["0.25", "0.5", "0.75", "0.25", "0.5", "0.75"]);
  });

  it("draws one half, with the names on the diagonal", () => {
    const { rerender } = render(
      draw({ rows: names(3, "a"), columns: names(3, "a"), part: "lower" }),
    );
    expect(areas("cell")).toEqual(["1 / 1", "2 / 1", "2 / 2", "3 / 1", "3 / 2", "3 / 3"]);
    expect(all("column-name")).toEqual([]);
    // Behind the diagonal, which has cells of its own here.
    expect(all("row-name").map(({ style }) => style.gridColumn)).toEqual([
      "2 / -1",
      "3 / -1",
      "4 / -1",
    ]);
    const cellAt = (row: number, column: number) => (row === column ? null : cellOf(row, column));
    rerender(draw({ rows: names(3, "a"), columns: names(3, "a"), part: "upper", cellAt }));
    expect(areas("cell")).toEqual(["1 / 3", "1 / 4", "2 / 4"]);
    expect(all("row-name").map(({ style }) => style.gridColumn)).toEqual([
      "1 / 3",
      "1 / 4",
      "1 / 5",
    ]);
  });

  it("outlines the active cell and lights up its two names", () => {
    render(draw({ active: { row: 1, column: 2 }, picked: { row: 0, column: 0 } }));
    expect(areas("active")).toEqual(["3 / 4"]);
    expect(areas("picked")).toEqual(["2 / 2"]);
    const lit = [...all("row-name"), ...all("column-name")].filter((name) =>
      name.hasAttribute("data-active"),
    );
    expect(lit.map(({ textContent }) => textContent)).toEqual(["row 1", "column 2"]);
  });

  it("doesn't draw the cells again when only the cursor moves", () => {
    const cellAt = vi.fn(cellOf);
    const [rows, columns] = [names(2, "row"), names(3, "column")];
    const { rerender } = render(draw({ rows, columns, cellAt }));
    const calls = cellAt.mock.calls.length;
    rerender(draw({ rows, columns, cellAt, active: { row: 0, column: 1 } }));
    expect(cellAt.mock.calls.length).toBe(calls);
  });

  it("adds sums as bars with their numbers", () => {
    render(
      draw({
        totals: {
          label: "Total",
          rows: [
            { text: "30", share: 1 },
            { text: "15", share: 0.5 },
          ],
          columns: [{ text: "45", share: 2 }],
        },
      }),
    );
    expect(all("total-name").map(({ textContent }) => textContent)).toEqual(["Total", "Total"]);
    expect(all("total").map(({ textContent }) => textContent)).toEqual(["30", "15", "45"]);
    const [first, second, below] = all("total-bar");
    expect([first?.style.width, second?.style.width, below?.style.height]).toEqual([
      "100%",
      "50%",
      "100%",
    ]);
  });

  it("draws up to 3,000 cells as elements, and one more as a shape for each colour", () => {
    const cellAt = (row: number, column: number) =>
      row === 0 && column === 0 ? { missing: true } : row === 1 ? null : cellOf(row, column);
    const { rerender } = render(
      draw({ rows: names(3, "row"), columns: names(1000, "column"), cellAt }),
    );
    expect(all("cell")).toHaveLength(2000);
    expect(all("shapes")).toEqual([]);
    rerender(draw({ rows: names(3, "row"), columns: names(1001, "column"), cellAt }));
    expect(all("cell")).toEqual([]);
    expect(all("shape")).toHaveLength(3);
    expect(all("hatching")).toHaveLength(1);
    expect(all("shapes")[0]).toHaveAttribute("viewBox", "0 0 1001 3");
    // The names are the same as with cells.
    expect(all("column-name")).toHaveLength(1001);
  });

  it("draws nothing without rows or without columns", () => {
    const { container, rerender } = render(draw({ rows: [] }));
    expect(container).toBeEmptyDOMElement();
    rerender(draw({ columns: [] }));
    expect(container).toBeEmptyDOMElement();
  });

  it("marks every part, and renders on a server", () => {
    render(
      draw({
        groups: [{ label: "All", span: 3 }],
        active: { row: 0, column: 0 },
        totals: { label: "Total", rows: [{ text: "1", share: 1 }] },
      }),
    );
    for (const element of document.querySelectorAll("[class]")) {
      expect(element).toHaveAttribute("data-slot");
    }
    expect(renderToString(draw())).toContain("column 2");
  });
});

describe("cellUnder", () => {
  /** Two rows of 40 and 20 pixels, with a gap of 2, and three columns over 90 pixels, 100 pixels into the plot. */
  function plot(dir: "ltr" | "rtl" = "ltr", props: Partial<MatrixCellsProps> = {}) {
    const { container } = render(<div style={{ direction: dir }}>{draw(props)}</div>);
    const at = (element: Element, x: number, y: number, width: number, height: number) =>
      vi.spyOn(element, "getBoundingClientRect").mockReturnValue(new DOMRect(x, y, width, height));
    at(container, 10, 10, 300, 100);
    const [first, second] = all("row");
    if (first) at(first, 110, 30, 90, 40);
    if (second) at(second, 110, 72, 90, 20);
    const under = (x: number, y: number, element: Element | null | undefined = all("cell")[0]) =>
      cellUnder({ x, y, element: () => element ?? null }, container);
    return { under };
  }

  it("finds the place, also in rows of different heights and in the gaps", () => {
    const { under } = plot();
    expect(under(105, 25)).toEqual({ row: 0, column: 0 });
    expect(under(135, 59)).toEqual({ row: 0, column: 1 });
    expect(under(189, 61)).toEqual({ row: 1, column: 2 });
    expect(under(190, 81)).toEqual({ row: 1, column: 2 });
  });

  it("finds none over the names, beside the cells and outside of the matrix", () => {
    const { under } = plot();
    expect(under(105, 25, all("row-name")[0])).toBeNull();
    expect(under(105, 25, all("column-name")[0])).toBeNull();
    expect(under(80, 25)).toBeNull();
    expect(under(220, 25)).toBeNull();
    expect(under(105, 25, document.body)).toBeNull();
    expect(under(105, 25, null)).toBeNull();
  });

  it("counts from the right in a right-to-left page", () => {
    expect(plot("rtl").under(105, 25)).toEqual({ row: 0, column: 2 });
  });

  it("finds none in the half that isn't drawn", () => {
    const { under } = plot("ltr", { part: "lower" });
    expect(under(105, 25)).toEqual({ row: 0, column: 0 });
    expect(under(135, 25)).toBeNull();
    expect(under(135, 70)).toEqual({ row: 1, column: 1 });
  });
});
