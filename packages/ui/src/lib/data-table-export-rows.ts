import type { DataTableModel } from "../hooks/use-data-table.js";
import { type TableFileColumn, type ToCsvOptions, toCsv, toTsv } from "./table-file.js";
import {
  columnLabel,
  columnValue,
  type DataColumn,
  leafColumns,
  sortRows,
  type TableTextOptions,
} from "./table-model.js";

/** Which rows: those that are ticked, those the search and the filters leave, every one, or this page. */
export type TableExportScope = "selected" | "matching" | "all" | "page";

export interface ExportTableOptions<Row = unknown>
  extends Pick<ToCsvOptions, "separator" | "decimal" | "formulas" | "bom">,
    TableTextOptions {
  /** `"tsv"` is what spreadsheets take from the clipboard. `"json"` is one object for each row. Default `"csv"`. */
  format?: "csv" | "tsv" | "json" | undefined;
  /** Of the rows the table has. Default `"matching"`. */
  scope?: TableExportScope | undefined;
  /** Rows of your own in place of `scope`, such as all that your server has. */
  rows?: readonly Row[] | undefined;
  /** `"all"` takes the hidden columns too. Default `"visible"`. */
  columns?: "visible" | "all" | undefined;
}

/** The columns in the order they are shown, a hidden one behind the one that it follows by itself. */
export function exportColumns<Row>(
  { columns, visibleColumns }: Pick<DataTableModel<Row>, "columns" | "visibleColumns">,
  which: "visible" | "all",
  rows: readonly Row[],
): DataColumn<Row>[] {
  const shown = [...visibleColumns];
  if (which === "all") {
    const leaves = leafColumns(columns);
    leaves.forEach((column, i) => {
      if (shown.some(({ id }) => id === column.id)) return;
      const before = leaves[i - 1]?.id;
      shown.splice(shown.findIndex(({ id }) => id === before) + 1, 0, column);
    });
  }
  // A column of buttons reads nothing from its row, and would be an empty one in the file.
  const reads = ({ id, value }: DataColumn<Row>) =>
    value ||
    rows.length === 0 ||
    rows.some((row) => typeof row === "object" && row !== null && id in row);
  return shown.filter(reads);
}

/** The rows that the table has, in its order. */
export function exportRows<Row>(
  table: Pick<
    DataTableModel<Row>,
    "mode" | "rows" | "columns" | "matchingRows" | "pageRows" | "state" | "isSelected"
  >,
  scope: TableExportScope,
  { locale }: TableTextOptions = {},
): readonly Row[] {
  const { mode, rows, columns, matchingRows, pageRows, state, isSelected } = table;
  if (scope === "page") return pageRows;
  // A server has put them in order already.
  if (scope === "matching" || mode === "server") {
    return scope === "selected" ? rows.filter(isSelected) : matchingRows;
  }
  const all = sortRows(rows, columns, state.sort, { locale });
  return scope === "selected" ? all.filter(isSelected) : all;
}

/** One choice of rows, with how many that are. `undefined` when only the server knows. */
export interface ExportOffer {
  scope: TableExportScope;
  count: number | undefined;
  /** Whether the table has them, so that nothing has to be loaded. */
  here: boolean;
}

/** What can be exported without promising rows that nobody has. The most likely one comes first. */
export function exportOffers<Row>(
  table: DataTableModel<Row>,
  canLoad: boolean,
): readonly [ExportOffer, ...ExportOffer[]] {
  const { mode, rows, matchingRows, rowCount, state, isSelected } = table;
  const onServer = mode === "server";
  const isFiltered = onServer
    ? state.filters.length > 0 || state.search.trim() !== ""
    : matchingRows.length < rows.length;
  const hasMatching = !onServer || (rowCount !== undefined && rowCount <= rows.length);
  const hasAll = hasMatching && !(onServer && isFiltered);

  const ticked = rows.filter(isSelected).length;
  const everything = onServer && state.allMatching;
  const chosen = everything ? rowCount : onServer ? state.selected.length : ticked;
  const offers: ExportOffer[] = [
    { scope: "selected", count: chosen, here: everything ? hasMatching : ticked === chosen },
  ];
  if (chosen === 0) offers.pop();
  if (isFiltered) offers.push({ scope: "matching", count: rowCount, here: hasMatching });
  offers.push({
    scope: "all",
    count: !onServer ? rows.length : isFiltered ? undefined : rowCount,
    here: hasAll,
  });
  const kept = offers.filter(({ here }) => here || canLoad);
  // A server's page, called what it is.
  if (!kept.some(({ scope }) => scope !== "selected")) {
    kept.push({ scope: "page", count: rows.length, here: true });
  }
  return kept as [ExportOffer, ...ExportOffer[]];
}

/** The columns as a file wants them: a plain name, and the value instead of what the cell draws. */
const fileColumns = <Row>(columns: readonly DataColumn<Row>[]): TableFileColumn<Row>[] =>
  columns.map((column) => ({
    label: columnLabel(column),
    value: (row) => columnValue(column, row),
  }));

/**
 * A table as text, with the columns as they are shown and their values instead of what the cells draw,
 * so that a spreadsheet can add them up. For a button that does it, there is Data Table Export.
 */
export function exportTable<Row>(
  table: DataTableModel<Row>,
  {
    format = "csv",
    scope = "matching",
    rows: own,
    columns = "visible",
    locale,
    ...options
  }: ExportTableOptions<Row> = {},
): string {
  const rows = own ?? exportRows(table, scope, { locale });
  const used = exportColumns(table, columns, rows);
  if (format === "csv") return toCsv(rows, fileColumns(used), options);
  if (format === "tsv") return toTsv(rows, fileColumns(used), options);
  return JSON.stringify(
    rows.map((row) =>
      Object.fromEntries(used.map((column) => [column.id, columnValue(column, row)])),
    ),
    null,
    2,
  );
}
