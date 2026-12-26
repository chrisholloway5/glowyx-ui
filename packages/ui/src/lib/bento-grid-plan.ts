/**
 * Where the tiles of a BentoGrid come to lie, and how they close up to a full rectangle. It is worked out
 * as the browser does it, so a server can already write the sizes at which no hole is left.
 * Kept free of "use client" so server components can call it.
 */

/** How many columns and rows a tile takes. */
export interface BentoSpan {
  columns: number;
  rows: number;
}

interface Box extends BentoSpan {
  row: number;
  column: number;
}

/** A cell that nothing has taken yet. */
const FREE = "";
/** A cell of a drawn plan that stays empty on purpose, as in CSS. */
const EMPTY = ".";

type Cells = string[][];

const boxIs = (
  cells: Cells,
  { row, column, columns, rows }: Box,
  test: (cell: string) => boolean,
): boolean => {
  for (let y = row; y < row + rows; y++) {
    // Below the last row all is free.
    for (let x = column; x < column + columns; x++) if (!test(cells[y]?.[x] ?? FREE)) return false;
  }
  return true;
};

const isFree = (cells: Cells, box: Box) => boxIs(cells, box, (cell) => cell === FREE);

function take(cells: Cells, { row, column, columns, rows }: Box, name: string, width: number) {
  for (let y = row; y < row + rows; y++) {
    cells[y] ??= Array<string>(width).fill(FREE);
    cells[y]?.fill(name, column, column + columns);
  }
}

/** The strip of cells next to a box, at one of its sides. */
const beside: Record<"right" | "below" | "left" | "above", (box: Box) => Box> = {
  right: (box) => ({ ...box, column: box.column + box.columns, columns: 1 }),
  below: (box) => ({ ...box, row: box.row + box.rows, rows: 1 }),
  left: (box) => ({ ...box, column: box.column - 1, columns: 1 }),
  above: (box) => ({ ...box, row: box.row - 1, rows: 1 }),
};

/** Makes a box larger at one side, for as long as there are free cells along all of it. */
function grow(cells: Cells, box: Box, side: keyof typeof beside, name: string): Box {
  const width = cells[0]?.length ?? 0;
  let grown = box;
  for (;;) {
    const strip = beside[side](grown);
    const isInside =
      strip.column >= 0 && strip.column < width && strip.row >= 0 && strip.row < cells.length;
    if (!isInside || !isFree(cells, strip)) return grown;
    take(cells, strip, name, width);
    const isAcross = side === "right" || side === "left";
    grown = {
      row: Math.min(grown.row, strip.row),
      column: Math.min(grown.column, strip.column),
      columns: grown.columns + (isAcross ? 1 : 0),
      rows: grown.rows + (isAcross ? 0 : 1),
    };
  }
}

export interface BentoPlan {
  /** What each tile takes, in their order, the room that was left beside and below it included. */
  spans: BentoSpan[];
  /** The first cell that is empty all the same, and the tile that didn't fit there. All count from 0. */
  hole?: { row: number; column: number; tile: number | undefined } | undefined;
}

/**
 * Lays tiles of these sizes in so many columns, one after the other, and gives the room that is left to
 * the tiles beside it: first along the row, then downwards. Their order stays as it is. A tile that is
 * wider than the grid is as wide as the grid. With `fill` false the sizes stay, and so do the holes.
 */
export function planTiles(
  sizes: readonly BentoSpan[],
  columns: number,
  { fill = true }: { fill?: boolean | undefined } = {},
): BentoPlan {
  const cells: Cells = [];
  let [row, column] = [0, 0];
  let boxes = sizes.map((size, tile) => {
    const box = { columns: Math.min(size.columns, columns), rows: size.rows };
    // As in CSS, a tile never goes back to a place that an earlier one has passed over.
    for (;;) {
      if (column + box.columns > columns) [row, column] = [row + 1, 0];
      else if (isFree(cells, { ...box, row, column })) break;
      else column++;
    }
    const placed: Box = { ...box, row, column };
    take(cells, placed, String(tile), columns);
    return placed;
  });
  if (fill) {
    boxes = boxes.map((box, tile) => grow(cells, box, "right", String(tile)));
    boxes = boxes.map((box, tile) => grow(cells, box, "below", String(tile)));
  }
  const spans = boxes.map(({ columns, rows }) => ({ columns, rows }));
  const holeRow = cells.findIndex((line) => line.includes(FREE));
  if (holeRow < 0) return { spans };
  const holeColumn = cells[holeRow]?.indexOf(FREE) ?? 0;
  const next = boxes.findIndex(
    (box) => box.row > holeRow || (box.row === holeRow && box.column > holeColumn),
  );
  return {
    spans,
    hole: { row: holeRow, column: holeColumn, tile: next < 0 ? undefined : next },
  };
}

/** The box around all cells with this name. */
function boxOf(cells: Cells, name: string): Box {
  const rows = cells.flatMap((line, y) => (line.includes(name) ? [y] : []));
  const lines = rows.map((y) => cells[y] ?? []);
  const left = Math.min(...lines.map((line) => line.indexOf(name)));
  const right = Math.max(...lines.map((line) => line.lastIndexOf(name)));
  const [top = 0, bottom = 0] = [rows[0], rows.at(-1)];
  return { row: top, column: left, columns: right - left + 1, rows: bottom - top + 1 };
}

const namesIn = (cells: Cells) =>
  [...new Set(cells.flat())].filter((name) => name !== EMPTY && name !== FREE);

/**
 * Reads a drawn plan, one text for each row with a name for each column: `["big big a", "big big b"]`. A
 * dot is a cell that stays empty. For a plan that no browser could follow it gives what is wrong with it.
 */
export function readPlan(rows: readonly string[]): string[][] | string {
  const cells = rows.map((row) => row.trim().split(/\s+/));
  const width = cells[0]?.length ?? 0;
  if (!cells.flat().some(Boolean)) return "it is empty";
  const uneven = cells.findIndex((line) => line.length !== width);
  if (uneven > 0)
    return `its rows 1 and ${uneven + 1} have ${width} and ${cells[uneven]?.length} names`;
  for (const name of namesIn(cells)) {
    // The first would end the declaration, and the others mean something else in CSS.
    if (
      !/^[\p{L}_][\p{L}\p{N}_-]*$/u.test(name) ||
      /^(auto|span|inherit|initial|unset)$/.test(name)
    )
      return `"${name}" is no name: take letters, digits and dashes`;
    if (!boxIs(cells, boxOf(cells, name), (cell) => cell === name))
      return `"${name}" is no rectangle in it`;
  }
  return cells;
}

/**
 * Closes a plan in which some of its tiles are missing. Rows and columns that are empty now go, and the
 * tiles beside a hole grow into it, along the row before downwards or upwards.
 */
export function closePlan(plan: readonly (readonly string[])[], tiles: ReadonlySet<string>): Cells {
  let cells = plan.map((line) =>
    line.map((name) => (name === EMPTY || tiles.has(name) ? name : FREE)),
  );
  cells = cells.filter((line) => line.some((name) => name !== FREE));
  const kept = (cells[0] ?? []).flatMap((_, x) =>
    cells.some((line) => line[x] !== FREE) ? [x] : [],
  );
  cells = cells.map((line) => kept.map((x) => line[x] ?? FREE));
  for (const side of ["right", "left", "below", "above"] as const)
    for (const name of namesIn(cells)) grow(cells, boxOf(cells, name), side, name);
  return cells.map((line) => line.map((name) => name || EMPTY));
}
