import type {
  ComponentType,
  HTMLAttributes,
  MouseEvent,
  ReactNode,
  TableHTMLAttributes,
} from "react";
import {
  dayInZone,
  isConditionComplete,
  type QueryCondition,
  type QueryField,
  testCondition,
} from "./query-conditions.js";

/*
 * What a table is made of, and the sums on its rows. Kept free of "use client": a server sorts and
 * pages with the same functions as the browser.
 */

/** What a column reads from a row. Null, undefined, NaN, an invalid date and a blank text are "nothing". */
export type DataValue = string | number | boolean | Date | null | undefined;

/** One column: what it is called, what it reads from a row, and what people may do with it. */
export interface DataColumn<Row> {
  /** Names the column in the table's state, so it stays the same when the header changes. */
  id: string;
  header: ReactNode;
  /** The plain name for menus, buttons and messages. Needed when `header` is no text. */
  label?: string | undefined;
  /**
   * What sorting, filtering, searching and exporting read. Never the drawn cell. Default: the row's
   * property with the column's `id`, when that is a text, a number, a boolean or a `Date`.
   */
  value?(row: Row): DataValue;
  /** Draws the cell. Default: the value. */
  cell?(row: Row, context: TableCellContext<Row>): ReactNode;
  /** Stands below the column. A function gets the rows that match, not only those of the page. */
  footer?: ReactNode | ((rows: readonly Row[]) => ReactNode) | undefined;
  /** Whether people can sort by it. A function compares two rows, for an order of its own. */
  sortable?: boolean | ((a: Row, b: Row) => number) | undefined;
  /** What the two directions are called in a menu, such as "Oldest first". */
  sortLabels?: { ascending: string; descending: string } | undefined;
  /**
   * How people can filter by it: a kind, or the parts of a QueryField that differ from the column's own.
   * A `"choice"` without options takes them from the rows. Without `filter`, filters on it do nothing.
   */
  filter?: QueryField["kind"] | Partial<QueryField<Row>> | undefined;
  /** `false` leaves it out of the search. Default `true`. */
  searchable?: boolean | undefined;
  /** What a cell is edited with, in Data Grid alone: the name of an editor, or one of your own. */
  // biome-ignore lint/suspicious/noExplicitAny: Data Grid says what an editor gets.
  edit?: string | ComponentType<any> | undefined; // eslint-disable-line -- as said above
  /**
   * What is wrong with a value, in Data Grid alone. `undefined` for nothing. It isn't asked of one that the column's
   * editor can't read, such as a text among numbers.
   */
  validate?(value: unknown, row: Row): string | undefined;
  align?: "start" | "center" | "end" | undefined;
  /** In px. */
  width?: number | undefined;
  /** In px. */
  minWidth?: number | undefined;
  /** In px. */
  maxWidth?: number | undefined;
  /** Set on the column that names its row, such as the order's number. */
  rowHeader?: boolean | undefined;
  /** Columns that share this one's header. It then has no cells itself. */
  columns?: readonly DataColumn<Row>[] | undefined;
  hideable?: boolean | undefined;
  reorderable?: boolean | undefined;
  resizable?: boolean | undefined;
}

/**
 * Everything people change in a table. JSON through and through, so it goes into an address, a saved
 * view or a request to a server, and comes back the same.
 */
export interface DataTableState {
  /** The columns it is sorted by, the most important one first. */
  sort: readonly { column: string; direction: "ascending" | "descending" }[];
  /** All of them have to be met. One with several values asks for any of those. */
  filters: readonly QueryCondition[];
  search: string;
  /** The first page is 1. */
  page: number;
  pageSize: number | "all";
  /** The ids of rows. */
  selected: readonly string[];
  /** Whether everything that matches is selected, also what this browser hasn't loaded. */
  allMatching: boolean;
  /**
   * What is open. Three features share it, so each has its own form: a row of a tree is its bare id, a
   * panel "details:1042", a group "group:status=Paid".
   */
  expanded: readonly string[];
  /** The ids of columns. */
  hidden: readonly string[];
  /** The ids of columns, as people have arranged them. One that isn't in it follows in its own place. */
  order: readonly string[];
  /** The ids of columns that stay in sight while the table scrolls sideways. */
  pinned: { start: readonly string[]; end: readonly string[] };
  /** The ids of rows that stay in sight. */
  pinnedRows: { top: readonly string[]; bottom: readonly string[] };
  /** The width of each column that somebody has changed, in px. */
  widths: Readonly<Record<string, number>>;
}

/** A table as it is drawn now: what a feature and a cell can look at. */
export interface TableSnapshot<Row> {
  state: DataTableState;
  /** All columns as they were given. */
  columns: readonly DataColumn<Row>[];
  /** Those that are drawn, in their order. */
  visibleColumns: readonly DataColumn<Row>[];
  /** What is left after the search and the filters, sorted. */
  matchingRows: readonly Row[];
  /** What the page shows. */
  pageRows: readonly Row[];
}

/** What a column's `cell` gets beside the row. */
export interface TableCellContext<Row> {
  /** The row's id. */
  id: string;
  column: DataColumn<Row>;
  value: DataValue;
  table: TableSnapshot<Row>;
}

/** One line of the table's body: a row of data, or something that a feature puts between them. */
export interface TableEntry<Row> {
  /** No other entry of the table has it. */
  key: string;
  /** `"row"` for a row of data. A feature names its own, such as `"details"` or `"group"`. */
  kind: string;
  /** The row's id. A panel below a row has it too. */
  id?: string | undefined;
  row?: Row | undefined;
  /** What a group holds. */
  rows?: readonly Row[] | undefined;
  /** How deep it stands in a tree, from 0. */
  depth?: number | undefined;
}

/** What a feature's `body` tells of an entry that it draws while others aren't in the page. */
export interface TablePlace {
  /** The entry's place among all of them, from 0. A screen reader hears of it. */
  index: number;
  /** Gets the entry's element. */
  ref?: ((element: Element | null) => void) | undefined;
}

/**
 * An addition to a table, such as groups or panels below the rows. A plain object: the table calls
 * what is in it at fixed places, for each feature in turn.
 */
export interface TableFeature<Row, Table extends TableSnapshot<Row> = TableSnapshot<Row>> {
  id: string;
  /** Adds, changes or leaves out columns before they are drawn. */
  columns?(columns: readonly DataColumn<Row>[]): readonly DataColumn<Row>[];
  /** Puts entries of its own between the rows. */
  entries?(entries: readonly TableEntry<Row>[], table: Table): readonly TableEntry<Row>[];
  /** Draws an entry of its own as a `tr`. `undefined` leaves it to the others. */
  entry?(entry: TableEntry<Row>, table: Table): ReactNode;
  /** Stands in a column's header, after its name. */
  head?(column: DataColumn<Row>, table: Table): ReactNode;
  headProps?(
    column: DataColumn<Row>,
    table: Table,
  ): HTMLAttributes<HTMLTableCellElement> | undefined;
  rowProps?(entry: TableEntry<Row>, table: Table): HTMLAttributes<HTMLTableRowElement> | undefined;
  cellProps?(
    row: Row,
    context: TableCellContext<Row>,
  ): HTMLAttributes<HTMLTableCellElement> | undefined;
  /** Where a row leads. DataTable's own `rowHref` comes before it. */
  rowHref?(row: Row): string | undefined;
  /** Called when a row is pressed, unless DataTable has an `onRowAction` of its own, or rows that are links. */
  rowAction?(row: Row, event: MouseEvent<HTMLElement>): void;
  /** Puts something round the content of a cell. */
  cell?(row: Row, context: TableCellContext<Row>, content: ReactNode): ReactNode;
  /** Draws the body in another way, such as a `tbody` for each group. `draw` draws one entry. */
  body?(
    entries: readonly TableEntry<Row>[],
    draw: (entry: TableEntry<Row>, place?: TablePlace) => ReactNode,
    table: Table,
  ): ReactNode;
  /** Attributes of the `table`. An `aria-rowcount` counts the entries: those of the header are added to it. */
  tableProps?(
    table: Table,
    entries: readonly TableEntry<Row>[],
  ): TableHTMLAttributes<HTMLTableElement> | undefined;
}

export interface TableTextOptions {
  /** The language of the texts, for their order and for how numbers and days are written. Default `"en"`. */
  locale?: Intl.LocalesArgument | undefined;
  /**
   * Whose day a `Date` counts on, such as `"Europe/Rome"`. Default: where the code runs. Name it on a
   * server: that is seldom where the reader is, and in the evening its day may be another one.
   */
  timeZone?: string | undefined;
}

/** The state of a table that nobody has touched. */
export const defaultTableState: DataTableState = {
  sort: [],
  filters: [],
  search: "",
  page: 1,
  pageSize: 10,
  selected: [],
  allMatching: false,
  expanded: [],
  hidden: [],
  order: [],
  pinned: { start: [], end: [] },
  pinnedRows: { top: [], bottom: [] },
  widths: {},
};

// ---- Columns.

/** What stands above each column that is drawn: the columns it belongs to, the outermost first. */
export function columnGroups<Row>(
  columns: readonly DataColumn<Row>[],
  above: readonly DataColumn<Row>[] = [],
): Map<string, readonly DataColumn<Row>[]> {
  return new Map(
    columns.flatMap((column) =>
      column.columns
        ? [...columnGroups(column.columns, [...above, column])]
        : [[column.id, above] as const],
    ),
  );
}

/** The columns that have cells, in order: of those with columns below them, only these. */
export function leafColumns<Row>(columns: readonly DataColumn<Row>[]): DataColumn<Row>[] {
  return columns.flatMap((column) => (column.columns ? leafColumns(column.columns) : [column]));
}

/**
 * All columns in the order they stand in, hidden ones too: those pinned to the start, the others as
 * people have arranged them, and those pinned to the end.
 */
export function arrangeColumns<Row>(
  columns: readonly DataColumn<Row>[],
  { order, pinned }: Pick<DataTableState, "order" | "pinned">,
): Record<"start" | "middle" | "end", DataColumn<Row>[]> {
  const leaves = leafColumns(columns);
  const find = (id: string) => leaves.filter((column) => column.id === id).slice(0, 1);
  const arranged = [...new Set(order)].flatMap(find);
  leaves.forEach((column, i) => {
    if (arranged.includes(column)) return;
    // A column that came later stands behind the one that it follows by itself.
    const before = leaves[i - 1];
    arranged.splice(before ? arranged.indexOf(before) + 1 : 0, 0, column);
  });
  const start = [...new Set(pinned.start)].flatMap(find);
  const end = [...new Set(pinned.end)].flatMap(find).filter((column) => !start.includes(column));
  const middle = arranged.filter((column) => !start.includes(column) && !end.includes(column));
  return { start, middle, end };
}

/** The plain name of a column, for a button, a menu or a message. */
export function columnLabel<Row>({
  id,
  label,
  header,
}: Pick<DataColumn<Row>, "id" | "label" | "header">): string {
  if (label) return label;
  return typeof header === "string" || typeof header === "number" ? String(header) || id : id;
}

/** What a column reads from a row, or `null` for nothing. */
export function columnValue<Row>(
  column: DataColumn<Row>,
  row: Row,
): Exclude<DataValue, null | undefined> | null {
  const value: unknown = column.value
    ? column.value(row)
    : (row as Readonly<Record<string, unknown>> | null | undefined)?.[column.id];
  switch (typeof value) {
    case "string":
      return value.trim() ? value : null;
    case "number":
      return Number.isNaN(value) ? null : value;
    case "boolean":
      return value;
    default:
      return value instanceof Date && !Number.isNaN(value.getTime()) ? value : null;
  }
}

/** The field that a column is filtered by, or `undefined` for a column without `filter`. */
export function columnField<Row>(column: DataColumn<Row>): QueryField<Row> | undefined {
  const { filter } = column;
  if (!filter) return undefined;
  const own = typeof filter === "string" ? { kind: filter } : filter;
  return {
    label: columnLabel(column),
    value: (row) => columnValue(column, row),
    ...own,
    kind: own.kind ?? "text",
    // Last: a condition names the column, and would never find another id.
    id: column.id,
  };
}

// ---- Sorting.

const collators = new Map<string, Intl.Collator>();

/** "item 10" follows "item 9", and "é" stands with "e". Never the machine's own language: a server and a browser would then sort differently. */
function collatorOf(locale: Intl.LocalesArgument = "en"): Intl.Collator {
  const key = String(locale);
  let collator = collators.get(key);
  if (!collator) {
    collator = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
    collators.set(key, collator);
  }
  return collator;
}

/** What is compared: a number for all that has a size, else the text. */
type SortKey = number | string | undefined;

function sortKey(value: DataValue): SortKey {
  if (typeof value === "string") return value.trim() || undefined;
  if (value === null || value === undefined) return undefined;
  const number = Number(value);
  return Number.isNaN(number) ? undefined : number;
}

/** Two keys that are both there. Numbers stand before texts, so that a mixed column has one order. */
function compareKeys(a: number | string, b: number | string, collator: Intl.Collator): number {
  if (a === b) return 0;
  if (typeof a === "number") return typeof b === "number" ? (a < b ? -1 : 1) : -1;
  return typeof b === "number" ? 1 : collator.compare(a, b);
}

/**
 * Compares two values as `sortRows` does, in ascending order: numbers, days and booleans by size, texts
 * by the rules of the language, and nothing after everything.
 */
export function compareValues(
  a: DataValue,
  b: DataValue,
  { locale }: TableTextOptions = {},
): number {
  const [one, other] = [sortKey(a), sortKey(b)];
  if (one === undefined || other === undefined) {
    return one === other ? 0 : one === undefined ? 1 : -1;
  }
  return compareKeys(one, other, collatorOf(locale));
}

/**
 * Sorts rows into a new array. Rows that are equal keep their order, and those with nothing in the
 * column come last in both directions. A column that is gone sorts nothing.
 */
export function sortRows<Row>(
  rows: readonly Row[],
  columns: readonly DataColumn<Row>[],
  sort: DataTableState["sort"],
  { locale }: TableTextOptions = {},
): Row[] {
  const leaves = leafColumns(columns);
  const collator = collatorOf(locale);
  const steps = sort.flatMap(({ column: id, direction }) => {
    const column = leaves.find((one) => one.id === id);
    if (!column) return [];
    const own = typeof column.sortable === "function" ? column.sortable : undefined;
    // Read once for each row: a comparison would read them a dozen times.
    const keys = rows.map((row) => sortKey(columnValue(column, row)));
    return [{ own, keys, sign: direction === "descending" ? -1 : 1 }];
  });
  if (steps.length === 0) return [...rows];

  return rows
    .map((_, index) => index)
    .sort((a, b) => {
      for (const { own, keys, sign } of steps) {
        const [one, other] = [keys[a], keys[b]];
        let order: number;
        if (one === undefined || other === undefined) {
          if (one !== other) return one === undefined ? 1 : -1;
          // Nothing to read in either: an order of its own may look at the rows in another way.
          order = own?.(rows[a] as Row, rows[b] as Row) ?? 0;
        } else {
          order = own ? own(rows[a] as Row, rows[b] as Row) : compareKeys(one, other, collator);
        }
        if (order) return order * sign;
      }
      return a - b;
    })
    .map((index) => rows[index] as Row);
}

// ---- Filtering and searching.

/** The rows that meet all conditions. One that isn't finished, or whose column is gone, lets all through. */
export function filterRows<Row>(
  rows: readonly Row[],
  columns: readonly DataColumn<Row>[],
  filters: DataTableState["filters"],
  options?: Pick<TableTextOptions, "timeZone">,
): Row[] {
  const fields = leafColumns(columns).flatMap((column) => columnField(column) ?? []);
  const active = filters.filter((condition) => isConditionComplete(condition, fields));
  return rows.filter((row) =>
    active.every((condition) => testCondition(condition, row, fields, options)),
  );
}

/** Without case and accents. */
function fold(text: string): string {
  const plain = /[^\0-\x7f]/.test(text)
    ? text.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    : text;
  return plain.toLowerCase();
}

/**
 * The rows that have every word of `search` in one of their columns, whatever its case and accents. A
 * number is found as it is stored and as it is written, "1200" and "1,200", and so is a day.
 */
export function searchRows<Row>(
  rows: readonly Row[],
  columns: readonly DataColumn<Row>[],
  search: string,
  { locale = "en", timeZone }: TableTextOptions = {},
): Row[] {
  const words = fold(search).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...rows];
  const searched = leafColumns(columns)
    .filter(({ searchable = true }) => searchable)
    .map((column) => ({ column, holdsDays: columnField(column)?.kind === "date" }));
  const numbers = new Intl.NumberFormat(locale);
  const moments = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone });
  // One that is stored as "2026-12-24" is that day everywhere.
  const days = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });

  const textOf = (value: ReturnType<typeof columnValue>, holdsDays: boolean): string => {
    if (typeof value === "number") return `${value}\n${numbers.format(value)}`;
    if (value instanceof Date) return `${dayInZone(value, timeZone)}\n${moments.format(value)}`;
    // Nobody looks for "true": the cell shows a tick or a word of its own.
    if (typeof value !== "string") return "";
    const [, year, month, day] = (holdsDays && /^(\d{4})-(\d\d)-(\d\d)/.exec(value)) || [];
    if (!year) return value;
    return `${value}\n${days.format(Date.UTC(Number(year), Number(month) - 1, Number(day)))}`;
  };
  return rows.filter((row) => {
    // Line by line, so that no word is found across two cells.
    const text = fold(
      searched
        .map(({ column, holdsDays }) => textOf(columnValue(column, row), holdsDays))
        .join("\n"),
    );
    return words.every((word) => text.includes(word));
  });
}

// ---- Pages.

const sizeOfPage = (pageSize: DataTableState["pageSize"]): number =>
  pageSize === "all" || !(pageSize >= 1) ? Number.POSITIVE_INFINITY : Math.floor(pageSize);

/** How many pages so many rows fill. No rows are one empty page. */
export function pageCountOf(rowCount: number, pageSize: DataTableState["pageSize"]): number {
  return Math.max(1, Math.ceil(rowCount / sizeOfPage(pageSize)));
}

/** The rows of one page. A page past the end gives the last one, so that a table never looks empty. */
export function pageRows<Row>(
  rows: readonly Row[],
  { page, pageSize }: Pick<DataTableState, "page" | "pageSize">,
): Row[] {
  const size = sizeOfPage(pageSize);
  if (size >= rows.length) return [...rows];
  const at = Math.min(Math.max(1, Math.floor(page) || 1), pageCountOf(rows.length, pageSize));
  return rows.slice((at - 1) * size, at * size);
}

// ---- Counting.

/** What a choice is called in a condition: "true" for `true`, and the day of a date. */
function choiceOf(value: unknown, timeZone: string | undefined): string {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "" : dayInZone(value, timeZone);
  }
  if (value === null || value === undefined || typeof value === "object") return "";
  return Number.isNaN(value) ? "" : String(value).trim();
}

/**
 * How many rows stand behind each choice of a column, with the search and all filters but the
 * column's own: else every choice but the ticked one would count 0. The keys are the choices in their
 * order: the field's options, or what the rows hold, sorted. `""` counts the rows with nothing, and
 * comes last.
 */
export function facetCounts<Row>(
  rows: readonly Row[],
  columns: readonly DataColumn<Row>[],
  state: Partial<Pick<DataTableState, "filters" | "search">>,
  columnId: string,
  options: TableTextOptions = {},
): Map<string, number> {
  const column = leafColumns(columns).find(({ id }) => id === columnId);
  const counts = new Map<string, number>();
  if (!column) return counts;

  const field = columnField(column);
  const choicesOf = (row: Row): Set<string> => {
    const value = field?.value ? field.value(row) : columnValue(column, row);
    const all = (Array.isArray(value) ? value : [value])
      .map((one) => choiceOf(one, options.timeZone))
      .filter(Boolean);
    return new Set(all.length > 0 ? all : [""]);
  };
  const others = (state.filters ?? []).filter((condition) => condition.field !== columnId);
  const matching = new Set(
    searchRows(filterRows(rows, columns, others, options), columns, state.search ?? "", options),
  );

  for (const { value } of field?.options ?? []) counts.set(value, 0);
  const found = new Map<string, number>();
  for (const row of rows) {
    const one = matching.has(row) ? 1 : 0;
    for (const choice of choicesOf(row)) found.set(choice, (found.get(choice) ?? 0) + one);
  }
  // A value that no option names is still there in the rows. It follows them.
  const { compare } = collatorOf(options.locale);
  const names = [...found.keys()].sort((a, b) => (a && b ? compare(a, b) : a ? -1 : 1));
  for (const name of names) counts.set(name, found.get(name) ?? 0);
  return counts;
}
