import type { DataGridHandle, DataGridState, GridPlace, GridRange } from "./data-grid-store.js";
import { heldValue } from "./data-grid-store.js";
import { addDays, addMonths, daysBetween, isPlainDate } from "./date-utils.js";
import { parseTsv, toTsv } from "./table-file.js";
import { columnLabel, type DataColumn } from "./table-model.js";

/*
 * Blocks of cells that go out of a data grid and into it: as text for the clipboard, back from it, and run on into
 * the cells beside them.
 */

/** From the first row and column to the last ones, counted from 0. */
export interface BlockArea {
  top: number;
  left: number;
  high: number;
  wide: number;
}

/** What is marked, or the cell somebody is on. `null` on a header and in an empty grid. */
export function markedArea<Row>({ active, range }: DataGridState<Row>): BlockArea | null {
  if (!active || active.row < 0) return null;
  const { start, end } = range ?? { start: active, end: active };
  return {
    top: start.row,
    left: start.column,
    high: end.row - start.row + 1,
    wide: end.column - start.column + 1,
  };
}

/** The corners of an area, by the ids of their rows and columns. */
export function rangeOf<Row>(
  grid: DataGridHandle<Row>,
  { top, left, high, wide }: BlockArea,
): GridRange | null {
  const { rows, columns } = grid.getState();
  const place = (row: number, column: number): GridPlace | null => {
    const [at, own] = [rows[row], columns[column]];
    return at === undefined || !own ? null : { id: grid.getRowId(at), column: own.id };
  };
  const from = place(top, left);
  const to = place(
    Math.min(rows.length, top + high) - 1,
    Math.min(columns.length, left + wide) - 1,
  );
  return from && to && { from, to };
}

const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (sign) => entities[sign] ?? sign);

/** An area as spreadsheets put it on the clipboard: lines with tabs, and a table. */
export function writeBlock<Row>(
  grid: DataGridHandle<Row>,
  { top, left, high, wide }: BlockArea,
  {
    header,
    format,
  }: {
    header: boolean;
    format?: ((value: unknown, column: DataColumn<Row>, row: Row) => string) | undefined;
  },
): { text: string; html: string } {
  const { rows, columns } = grid.getState();
  const used = columns.slice(left, left + wide);
  const lines = rows
    .slice(top, top + high)
    .map((row) =>
      used.map((column) =>
        format ? format(heldValue(column, row), column, row) : grid.write(row, column),
      ),
    );
  if (header) lines.unshift(used.map(columnLabel));
  const text = toTsv(
    lines,
    used.map((_, at) => ({ value: (line: string[]) => line[at] })),
    // An apostrophe before "=" would come back with the text, and change what is pasted. In a file from strangers it
    // guards the reader. Here people paste by hand what they have just seen.
    { header: false, formulas: "keep" },
  );
  const cells = (line: string[]) =>
    line.map((cell) => `<td>${escapeHtml(cell).replace(/\r\n?|\n/g, "<br>")}</td>`).join("");
  return {
    // One cell without the end of its line, or that would go into every field it is pasted into.
    text: lines.length * wide === 1 ? text.replace(/\r\n$/, "") : text,
    html: `<table>${lines.map((line) => `<tr>${cells(line)}</tr>`).join("")}</table>`,
  };
}

/** The cells of the first table in some HTML. It is only read: nothing in it runs, loads or gets onto the page. */
function readTable(html: string): string[][] {
  const table = new DOMParser().parseFromString(html, "text/html").querySelector("table");
  /** How many more lines each column is taken in by a cell above. */
  const taken: number[] = [];
  return [...(table?.rows ?? [])].map((row) => {
    const line: string[] = [];
    const fill = () => {
      while (taken[line.length]) {
        (taken[line.length] as number)--;
        line.push("");
      }
    };
    for (const cell of row.cells) {
      fill();
      for (const end of cell.querySelectorAll("br")) end.replaceWith("\n");
      // A joined cell stands in the first of its places, and the others are empty.
      const text = (cell.textContent ?? "").replace(/\u00a0/g, " ").trim();
      for (let at = 0; at < cell.colSpan; at++) {
        taken[line.length] = cell.rowSpan - 1;
        line.push(at === 0 ? text : "");
      }
    }
    fill();
    return line;
  });
}

const widthOf = (block: readonly (readonly string[])[]) =>
  Math.max(0, ...block.slice(0, 1000).map((line) => line.length));

/** What came from the clipboard, line by line. The text counts, unless only the table in the HTML has columns. */
export function readBlock(text: string, html = ""): string[][] {
  const lines = text === "" ? [] : parseTsv(text);
  if (!/<table/i.test(html)) return lines;
  const table = readTable(html);
  return widthOf(table) > widthOf(lines) ? table : lines;
}

// ---- Going on.

/** How many decimals a number is written with. */
const decimalsOf = (value: number) => (/\.(\d+)$/.exec(String(value))?.[1] ?? "").length;

/** The step from each value to the next, when it is always the same one. */
function evenStep<T>(values: readonly T[], step: (from: T, to: T) => number): number | null {
  const [first, second] = values as [T, T];
  const by = step(first, second);
  const isEven = values.every(
    (value, at) => at === 0 || Math.abs(step(values[at - 1] as T, value) - by) < 1e-9,
  );
  return isEven ? by : null;
}

const monthsBetween = (from: string, to: string) =>
  (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 +
  Number(to.slice(5, 7)) -
  Number(from.slice(5, 7));

/**
 * What a run of values goes on with, as a function of the place: 0 is the first of them, and places before it and
 * after the last one are new. Numbers with even steps, days, months and texts such as "Shelf 1" go on. A single
 * number and everything else begin again from the start.
 */
export function runOn(values: readonly unknown[]): (place: number) => unknown {
  const { length } = values;
  const again = (place: number) => values[((place % length) + length) % length];
  if (length === 0) return () => undefined;

  if (length > 1 && values.every((value) => typeof value === "number")) {
    const numbers = values as readonly number[];
    const by = evenStep(numbers, (from, to) => to - from);
    const decimals = Math.min(100, Math.max(...numbers.slice(0, 1000).map(decimalsOf)));
    if (by === null) return again;
    return (place) => Number(((numbers[0] as number) + by * place).toFixed(decimals));
  }

  if (values.every(isPlainDate)) {
    const first = values[0] as string;
    if (length === 1) return (place) => addDays(first, place);
    // First, as from 31 January to 28 February it is a month to people, and not four weeks.
    const months = evenStep(values, monthsBetween);
    if (months && values.every((day, at) => day === addMonths(first, months * at))) {
      return (place) => addMonths(first, months * place);
    }
    const days = evenStep(values, daysBetween);
    return days === null ? again : (place) => addDays(first, days * place);
  }

  // "Shelf 9" and "A-007". Digits alone are more often a code than a count.
  const parts = values.map((value) =>
    typeof value === "string" ? /^([\s\S]*\D)(\d{1,15})$/.exec(value) : null,
  );
  const [first] = parts;
  if (first && parts.every((part) => part?.[1] === first[1])) {
    const numbers = parts.map((part) => Number(part?.[2]));
    const by = length === 1 ? 1 : evenStep(numbers, (from, to) => to - from);
    if (by === null) return again;
    return (place) =>
      // Below nothing it would read as another sign: "A--1".
      `${first[1]}${String(Math.max(0, (numbers[0] as number) + by * place)).padStart((first[2] as string).length, "0")}`;
  }
  return again;
}

/** A new value for a cell. */
export type BlockChange = GridPlace & { value: unknown };

/** The new values that make an area out of the one within it. `isRun` lets numbers, days and the like go on. */
export function fillBlock<Row>(
  grid: DataGridHandle<Row>,
  from: BlockArea,
  to: BlockArea,
  isRun: boolean,
): BlockChange[] {
  const { rows, columns } = grid.getState();
  const own = columns.slice(from.left, from.left + from.wide);
  const lines = rows
    .slice(from.top, from.top + from.high)
    .map((row) => own.map((column) => heldValue(column, row)));
  const goOn = (values: readonly unknown[]) => {
    if (isRun) return runOn(values);
    return (place: number) => values[place % values.length];
  };
  const down = own.map((_, at) => goOn(lines.map((line) => line[at])));
  const changes: BlockChange[] = [];
  for (let y = to.top; y < to.top + to.high; y++) {
    const row = rows[y];
    if (row === undefined) break;
    const id = grid.getRowId(row);
    const line = lines[y - from.top] ?? down.map((next) => next(y - from.top));
    const across = goOn(line);
    for (let x = to.left; x < to.left + to.wide; x++) {
      const column = columns[x];
      const place = x - from.left;
      const isOwn = place in line;
      if (!column || (isOwn && y - from.top in lines)) continue;
      let value = isOwn ? line[place] : across(place);
      const source = own[((place % own.length) + own.length) % own.length];
      // From one kind of column into another as somebody would paste it.
      if (source && source.edit !== column.edit) {
        value = grid.parse(grid.write(row, source, value), column);
      }
      changes.push({ id, column: column.id, value });
    }
  }
  return changes;
}

/** What becomes of a block that is pasted. */
export interface PastePlan<Row> {
  changes: BlockChange[];
  /** How many of them are for cells that can't be changed. */
  fixed: number;
  /** How many would be marked as wrong, as they can't be read or a check objects, and the first of those texts. */
  wrong: number;
  example: string | undefined;
  /** How many lines and columns of the block are past the end of the sheet. */
  rowsOver: number;
  columnsOver: number;
  /** What the pasted cells cover. */
  area: BlockArea;
  /** The columns they are in. */
  columns: readonly DataColumn<Row>[];
}

/** Reads a cell of a block for the one it goes to. */
type ReadCell<Row> = (text: string, column: DataColumn<Row>, row: Row) => unknown;

/** What the lines of a block, from `first` on, make of some rows. */
export function pasteInto<Row>(
  grid: DataGridHandle<Row>,
  block: readonly (readonly string[])[],
  rows: readonly Row[],
  columns: readonly DataColumn<Row>[],
  parse?: ReadCell<Row> | undefined,
  first = 0,
): Pick<PastePlan<Row>, "changes" | "fixed" | "wrong" | "example"> {
  const plan: ReturnType<typeof pasteInto<Row>> = {
    changes: [],
    fixed: 0,
    wrong: 0,
    example: undefined,
  };
  const [high, wide] = [block.length, widthOf(block)];
  rows.forEach((row, y) => {
    const id = grid.getRowId(row);
    columns.forEach((column, x) => {
      // A line may be shorter than the others. Its cells beyond are empty in the sheet it came from.
      const text = block[(first + y) % high]?.[x % wide] ?? "";
      const value = parse ? parse(text, column, row) : grid.parse(text, column);
      plan.changes.push({ id, column: column.id, value });
      if (!grid.canEdit(row, column)) plan.fixed += 1;
      else if (grid.problem(row, column, value)) {
        plan.wrong += 1;
        plan.example ??= text;
      }
    });
  });
  return plan;
}

/**
 * Where the cells of a block go. One cell fills all that is marked, and a block is repeated when what is marked is a
 * multiple of it. Else it begins at the first marked cell, however much is marked.
 */
export function planPaste<Row>(
  grid: DataGridHandle<Row>,
  block: readonly (readonly string[])[],
  marked: BlockArea,
  parse?: ReadCell<Row> | undefined,
): PastePlan<Row> {
  const { rows, columns } = grid.getState();
  const [high, wide] = [block.length, widthOf(block)];
  const isMultiple = marked.high % high === 0 && marked.wide % wide === 0;
  const area = { ...marked, ...(!isMultiple && { high, wide }) };
  const { top, left } = area;
  const own = columns.slice(left, left + area.wide);
  return {
    ...pasteInto(grid, block, rows.slice(top, top + area.high), own, parse),
    rowsOver: Math.max(0, top + area.high - rows.length),
    columnsOver: area.wide - own.length,
    area,
    columns: own,
  };
}
