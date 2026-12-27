"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef, type ReactNode } from "react";
import { useDataGridState } from "../../hooks/data-grid-context.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";

/** The words of a DataGridStatus. Numbers come as text, written for the reader's language. */
export interface DataGridStatusLabels {
  /** How many rows are shown: "340 rows", or "12 of 340 rows" when `total` is there and others are hidden. */
  rows: (count: string, total: string | undefined) => string;
  /** How many cells are marked: "6 cells marked". */
  cells: (count: string) => string;
}

const defaultLabels: DataGridStatusLabels = {
  rows: (count, total) =>
    `${total ? `${count} of ${total}` : count} ${(total ?? count) === "1" ? "row" : "rows"}`,
  cells: (count) => `${count} cells marked`,
};

export interface DataGridStatusOwnProps {
  /** How many rows there are in all, when a filter hides some of them. */
  total?: number | undefined;
  /** The words, for another language. */
  labels?: Partial<DataGridStatusLabels> | undefined;
  /** For the numbers. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** Stands at the end, such as sums or a button. */
  children?: ReactNode | undefined;
}

export type DataGridStatusProps = DataGridStatusOwnProps &
  Omit<PartProps<"div">, keyof DataGridStatusOwnProps>;

/** The line below a DataGrid: how many rows there are and how many cells are marked, and room for more. */
export const DataGridStatus = forwardRef<HTMLElement, DataGridStatusProps>(function DataGridStatus(
  { total, labels, locale: ownLocale, children, ...props },
  ref,
) {
  const words = { ...defaultLabels, ...labels };
  const { format } = new Intl.NumberFormat(useFormatLocale(ownLocale));
  const rows = useDataGridState((state) => state.rows.length);
  const cells = useDataGridState(({ range }) =>
    range ? (range.end.row - range.start.row + 1) * (range.end.column - range.start.column + 1) : 0,
  );
  const isPart = total !== undefined && total !== rows;
  return usePart(
    "div",
    "data-grid-status",
    // As high with one line as with a button in it, so that nothing jumps.
    cn("flex min-h-10 flex-wrap items-center gap-x-4 gap-y-1 px-2 text-muted-foreground text-sm"),
    {
      ...props,
      children: (
        <>
          <span data-slot="data-grid-status-rows" suppressHydrationWarning>
            {words.rows(format(rows), isPart ? format(total) : undefined)}
          </span>
          {/* The grid says it aloud by itself. */}
          <span data-slot="data-grid-status-cells" suppressHydrationWarning>
            {cells > 1 && words.cells(format(cells))}
          </span>
          {children && (
            <div
              data-slot="data-grid-status-end"
              className="ms-auto flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1"
            >
              {children}
            </div>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
});
