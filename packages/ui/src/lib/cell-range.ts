import type { CellPosition, CellRange } from "../hooks/use-grid-cells.js";

/** The rectangle between any two corners. */
export const rangeBetween = (a: CellPosition, b: CellPosition): CellRange => ({
  start: { row: Math.min(a.row, b.row), column: Math.min(a.column, b.column) },
  end: { row: Math.max(a.row, b.row), column: Math.max(a.column, b.column) },
});
