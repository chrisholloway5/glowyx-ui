"use client";

import { cn } from "cn";
import {
  memo,
  type ReactNode,
  type Ref,
  type RefObject,
  useEffect,
  useImperativeHandle,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { flushSync } from "react-dom";
import type { DataTableModel } from "../../hooks/use-data-table.js";
import type { CellPosition } from "../../hooks/use-grid-cells.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useVirtualRows } from "../../hooks/use-virtual-rows.js";
import {
  type ColumnPlan,
  type GridColumns,
  planColumns,
  scrollToColumn,
} from "../../lib/data-grid-columns.js";
import {
  cellHeights,
  cellLines,
  cellRoom,
  numberCell,
  rowHeights,
} from "../../lib/data-grid-look.js";
import { sign } from "../../lib/data-grid-store.js";
import { columnLabel, type DataColumn } from "../../lib/table-model.js";
import { GridCell } from "./data-grid-cell.js";
import type { GridView } from "./data-grid-content.js";
import { GridHead, type MarkWhole } from "./data-grid-head.js";
import { Skeleton } from "./skeleton.js";

type Column = DataColumn<unknown>;
type Table = DataTableModel<unknown>;

/** The cells that a row leaves out, as one. */
const Gap = ({ columns }: { columns: number }) => (
  <td aria-hidden="true" data-slot="data-grid-gap" colSpan={columns} className="p-0" />
);

// ---- Rows.

interface GridRowProps {
  view: GridView;
  layout: GridColumns;
  plan: ColumnPlan;
  columns: readonly Column[];
  row: unknown;
  id: string;
  /** Its place among the rows that are shown, from 0. */
  at: number;
  /** How many rows there are on the pages before. */
  ahead: number;
  /** Written at its start. */
  number: string | undefined;
  canEdit: (row: unknown, column: Column) => boolean;
  isLast: boolean;
  measure: (element: Element | null) => void;
  onMark: MarkWhole;
}

/** A row listens to the grid by itself: a step draws the rows that it leaves and comes to. */
const GridRow = memo(function GridRow({
  view,
  layout,
  plan,
  columns,
  row,
  id,
  at,
  ahead,
  number,
  canEdit,
  isLast,
  measure,
  onMark,
}: GridRowProps) {
  const { store, size, lines } = view;
  const read = () => store.rowKey(at, id);
  useSyncExternalStore(store.subscribe, read, read);
  const { range } = store.getState();
  const isMarked = range !== null && at >= range.start.row && at <= range.end.row;
  return (
    <tr ref={measure} data-slot="data-grid-row" data-row={id} aria-rowindex={ahead + at + 2}>
      {number !== undefined && (
        // For the eye alone: a screen reader says the row's number itself. Shift+Space marks a row, too.
        <td
          aria-hidden="true"
          data-slot="data-grid-number"
          data-marked={isMarked ? "" : undefined}
          suppressHydrationWarning
          onClick={(event) => onMark(at, null, event.shiftKey)}
          className={cn(
            numberCell,
            "z-3 cursor-default text-xs data-marked:font-medium data-marked:text-foreground",
            cellHeights[size],
            cellLines[lines],
          )}
        >
          {number}
        </td>
      )}
      {plan.map((x, i) => {
        const column = columns[x];
        // biome-ignore lint/suspicious/noArrayIndexKey: a gap has nothing but its place.
        if (!column) return <Gap key={`gap ${i}`} columns={-x} />;
        const signs =
          store.signs(at, id, x, column.id) |
          (canEdit(row, column) ? 0 : sign.fixed) |
          (isLast ? sign.last : 0);
        return (
          <GridCell
            key={column.id}
            view={view}
            layout={layout}
            row={row}
            id={id}
            y={at}
            x={x}
            column={column}
            signs={signs}
            mark={store.markOf(id, column.id)}
          />
        );
      })}
    </tr>
  );
});

// ---- Both, and what of them is drawn.

export interface DataGridSheetHandle {
  /** Scrolls so that a cell can be seen, beside what stays. */
  reveal: (cell: CellPosition) => void;
}

export interface DataGridSheetProps {
  view: GridView;
  layout: GridColumns;
  table: Table;
  columns: readonly Column[];
  rows: readonly unknown[];
  /** How many rows there are on the pages before. */
  before: number;
  canEdit: (row: unknown, column: Column) => boolean;
  scroller: RefObject<HTMLElement | null>;
  /** How many px of the page one px at the usual size of text is. */
  unit: number;
  /** The rows until the browser has measured. */
  firstRows: number;
  /** Rows of grey bars while the first ones are on their way. */
  loadingRows: number;
  sortBy: (column: string) => string;
  onSort: (column: string, add: boolean) => void;
  onMark: MarkWhole;
  handleRef: Ref<DataGridSheetHandle>;
}

/** An empty row in place of those that aren't drawn. */
const Space = ({ height }: { height: number }) => (
  // biome-ignore lint/a11y/noAriaHiddenOnFocusable: it never has the focus
  <tr aria-hidden="true" data-slot="data-grid-space">
    <td data-slot="data-grid-space-cell" className="p-0" style={{ height }} />
  </tr>
);

/** A server and a test have no widths. So many px are drawn there. */
const USUAL_VIEW = 1200;

/** The columns, the header and the rows of a grid: those in view, and those with the focus. */
export const DataGridSheet = memo(function DataGridSheet({
  view,
  layout,
  table,
  columns,
  rows,
  before: ahead,
  canEdit,
  scroller,
  unit,
  firstRows,
  loadingRows,
  sortBy,
  onSort,
  onMark,
  handleRef,
}: DataGridSheetProps) {
  const { store, features, size, hasNumbers, count } = view;
  const { getRowId } = table;
  const read = () => store.getState().active;
  const active = useSyncExternalStore(store.subscribe, read, read);
  const readRange = () => store.getState().range;
  const range = useSyncExternalStore(store.subscribe, readRange, readRange);

  const { items, before, after, scrollToIndex } = useVirtualRows({
    count: rows.length,
    getKey: (index) => getRowId(rows[index]),
    estimate: rowHeights[size] * unit,
    initialCount: firstRows,
    scroller,
    // The one with the focus has to stay in the page, or the focus is gone.
    keep: active ? [active.row] : [],
  });

  const [port, setPort] = useState({ scroll: 0, width: USUAL_VIEW });
  const planned = (scroll: number, width: number) =>
    planColumns(layout, scroll, width, active?.column ?? -1).join();
  const key = planned(port.scroll, port.width);
  // The same list for as long as the same columns are drawn, so that no row draws for a small step.
  const plan = useMemo<ColumnPlan>(() => (key ? key.split(",").map(Number) : []), [key]);

  /** Where the scroller is. `isNow` draws in this frame: one later would show the empty space first. */
  const look = useStableCallback((isNow: boolean) => {
    const element = scroller.current;
    if (!element?.clientWidth) return;
    const next = {
      scroll: Math.abs(element.scrollLeft) / unit,
      width: element.clientWidth / unit,
    };
    if (planned(next.scroll, next.width) === key) return;
    if (isNow) flushSync(() => setPort(next));
    else setPort(next);
  });
  // After each other layout. The refs of what is around this part aren't set in a layout effect yet.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the layout is what it waits for
  useEffect(() => look(false), [layout, unit, look]);
  useEffect(() => {
    const element = scroller.current;
    const onScroll = () => look(true);
    element?.addEventListener("scroll", onScroll, { passive: true });
    return () => element?.removeEventListener("scroll", onScroll);
  }, [scroller, look]);

  useImperativeHandle(handleRef, () => ({
    reveal({ row, column }) {
      const element = scroller.current;
      if (!element) return;
      if (row >= 0) scrollToIndex(row, { align: "nearest" });
      const now = Math.abs(element.scrollLeft);
      const to = scrollToColumn(layout, column, now / unit, element.clientWidth / unit) * unit;
      if (Math.abs(to - now) < 1) return;
      element.scrollLeft = getComputedStyle(element).direction === "rtl" ? -to : to;
    },
  }));

  // ---- What the header says of the sort and of where somebody is.

  const { sort } = table.state;
  const readsTable = features.some(({ head, headProps }) => head || headProps);

  const drawn: ReactNode[] = [];
  for (const [i, { index, key: id, gap, measure }] of items.entries()) {
    const room = i === 0 ? before : gap;
    if (room > 0) drawn.push(<Space key={`space ${id}`} height={room} />);
    drawn.push(
      <GridRow
        key={id}
        view={view}
        layout={layout}
        plan={plan}
        columns={columns}
        row={rows[index]}
        id={String(id)}
        at={index}
        ahead={ahead}
        number={hasNumbers ? count(ahead + index + 1) : undefined}
        canEdit={canEdit}
        isLast={index > 0 && index === rows.length - 1}
        measure={measure}
        onMark={onMark}
      />,
    );
  }

  const isEmpty = rows.length === 0;
  return (
    <>
      <colgroup>
        {hasNumbers && <col style={{ width: `${(layout.starts[0] ?? 0) / 16}rem` }} />}
        {columns.map(({ id }, at) => (
          <col
            key={id}
            style={
              at === layout.wide
                ? undefined
                : { width: `${((layout.starts[at + 1] ?? 0) - (layout.starts[at] ?? 0)) / 16}rem` }
            }
          />
        ))}
      </colgroup>
      <thead data-slot="data-grid-header">
        <tr aria-rowindex={1}>
          {hasNumbers && (
            // biome-ignore lint/a11y/noAriaHiddenOnFocusable: it never has the focus, and Ctrl+A does the same
            <th
              aria-hidden="true"
              data-slot="data-grid-number"
              onClick={() => onMark(null, null, false)}
              className={cn(numberCell, "top-0 z-7", cellHeights[size], cellLines[view.lines])}
            />
          )}
          {plan.map((x, i) => {
            const column = columns[x];
            // biome-ignore lint/suspicious/noArrayIndexKey: a gap has nothing but its place.
            if (!column) return <Gap key={`gap ${i}`} columns={-x} />;
            return (
              <GridHead
                key={column.id}
                view={view}
                layout={layout}
                column={column}
                x={x}
                isActive={active?.row === -1 && active.column === x}
                isMarked={
                  range
                    ? x >= range.start.column && x <= range.end.column
                    : active !== null && active.column === x
                }
                sort={sort.find((each) => each.column === column.id)?.direction}
                isFirstSort={sort[0]?.column === column.id}
                sortName={sortBy(columnLabel(column))}
                table={readsTable ? table : undefined}
                onSort={onSort}
                onMark={onMark}
              />
            );
          })}
        </tr>
      </thead>
      <tbody data-slot="data-grid-body">
        {drawn}
        {after > 0 && <Space height={after} />}
        {isEmpty &&
          Array.from({ length: loadingRows }, (_, y) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: they are all alike
            // biome-ignore lint/a11y/noAriaHiddenOnFocusable: they never have the focus
            <tr key={`loading ${y}`} aria-hidden="true" data-slot="data-grid-loading">
              {hasNumbers && (
                <td
                  data-slot="data-grid-number"
                  className={cn(numberCell, cellLines[view.lines])}
                />
              )}
              {plan.map((x, i) => (
                <td
                  // biome-ignore lint/suspicious/noArrayIndexKey: as above
                  key={i}
                  data-slot="data-grid-loading-cell"
                  colSpan={x < 0 ? -x : undefined}
                  className={cn("p-0", cellHeights[size], cellRoom[size], cellLines[view.lines])}
                >
                  {x >= 0 && <Skeleton className="h-3 w-3/5" />}
                </td>
              ))}
            </tr>
          ))}
      </tbody>
    </>
  );
});
