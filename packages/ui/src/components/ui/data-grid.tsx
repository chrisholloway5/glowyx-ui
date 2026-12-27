"use client";

import { mergePropsN } from "@base-ui/react/merge-props";
import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefAttributes,
  useEffect,
  useId,
  useInsertionEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useGridBox } from "../../hooks/data-grid-box.js";
import { useGridChanges } from "../../hooks/data-grid-changes.js";
import { useGridEdit } from "../../hooks/data-grid-edit.js";
import { useGridHandle } from "../../hooks/data-grid-handle.js";
import { useGridNews } from "../../hooks/data-grid-news.js";
import { useGridPresses } from "../../hooks/data-grid-presses.js";
import { useGridNames, useGridRights } from "../../hooks/data-grid-rights.js";
import {
  memory,
  useDrawnFeatures,
  useGridSpots,
  useSameMembers,
  useSameWords,
  useSteadyRows,
} from "../../hooks/data-grid-rows.js";
import type { DataTableModel } from "../../hooks/use-data-table.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type CellPosition, type CellRange, useGridCells } from "../../hooks/use-grid-cells.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import type { PartProps } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { placeColumns } from "../../lib/data-grid-columns.js";
import { type DataGridLabels, dataGridLabels } from "../../lib/data-grid-labels.js";
import { rowHeights } from "../../lib/data-grid-look.js";
import { DataGridContext } from "../../lib/data-grid-parent.js";
import {
  createGridStore,
  type DataGridHandle,
  type GridChange,
  type GridEditor,
  type GridFeature,
  type GridPlace,
  type GridRange,
  heldValue,
} from "../../lib/data-grid-store.js";
import { tableViewLabels, useTableNotice, useTableText } from "../../lib/data-table-view.js";
import type { DataColumn, DataValue } from "../../lib/table-model.js";
import type { GridView } from "./data-grid-content.js";
import { GridNumberEditor, GridTextEditor } from "./data-grid-editor.js";
import type { MarkWhole } from "./data-grid-head.js";
import { DataGridSheet, type DataGridSheetHandle } from "./data-grid-sheet.js";

export interface DataGridOwnProps<Row> {
  /** What `useDataTable` gives. Let it have all rows on one page with `pageSize: "all"`. */
  table: DataTableModel<Row>;
  /** Names the grid for screen readers. */
  label: string;
  /**
   * Asks for new values, those of one deed in one list. Put them into your rows. Return a promise to show that they
   * are being saved: refused, the old ones are back and the error's message stands at the cells. Without it nothing
   * can be changed.
   */
  // biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing fits as well
  onCellsChange?: ((changes: GridChange[]) => void | Promise<unknown>) | undefined;
  /** What can be marked: a rectangle of cells, whole rows, or the one cell somebody is on. Default `"range"`. */
  selection?: "range" | "rows" | "cell" | undefined;
  /** Whether cells of columns with an `edit` can be changed, or a function that says it for each. Default `true`. */
  editable?: boolean | ((row: Row, column: DataColumn<Row>) => boolean) | undefined;
  /** Nothing can be changed. Marking and copying still can. Default `false`. */
  readOnly?: boolean | undefined;
  /** Editors by the names that columns have in `edit`, beside `"text"` and `"number"`. */
  editors?: Readonly<Record<string, GridEditor>> | undefined;
  /** Additions, each made by a hook of its own. */
  features?: readonly GridFeature<Row>[] | undefined;
  /** Numbers at the start of the rows. A press marks the row. Default `false`. */
  rowNumbers?: boolean | undefined;
  /** The height of the rows: 28, 36 or 44px at the usual size of text. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Lines around each cell, or only between the rows. Default `"grid"`. */
  lines?: "grid" | "rows" | undefined;
  /** The most it takes of the page's height, in px or as CSS. The rows scroll in it. Default `"70vh"`. */
  height?: number | string | undefined;
  /** The cell that Tab reaches first. Default: the first one. */
  defaultActive?: GridPlace | undefined;
  /** Called when somebody comes to another cell. `null` for a header. */
  onActiveChange?: ((place: GridPlace | null) => void) | undefined;
  /** Called when other cells are marked. */
  onRangeChange?: ((range: GridRange | null) => void) | undefined;
  /** Gets what can be done with the grid from outside, such as going to a cell. */
  handleRef?: Ref<DataGridHandle<Row>> | undefined;
  /** Rows are on their way. Without any there are grey bars. Default `false`. */
  loading?: boolean | undefined;
  /** What went wrong, in a sentence. It stands above the rows that are there. */
  error?: ReactNode | undefined;
  /** Adds a button to the error that tries again. */
  onRetry?: (() => void) | undefined;
  /** What stands in place of the rows when there are none at all. */
  empty?: ReactNode | undefined;
  /** The same when the search or a filter hides them all. A text gets a button that clears both. */
  noMatches?: ReactNode | undefined;
  /** The words, for another language. */
  labels?: Partial<DataGridLabels> | undefined;
  /** For numbers and days. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** What stands below the rows and reads the grid, such as a `DataGridStatus`. */
  children?: ReactNode | undefined;
}

export type DataGridProps<Row = unknown> = DataGridOwnProps<Row> &
  Omit<PartProps<"div">, keyof DataGridOwnProps<Row> | "render">;

const ownEditors: Readonly<Record<string, GridEditor>> = {
  text: GridTextEditor,
  number: GridNumberEditor,
};
const none: readonly never[] = [];
const LOADING_ROWS = 8;

/** Runs what a feature wants to do with the grid on the page. */
function Attached({
  feature,
  grid,
}: {
  feature: GridFeature<unknown>;
  grid: DataGridHandle<unknown>;
}) {
  const { attach } = feature;
  useEffect(() => attach?.(grid), [attach, grid]);
  return feature.aside;
}

function DataGridRender<Row>(props: DataGridProps<Row>, ref: ForwardedRef<HTMLElement>) {
  const {
    table,
    label,
    onCellsChange,
    selection = "range",
    editable = true,
    readOnly = false,
    editors,
    features = none,
    rowNumbers = false,
    size = "md",
    lines = "grid",
    height = "70vh",
    defaultActive,
    onActiveChange,
    onRangeChange,
    handleRef,
    loading = false,
    error,
    onRetry,
    empty,
    noMatches,
    labels,
    locale: ownLocale,
    children,
    className,
    ...rest
  } = props;
  const words = { ...dataGridLabels, ...labels };
  const locale = useFormatLocale(ownLocale);
  const id = useId();
  const drawn = useDrawnFeatures(features);
  const { visibleColumns, state, getRowId } = table;
  const columns = useMemo(
    () =>
      drawn.reduce<readonly DataColumn<Row>[]>(
        (all, feature) => feature.columns?.(all) ?? all,
        visibleColumns,
      ),
    [drawn, visibleColumns],
  );
  const rows = useSteadyRows(table);
  const [store] = useState(() => createGridStore<Row>());
  const { write, count } = useTableText({ locale, yes: words.yes, no: words.no });
  const scroller = useRef<HTMLDivElement>(null);
  const sheet = useRef<DataGridSheetHandle>(null);

  // ---- What can be changed.

  const isFixed = readOnly || editable === false || !onCellsChange;
  const { editorOf, canEdit, problemOf, textOf, parse, emptyOf } = useGridRights<Row>({
    editors: { ...ownEditors, ...editors },
    isFixed,
    editable,
    misread: useSameWords(words.misread),
    locale,
    show: write,
  });

  const nameOf = useGridNames(columns, write);

  // ---- Where the columns stand.

  const box = useGridBox(scroller, rowHeights[size]);
  const lead = rowNumbers ? 20 + 8 * Math.max(2, String(rows.length).length) : 0;
  const { widths, pinned } = state;
  const layout = useMemo(
    () => placeColumns(columns, { widths, pinned }, lead, box.room),
    [columns, widths, pinned, lead, box.room],
  );

  const reveal = (cell: CellPosition) => sheet.current?.reveal(cell);

  // ---- Where somebody is.

  const placeOf = (place: GridPlace): CellPosition | null => {
    const row = rows.findIndex((each) => getRowId(each) === place.id);
    const column = columns.findIndex((each) => each.id === place.column);
    return row < 0 || column < 0 ? null : { row, column };
  };
  const [spots, setSpots] = useGridSpots(
    rows,
    columns,
    table,
    () => ({
      active: (defaultActive && placeOf(defaultActive)) ?? { row: 0, column: 0 },
      range: null,
    }),
    () => store.getState().edit !== null,
  );
  const isRows = selection === "rows";
  const toRows = (range: CellRange | null): CellRange | null =>
    range && isRows
      ? {
          start: { row: range.start.row, column: 0 },
          end: { row: range.end.row, column: columns.length - 1 },
        }
      : range;
  const cells = useGridCells({
    rowCount: rows.length,
    columnCount: columns.length,
    headerRow: true,
    active: spots.active,
    onActiveChange: (active) => setSpots((last) => ({ ...last, active })),
    range: toRows(spots.range),
    onRangeChange: (range) => setSpots((last) => ({ ...last, range })),
    selection: selection === "cell" ? "cell" : "range",
    pageRows: box.page,
    onReveal: reveal,
    // Called in events alone, when the hook below has given it.
    onEdit: (cell, firstKey) => writing.type(cell, firstKey),
  });
  const { active, range } = cells;
  useIsomorphicLayoutEffect(() => store.set({ rows, columns, active, range }));
  const { say, hush, region } = useGridNews({
    rows,
    columns,
    active,
    range,
    getRowId,
    onActiveChange,
    onRangeChange,
    marked: (high, wide) => words.marked(count(high), count(wide)),
  });
  const { change, refusedAt, forget } = useGridChanges<Row>({
    table,
    getState: store.getState,
    mark: store.mark,
    markOf: store.markOf,
    canEdit,
    emptyOf,
    features,
    onCellsChange,
    saving: words.saving,
    refused: words.refused,
    nameOf,
    announce: say,
  });
  const writing = useGridEdit<Row>({
    store,
    rows,
    columns,
    getRowId,
    placeOf,
    canEdit,
    editorOf,
    problemOf,
    nameOf,
    change,
    refusedAt,
    forget,
    reveal,
    focus: cells.focus,
    say,
    write: (value) => write(value as DataValue) ?? "",
    count,
    words,
  });
  const { commit, cancel } = writing;
  const held = (row: Row, column: DataColumn<Row>) =>
    heldValue(column, row, store.markOf(getRowId(row), column.id));

  const grid = useGridHandle<Row>({
    store,
    scroller,
    getRowId,
    placeOf,
    goTo: cells.focus,
    scrollTo: reveal,
    setSpots,
    hush,
    startEdit: writing.start,
    change,
    canEdit,
    problem(row, column, ...asked) {
      if (asked.length > 0) return problemOf(column, row, asked[0]);
      const mark = store.markOf(getRowId(row), column.id);
      const wrong = problemOf(column, row, held(row, column));
      return wrong ?? (mark?.tone === "error" ? mark.text : undefined);
    },
    value: held,
    write: (row, column, ...asked) =>
      textOf(column, asked.length > 0 ? asked[0] : held(row, column)),
    parse,
    announce: say,
    handleRef,
  });

  // ---- What the cells are drawn from.

  // For the app's own functions, which may look at the table while a cell is drawn.
  const [latest] = useState(() => memory(table));
  useInsertionEffect(() => latest.hold(table));
  const press = useStableCallback((corner: "start" | "end", event: PointerEvent<HTMLElement>) =>
    cells.handleProps(corner).onPointerDown?.(event),
  );
  const { sortBy } = words;
  const view = useSameMembers({
    id,
    store,
    table: latest.read,
    features: drawn,
    size,
    lines,
    hasNumbers: rowNumbers,
    isWide: selection !== "cell",
    isFixed,
    locale,
    write,
    count,
    editorOf,
    nameOf,
    commit,
    cancel,
    press,
    problemOf,
  }) as unknown as GridView;

  const notice = useTableNotice(table as unknown as DataTableModel<unknown>, {
    words: { ...tableViewLabels, ...words },
    count,
    shown: rows.length,
    loading,
    error,
    onRetry,
    empty,
    noMatches,
  });

  // ---- What people press.

  const onSort = useStableCallback((column: string, add: boolean) =>
    table.toggleSort(column, { add }),
  );
  const onMark = useStableCallback<Parameters<MarkWhole>, void>((row, column, extend) => {
    if (rows.length === 0 || selection === "cell") return;
    const at = { row: Math.max(0, active?.row ?? 0), column: active?.column ?? 0 };
    const last = { row: rows.length - 1, column: columns.length - 1 };
    const span = (axis: "row" | "column", to: number | null): [number, number] => {
      if (to === null) return [0, last[axis]];
      return extend ? [Math.min(at[axis], to), Math.max(at[axis], to)] : [to, to];
    };
    const [top, bottom] = span("row", row);
    const [start, end] = span("column", column);
    const next = extend ? at : { row: row ?? at.row, column: column ?? at.column };
    setSpots(() => ({
      active: next,
      range: { start: { row: top, column: start }, end: { row: bottom, column: end } },
    }));
    const drawn = scroller.current?.querySelector<HTMLElement>(
      `[data-grid-cell="${next.row}:${next.column}"]`,
    );
    // Where the header is that was pressed: nothing scrolls away from there.
    drawn?.focus({ preventScroll: true });
  });

  const own = mergePropsN<"table">([
    ...features.map(({ gridProps }) => gridProps ?? {}),
    cells.gridProps as object,
    useGridPresses({ writing, grid, features }),
    { "aria-readonly": isFixed || undefined },
  ]);
  // Of all pages, so that a row has the number that is written at its start.
  const { page, pageSize } = state;
  const before = pageSize === "all" ? 0 : (page - 1) * pageSize;
  const total = pageSize === "all" && table.mode !== "server" ? 0 : table.rowCount;
  const all = grid as unknown as DataGridHandle<unknown>;

  return (
    <DataGridContext.Provider value={all}>
      <div
        {...rest}
        ref={ref as ForwardedRef<HTMLDivElement>}
        data-slot="data-grid"
        data-size={size}
        className={cn("flex min-w-0 flex-col text-foreground", className)}
      >
        {notice.alert}
        <div
          ref={scroller}
          data-slot="data-grid-scroller"
          className="relative isolate min-h-0 overflow-auto rounded-lg border border-border bg-card"
          style={{
            maxHeight: height,
            // What moves the view keeps a cell clear of the header, and shows the row after it.
            scrollPaddingTop: box.head,
            scrollPaddingBottom: rowHeights[size] * box.unit,
          }}
        >
          <table
            {...own}
            data-slot="data-grid-table"
            aria-label={label}
            aria-rowcount={total === undefined ? -1 : Math.max(total, before + rows.length) + 1}
            aria-colcount={columns.length}
            data-loading={loading ? "" : undefined}
            className={cn(
              "table-fixed border-separate border-spacing-0",
              // Grey bars are no old rows.
              loading && rows.length > 0 && "[&>tbody]:opacity-60",
            )}
            style={{
              width:
                layout.wide < 0
                  ? `${(layout.starts.at(-1) ?? 0) / 16}rem`
                  : `max(100%, ${(layout.starts.at(-1) ?? 0) / 16}rem)`,
            }}
          >
            <DataGridSheet
              view={view}
              layout={layout}
              table={table as unknown as DataTableModel<unknown>}
              columns={columns as readonly DataColumn<unknown>[]}
              rows={rows}
              before={before}
              canEdit={canEdit as never}
              scroller={scroller}
              unit={box.unit}
              loadingRows={loading ? LOADING_ROWS : 0}
              sortBy={sortBy}
              onSort={onSort}
              onMark={onMark}
              handleRef={sheet}
            />
          </table>
          {notice.message && (
            <div data-slot="data-grid-message" className="sticky start-0">
              {notice.message}
            </div>
          )}
        </div>
        {children}
        {features.map((feature) => (
          <Attached
            key={feature.id}
            feature={feature as unknown as GridFeature<unknown>}
            grid={all}
          />
        ))}
        {notice.region}
        {region}
      </div>
    </DataGridContext.Provider>
  );
}

/**
 * A sheet of cells to move through and fill in with the keyboard, as in a spreadsheet. It draws the rows and the
 * columns of a `useDataTable` that are in view, and asks for changes without holding any data.
 */
export const DataGrid = forwardRef(DataGridRender) as unknown as (<Row>(
  props: DataGridProps<Row> & RefAttributes<HTMLElement>,
) => ReactElement) & { displayName?: string };
