"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from "lucide-react";
import {
  type CSSProperties,
  type HTMLAttributes,
  type MouseEvent,
  memo,
  type ReactNode,
} from "react";
import type { DataTableModel } from "../../hooks/use-data-table.js";
import type { GridColumns } from "../../lib/data-grid-columns.js";
import { cellFrame, cellHeights, cellLines, cellRoom, pinOf } from "../../lib/data-grid-look.js";
import type { DataColumn } from "../../lib/table-model.js";
import type { GridView } from "./data-grid-content.js";

type Column = DataColumn<unknown>;
type Table = DataTableModel<unknown>;

/** What a press on a header or a row's number marks: that column, that row, or all with both `null`. */
export type MarkWhole = (row: number | null, column: number | null, extend: boolean) => void;

const sortIcons = {
  ascending: ArrowUpIcon,
  descending: ArrowDownIcon,
  none: ArrowUpDownIcon,
};

/** What a press on a header does by itself. */
const controls = "a,button,input,select,textarea,label,[role=button],[role=menuitem]";

export interface GridHeadProps {
  view: GridView;
  layout: GridColumns;
  column: Column;
  x: number;
  /** Only the active one is a Tab stop. */
  isActive: boolean;
  /** Whether cells of it are marked. */
  isMarked: boolean;
  sort: "ascending" | "descending" | undefined;
  /** Of several columns that the rows are sorted by, ARIA wants only the first to say so. */
  isFirstSort: boolean;
  /** The name of the button that sorts. */
  sortName: string;
  /** Only when a feature draws in headers: any change of the table then draws them again. */
  table: Table | undefined;
  onSort: (column: string, add: boolean) => void;
  onMark: MarkWhole;
}

/** A header cell: a press marks its column, and a button of its own sorts by it. */
export const GridHead = memo(function GridHead({
  view,
  layout,
  column,
  x,
  isActive,
  isMarked,
  sort,
  isFirstSort,
  sortName,
  table,
  onSort,
  onMark,
}: GridHeadProps) {
  const { features, size, lines } = view;
  const nameId = `${view.id}-head-${x}`;
  const pin = pinOf(layout, x);
  const Icon = sortIcons[sort ?? "none"];
  let attributes: HTMLAttributes<HTMLTableCellElement> & Record<`data-${string}`, unknown> = {
    "data-slot": "data-grid-head",
    "data-grid-cell": `-1:${x}`,
    "data-column": column.id,
    "data-active": isActive ? "" : undefined,
    "data-marked": isMarked ? "" : undefined,
    "data-pin": pin?.side,
    tabIndex: isActive ? 0 : -1,
    "aria-colindex": x + 1,
    "aria-sort": isFirstSort ? sort : undefined,
    // Without the button in it, which is said when people come to it.
    "aria-labelledby": nameId,
    style: pin?.style as CSSProperties | undefined,
    onClick(event: MouseEvent<HTMLTableCellElement>) {
      const target = event.target as Element;
      const isOwn = event.currentTarget.contains(target) && !target.closest(controls);
      if (isOwn && !event.defaultPrevented) onMark(null, x, event.shiftKey);
    },
    className: cn(
      "sticky top-0 cursor-default select-none bg-muted p-0 text-start align-middle font-medium text-muted-foreground data-marked:text-foreground forced-colors:data-marked:underline",
      // Over what hangs out of a cell while the rows scroll.
      pin ? "z-7" : "z-6",
      cellHeights[size],
      cellLines[lines],
      pin?.line,
      cellFrame,
    ),
  };
  if (table) {
    for (const { headProps } of features) {
      const more = headProps?.(column, table);
      if (more) attributes = mergeProps<"th">(attributes, more) as typeof attributes;
    }
  }
  return (
    <th scope="col" {...attributes}>
      <div
        data-slot="data-grid-head-line"
        className={cn(
          "flex min-w-0 items-center gap-1",
          cellRoom[size],
          column.align === "end" && "justify-end",
          column.align === "center" && "justify-center",
        )}
      >
        <span
          id={nameId}
          data-slot="data-grid-head-name"
          className="wrap-break-word min-w-0 py-1 leading-tight"
        >
          {column.header}
        </span>
        {column.sortable && (
          <button
            type="button"
            aria-label={sortName}
            data-slot="data-grid-sort"
            data-sort={sort}
            onClick={(event) => onSort(column.id, event.shiftKey)}
            className="grid size-6 shrink-0 cursor-(--glowyx-cursor-action,pointer) place-items-center rounded-sm text-muted-foreground transition-colors duration-150 hover:bg-background hover:text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring data-sort:text-foreground motion-reduce:transition-none [&>svg]:size-3.5"
          >
            <Icon aria-hidden="true" />
          </button>
        )}
        {table && features.map(({ id, head }) => <Part key={id}>{head?.(column, table)}</Part>)}
      </div>
    </th>
  );
});

const Part = ({ children }: { children?: ReactNode }) => children;
