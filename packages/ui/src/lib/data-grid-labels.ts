import { type TableViewLabels, tableViewLabels } from "./data-table-view.js";

/** The words of a DataGrid. Numbers come as text, written for the reader's language. */
export interface DataGridLabels
  extends Omit<TableViewLabels, "selectPage" | "selectRow" | "select"> {
  /** The name of the button in a header: "Sort by Amount". */
  sortBy: (column: string) => string;
  /** Said aloud when a range has been marked: "3 rows by 2 columns marked". */
  marked: (rows: string, columns: string) => string;
  /** Said aloud when somebody wants to write in a fixed cell. Default "This cell can't be changed". */
  fixed: string;
  /** Said aloud when a row goes while somebody writes in it. Default "The cell you wrote in is gone". */
  gone: string;
  /** Said aloud after Delete: "12 cells emptied, 2 can't be changed". `skipped` is missing when there are none. */
  emptied: (count: string, skipped: string | undefined) => string;
  /**
   * Stands at a value that couldn't be read, such as a text among numbers: "This is not a number". `kind` is
   * `"number"`, `"date"`, `"link"`, `"choice"`, `"boolean"` or what an editor of yours says.
   */
  misread: (kind: string) => string;
  /** Stands at a cell while your promise is on its way. Default "Being saved". */
  saving: string;
  /** Stands at a cell whose change was refused, with the error's message: "Not saved. The order is closed." */
  refused: (reason: string | undefined) => string;
  /**
   * Said aloud after an edit when another value came from elsewhere meanwhile, and stands at the cell until the next
   * edit: "It said 12 in the meantime".
   */
  overwritten: (value: string) => string;
}

const some = (count: string, one: string, more: string) => `${count} ${count === "1" ? one : more}`;

export const dataGridLabels: DataGridLabels = {
  ...tableViewLabels,
  sortBy: (column) => `Sort by ${column}`,
  marked: (rows, columns) =>
    `${some(rows, "row", "rows")} by ${some(columns, "column", "columns")} marked`,
  fixed: "This cell can't be changed",
  gone: "The cell you wrote in is gone",
  emptied: (count, skipped) =>
    `${some(count, "cell", "cells")} emptied${skipped ? `, ${skipped} can't be changed` : ""}`,
  misread: (kind) =>
    kind === "choice"
      ? "This is not one of the choices"
      : kind === "boolean"
        ? "This is neither yes nor no"
        : `This is not a ${kind}`,
  saving: "Being saved",
  refused: (reason) => (reason ? `Not saved. ${reason}` : "Not saved"),
  overwritten: (value) => `It said ${value} in the meantime`,
};
