"use client";

import { CircleAlertIcon, CopyIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { type ForwardedRef, forwardRef, useState } from "react";
import { useDataGrid, useDataGridState } from "../../hooks/data-grid-context.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { GridRows } from "../../hooks/use-grid-rows.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import type { GridEditor } from "../../lib/data-grid-store.js";
import { Button, type ButtonProps } from "./button.js";
import {
  GridCheckboxEditor,
  GridDateEditor,
  GridLinkEditor,
  GridLongTextEditor,
  GridSelectEditor,
  GridTagsEditor,
} from "./data-grid-editing-fields.js";

/** The editors by the names that columns have in `edit`. Text and numbers are in the grid already. */
export const gridEditors: Readonly<Record<string, GridEditor>> = {
  select: GridSelectEditor,
  checkbox: GridCheckboxEditor,
  date: GridDateEditor,
  "long-text": GridLongTextEditor,
  tags: GridTagsEditor,
  link: GridLinkEditor,
};

/** The words of a DataGridNextError. */
export interface DataGridNextErrorLabels {
  /** Default "Go to next error". */
  next: string;
  /** Stands there after a press while there is none, until something changes. Default "No errors". */
  none: string;
}

export interface DataGridNextErrorOwnProps {
  /** The words, for another language. */
  labels?: Partial<DataGridNextErrorLabels> | undefined;
}

export type DataGridNextErrorProps = DataGridNextErrorOwnProps &
  Omit<ButtonProps, "children" | keyof DataGridNextErrorOwnProps>;

/** Goes to the next cell with a mistake in it, and from the last one to the first. It stands inside a DataGrid. */
export const DataGridNextError = forwardRef<HTMLElement, DataGridNextErrorProps>(
  function DataGridNextError({ labels, ...props }, ref) {
    const words = { next: "Go to next error", none: "No errors", ...labels };
    const grid = useDataGrid();
    const rows = useDataGridState((state) => state.rows);
    /** The rows that had no mistake in them. */
    const [flawless, setFlawless] = useState<unknown>(null);

    const search = () => {
      const { columns, active } = grid.getState();
      const count = rows.length * columns.length;
      const from = active ? active.row * columns.length + active.column : -1;
      // Looked for now, and not with each draw: it is every cell of the sheet.
      for (let step = 1; step <= count; step++) {
        const at = (((from + step) % count) + count) % count;
        const row = rows[Math.floor(at / columns.length)];
        const column = columns[at % columns.length];
        if (column && grid.problem(row, column)) {
          grid.focus({ id: grid.getRowId(row), column: column.id });
          return;
        }
      }
      setFlawless(rows);
      grid.announce(words.none);
    };

    return (
      <Button
        ref={ref}
        size="sm"
        variant="ghost"
        {...props}
        data-slot="data-grid-next-error"
        onClick={(event) => {
          props.onClick?.(event);
          if (!event.defaultPrevented) search();
        }}
      >
        <CircleAlertIcon aria-hidden="true" />
        {flawless === rows ? words.none : words.next}
      </Button>
    );
  },
);

/** The words of the DataGridRowButtons. Numbers come as text, written for the reader's language. */
export interface DataGridRowButtonsLabels {
  /** Names the group. Default "Rows". */
  group: string;
  /** Default "New row". */
  insert: string;
  /** "Copy row", or "Copy 3 rows". */
  duplicate: (count: string) => string;
  /** "Delete row", or "Delete 3 rows". */
  remove: (count: string) => string;
}

const rowWords: DataGridRowButtonsLabels = {
  group: "Rows",
  insert: "New row",
  duplicate: (count) => (count === "1" ? "Copy row" : `Copy ${count} rows`),
  remove: (count) => (count === "1" ? "Delete row" : `Delete ${count} rows`),
};

export interface DataGridRowButtonsOwnProps {
  /** What `useGridRows` gives. Only what it has a function for gets a button. */
  rows: Pick<GridRows<never>, "insert" | "duplicate" | "remove" | "can" | "busy" | "error">;
  /** The words, for another language. */
  labels?: Partial<DataGridRowButtonsLabels> | undefined;
  /** For the numbers. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
}

export type DataGridRowButtonsProps = DataGridRowButtonsOwnProps &
  Omit<PartProps<"div">, keyof DataGridRowButtonsOwnProps | "children">;

const deeds = [
  ["insert", PlusIcon],
  ["duplicate", CopyIcon],
  ["remove", Trash2Icon],
] as const;

/** Buttons to add a row, and to copy and delete the marked ones. They stand inside a DataGrid. */
export const DataGridRowButtons = forwardRef<HTMLElement, DataGridRowButtonsProps>(
  function DataGridRowButtons({ rows, labels, locale: ownLocale, ...props }, ref) {
    const words = { ...rowWords, ...labels };
    const { format } = new Intl.NumberFormat(useFormatLocale(ownLocale));
    const isEmpty = useDataGridState((state) => state.rows.length === 0);
    const count = useDataGridState(({ range }) =>
      range ? range.end.row - range.start.row + 1 : 1,
    );
    const { busy, error, can } = rows;
    return usePart(
      "div",
      "data-grid-row-buttons",
      "flex flex-wrap items-center gap-1",
      {
        role: "group",
        "aria-label": words.group,
        ...props,
        children: (
          <>
            {deeds.map(
              ([deed, Icon]) =>
                can[deed] && (
                  <Button
                    key={deed}
                    size="sm"
                    variant="ghost"
                    loading={busy === deed}
                    disabled={(busy !== null && busy !== deed) || (isEmpty && deed !== "insert")}
                    focusableWhenDisabled
                    onClick={rows[deed]}
                  >
                    <Icon aria-hidden="true" />
                    <span suppressHydrationWarning>
                      {deed === "insert" ? words.insert : words[deed](format(count))}
                    </span>
                  </Button>
                ),
            )}
            {/* The grid has said it aloud. */}
            {error && (
              <span
                data-slot="data-grid-row-error"
                className="px-1 text-destructive text-sm wrap-anywhere"
              >
                {error}
              </span>
            )}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
    );
  },
);
