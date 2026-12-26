"use client";

import { cn } from "cn";
import {
  BracesIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  FileSpreadsheetIcon,
  LoaderCircleIcon,
  PrinterIcon,
  XIcon,
} from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import type { DataTableModel } from "../../hooks/use-data-table.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { usePrint } from "../../hooks/use-print.js";
import { useTimeout } from "../../hooks/use-timeout.js";
import { copyText } from "../../lib/copy-text.js";
import {
  type ExportTableOptions,
  exportColumns,
  exportOffers,
  exportRows,
  exportTable,
  type TableExportScope,
} from "../../lib/data-table-export-rows.js";
import { downloadFile } from "../../lib/download-file.js";
import {
  columnLabel,
  columnValue,
  type DataColumn,
  type DataTableState,
} from "../../lib/table-model.js";
import { Button, type ButtonProps } from "./button.js";
import { IconButton } from "./icon-button.js";
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "./menu.js";

export { type ExportTableOptions, exportTable, type TableExportScope };

/** A form of your own beside the built-in ones. */
export interface TableExportFormat<Row> {
  id: string;
  label: string;
  icon?: ReactNode | undefined;
  /** Does the work. While its promise is on its way the button says so, and a rejection shows the error. */
  run: (
    rows: readonly Row[],
    columns: readonly DataColumn<Row>[],
    options: {
      /** With the day and without an ending. */
      fileName: string;
      /** Aborted when somebody cancels. */
      signal: AbortSignal;
    },
  ) => void | Promise<void>;
}

/** The words of a DataTableExport. Numbers come as text, written for the reader's language. */
export interface DataTableExportLabels {
  /** Names the choice of rows. Default `"Rows"`. */
  rows: string;
  /** Default `"14 chosen"`. `count` is `undefined` when only the server knows it, here and below. */
  selected: (count: string | undefined) => string;
  /** Default `"340 that match"`. */
  matching: (count: string | undefined) => string;
  /** Default `"All 2,100"`. */
  all: (count: string | undefined) => string;
  /** The rows of a server's page, when there is nothing to load the others with. Default `"25 on this page"`. */
  page: (count: string | undefined) => string;
  /** So many rows. Stands above the formats. Default `"340 rows"`. */
  count: (count: string | undefined, rows: number | undefined) => string;
  /** Default `"CSV file"`. */
  csv: string;
  /** Default `"TSV file"`. */
  tsv: string;
  /** Default `"JSON file"`. */
  json: string;
  /** Default `"Copy"`. */
  copy: string;
  /** Default `"Print"`. */
  print: string;
  /** While the rows are loaded or a format of yours works. Default `"Exporting"`. */
  working: string;
  /** Default `"Cancel export"`. */
  cancel: string;
  /** Default `"Export cancelled"`. */
  cancelled: string;
  /** What was made: a file's name, or the label of a format of yours. Default `"orders-2026-03-14.csv, 340 rows"`. */
  done: (name: string, rows: string) => string;
  /** Default `"340 rows copied"`. */
  copied: (rows: string) => string;
  /** The browser didn't let it copy. Default `"The browser didn't allow copying."` */
  refused: string;
  /** What went wrong otherwise. Default `"The export didn't work. Try again."` */
  error: string | ((error: unknown) => string);
}

const defaultLabels: DataTableExportLabels = {
  rows: "Rows",
  selected: (count) => (count ? `${count} chosen` : "All chosen"),
  matching: (count) =>
    count ? `${count} that ${count === "1" ? "matches" : "match"}` : "All that match",
  all: (count) => (count ? `All ${count}` : "All of them"),
  page: (count) => `${count} on this page`,
  count: (count, rows) => (count ? `${count} ${rows === 1 ? "row" : "rows"}` : "All rows"),
  csv: "CSV file",
  tsv: "TSV file",
  json: "JSON file",
  copy: "Copy",
  print: "Print",
  working: "Exporting",
  cancel: "Cancel export",
  cancelled: "Export cancelled",
  done: (name, rows) => `${name}, ${rows}`,
  copied: (rows) => `${rows} copied`,
  refused: "The browser didn't allow copying.",
  error: "The export didn't work. Try again.",
};

type BuiltIn = "csv" | "tsv" | "json" | "copy" | "print";

export interface DataTableExportOwnProps<Row>
  extends Pick<ExportTableOptions, "separator" | "decimal"> {
  /** What `useDataTable` gives. */
  table: DataTableModel<Row>;
  /**
   * The file's name, to which the day and the ending are added, or a function that is given the day,
   * `"2026-03-14"`. Default `"table"`.
   */
  fileName?: string | ((day: string) => string) | undefined;
  /** What people can choose from, in order. Default `["csv", "copy", "print"]`. */
  formats?: readonly (BuiltIn | TableExportFormat<Row>)[] | undefined;
  /** Which rows. `"choose"` asks when there is a choice. Default `"choose"`. */
  scope?: "choose" | Exclude<TableExportScope, "page"> | undefined;
  /** `"all"` takes the hidden columns too. Default `"visible"`. */
  columns?: "visible" | "all" | undefined;
  /**
   * Fetches the rows for a table in `"server"` mode, in the order of `state.sort`. It gets the state
   * without pages, and without the search and the filters when all or the chosen rows are wanted. Without it
   * only the rows of the page are offered.
   */
  loadAll?:
    | ((
        state: DataTableState,
        options: { scope: TableExportScope; signal: AbortSignal },
      ) => Promise<readonly Row[]>)
    | undefined;
  /** The button's words. Default `"Export"`. */
  label?: string | undefined;
  /** `false` leaves only the icon, and the words in a tooltip. Default `true`. */
  showLabel?: boolean | undefined;
  /** How much the button stands out. Default `"outline"`. */
  variant?: "default" | "secondary" | "outline" | "ghost" | undefined;
  /** The height: 32, 40 or 44px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The words, for another language. */
  labels?: Partial<DataTableExportLabels> | undefined;
  /** For the numbers and days people read. A file has them plain. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** Styles the element around the button and its message. */
  className?: string | undefined;
}

export type DataTableExportProps<Row> = DataTableExportOwnProps<Row> &
  Omit<ButtonProps, keyof DataTableExportOwnProps<Row> | "children" | "loading" | "ref" | "render">;

const icons = {
  csv: FileSpreadsheetIcon,
  tsv: FileSpreadsheetIcon,
  json: BracesIcon,
  copy: CopyIcon,
  print: PrinterIcon,
};

/** The browser's day, as files are named everywhere: "2026-03-14". */
function today(): string {
  const now = new Date();
  const two = (number: number) => String(number).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** Settles with the promise, or as soon as somebody cancels: a request may not know the signal. */
const untilAborted = <T,>(promise: Promise<T>, signal: AbortSignal) =>
  new Promise<T>((resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
    promise.then(resolve, reject);
  });

/** What is on paper: all rows, drawn as in the table. The browser repeats the header on every sheet. */
function PrintedTable<Row>({
  table,
  rows,
  columns,
  locale,
}: {
  table: DataTableModel<Row>;
  rows: readonly Row[];
  columns: readonly DataColumn<Row>[];
  locale: Intl.LocalesArgument;
}) {
  const days = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
  const alignment = { start: "text-start", center: "text-center", end: "text-end tabular-nums" };
  const draw = (column: DataColumn<Row>, row: Row): ReactNode => {
    const value = columnValue(column, row);
    if (column.cell) return column.cell(row, { id: table.getRowId(row), column, value, table });
    return value instanceof Date ? days.format(value) : String(value ?? "");
  };
  return (
    <table data-slot="data-table-export-sheet" className="w-full border-collapse text-xs">
      <thead data-slot="data-table-export-head">
        <tr>
          {columns.map((column) => (
            <th
              key={column.id}
              scope="col"
              data-slot="data-table-export-cell"
              className={cn(
                "border-foreground border-b px-2 py-1 align-bottom font-semibold",
                alignment[column.align ?? "start"],
              )}
            >
              {columnLabel(column)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr
            key={table.getRowId(row)}
            data-slot="data-table-export-row"
            className="break-inside-avoid"
          >
            {columns.map((column) => (
              <td
                key={column.id}
                data-slot="data-table-export-cell"
                className={cn(
                  "border-border border-b px-2 py-1 align-top wrap-break-word",
                  alignment[column.align ?? "start"],
                )}
              >
                {draw(column, row)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Thrown when the text was there and the browser wouldn't take it. */
class Refused extends Error {}

const Export = forwardRef(function DataTableExport<Row>(
  {
    table,
    fileName = "table",
    formats = ["csv", "copy", "print"],
    scope: wanted = "choose",
    columns: which = "visible",
    loadAll,
    separator,
    decimal,
    label = "Export",
    showLabel = true,
    variant = "outline",
    size = "md",
    labels,
    locale: localeProp,
    className,
    ...props
  }: DataTableExportProps<Row>,
  ref: ForwardedRef<HTMLElement>,
) {
  const words = { ...defaultLabels, ...labels };
  const locale = useFormatLocale(localeProp);
  const numbers = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const write = (count: number | undefined) =>
    count === undefined ? undefined : numbers.format(count);

  const button = useRef<HTMLElement>(null);
  const merged = useMergedRefs<HTMLElement>(button, ref);
  const { announce, region } = useAnnounce({ delay: 300 });
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<TableExportScope | null>(null);

  const possible = exportOffers(table, loadAll !== undefined);
  // "matching" without a filter is all there is.
  const fixed =
    possible.find(({ scope }) => scope === wanted) ??
    possible.find(({ scope }) => scope !== "selected");
  const offers = wanted === "choose" ? possible : [fixed ?? possible[0]];
  const offer = offers.find(({ scope }) => scope === picked) ?? offers[0] ?? possible[0];
  const isNothing = offer.count === 0 || (wanted === "selected" && offer.scope !== "selected");
  const chosen = wanted === "selected" ? table.state.selected.length : 0;

  // ---- Paper.

  const [paper, setPaper] = useState<{ rows: readonly Row[]; title: string } | null>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const next = useRef<typeof paper>(null);
  const { print, printing } = usePrint(sheet, {
    title: paper?.title,
    onBefore: () => setPaper(next.current),
  });
  const [wasPrinting, setWasPrinting] = useState(false);
  if (printing !== wasPrinting) {
    setWasPrinting(printing);
    // Two thousand rows are nothing to keep in the page.
    if (!printing) setPaper(null);
  }

  // ---- The work.

  const [isDone, setIsDone] = useState(false);
  const { start: rest } = useTimeout(() => setIsDone(false), null);

  const { run, pending, error, reset, cancel } = useAsyncAction<
    string,
    [BuiltIn | TableExportFormat<Row>]
  >(
    async ({ signal }, format: BuiltIn | TableExportFormat<Row>) => {
      const day = today();
      const name = typeof fileName === "function" ? fileName(day) : `${fileName}-${day}`;
      const { scope, here } = offer;

      const load = (): readonly Row[] | Promise<readonly Row[]> => {
        if (here || !loadAll) return exportRows(table, scope, { locale: localeProp });
        const { state, isSelected } = table;
        const isWhole = scope === "all" || (scope === "selected" && !state.allMatching);
        const query: DataTableState = { ...state, page: 1, pageSize: "all" };
        if (isWhole) Object.assign(query, { search: "", filters: [] });
        announce(words.working);
        const loaded = untilAborted(loadAll(query, { scope, signal }), signal);
        // Also from an app that sends all rows whatever it is asked for.
        return scope === "selected" ? loaded.then((all) => all.filter(isSelected)) : loaded;
      };
      const textOf = (rows: readonly Row[], as: ExportTableOptions["format"]) =>
        exportTable(table, { format: as, rows, columns: which, separator, decimal });
      const countOf = (rows: readonly Row[]) => words.count(write(rows.length), rows.length);

      const found = load();
      if (format === "copy") {
        // Handed over in the press itself: after waiting, Safari refuses.
        let rows: readonly Row[] = [];
        let failure: unknown;
        const text = (all: readonly Row[]) => {
          rows = all;
          return textOf(all, "tsv");
        };
        const source =
          found instanceof Promise
            ? () =>
                found.then(text).catch((error) => {
                  failure = error;
                  throw error;
                })
            : text(found);
        const isCopied = await copyText(source, { near: button.current ?? undefined });
        if (!isCopied) throw failure ?? new Refused();
        return words.copied(countOf(rows));
      }

      const rows = await found;
      if (signal.aborted) return "";
      if (format === "print") {
        next.current = { rows, title: name };
        await print();
        return "";
      }
      if (typeof format === "string") {
        downloadFile(textOf(rows, format), `${name}.${format}`);
        return words.done(`${name}.${format}`, countOf(rows));
      }
      const work = Promise.resolve(
        format.run(rows, exportColumns(table, which, rows), { fileName: name, signal }),
      );
      await untilAborted(work, signal);
      return words.done(format.label, countOf(rows));
    },
    {
      onSuccess: (message) => {
        setOpen(false);
        announce(message);
        if (!message) return;
        setIsDone(true);
        rest(2000);
      },
      onError: () => {
        setOpen(false);
        announce("");
      },
    },
  );

  const message = error
    ? error instanceof Refused
      ? words.refused
      : typeof words.error === "function"
        ? words.error(error)
        : words.error
    : null;

  const Icon = pending ? LoaderCircleIcon : isDone ? CheckIcon : DownloadIcon;
  const icon = (
    <Icon
      aria-hidden="true"
      data-slot="data-table-export-icon"
      className={cn(
        pending && "animate-spin motion-reduce:animate-none",
        // On a filled button it has the button's own colour.
        isDone && variant !== "default" && "text-success forced-colors:text-inherit",
      )}
    />
  );
  const shared = {
    ...props,
    ref: merged,
    variant,
    size,
    "aria-busy": pending || undefined,
  };

  return (
    <div
      data-slot="data-table-export"
      data-state={pending ? "working" : message ? "error" : isDone ? "done" : "default"}
      className={cn("relative inline-flex max-w-full flex-wrap items-center gap-2", className)}
    >
      <Menu
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) return;
          setPicked(null);
          if (!pending) reset();
        }}
      >
        <MenuTrigger
          render={
            showLabel ? (
              <Button {...shared}>
                {icon}
                <span data-slot="data-table-export-label">{label}</span>
              </Button>
            ) : (
              <IconButton {...shared} label={label}>
                {icon}
              </IconButton>
            )
          }
        />
        <MenuContent align="end" className="min-w-44">
          {pending ? (
            <MenuGroup>
              <MenuGroupLabel>{words.working}</MenuGroupLabel>
              <MenuItem
                onClick={() => {
                  cancel();
                  announce(words.cancelled);
                }}
              >
                <XIcon aria-hidden="true" />
                {words.cancel}
              </MenuItem>
            </MenuGroup>
          ) : (
            <>
              {offers.length > 1 && (
                <>
                  <MenuRadioGroup value={offer.scope} onValueChange={setPicked}>
                    <MenuGroupLabel>{words.rows}</MenuGroupLabel>
                    {offers.map(({ scope, count }) => (
                      <MenuRadioItem key={scope} value={scope}>
                        {words[scope](write(count))}
                      </MenuRadioItem>
                    ))}
                  </MenuRadioGroup>
                  <MenuSeparator />
                </>
              )}
              <MenuGroup>
                <MenuGroupLabel>
                  {isNothing
                    ? // Chosen on other pages that nobody can load, or none at all.
                      words.count(write(chosen), chosen)
                    : offer.scope === "page"
                      ? words.page(write(offer.count))
                      : words.count(write(offer.count), offer.count)}
                </MenuGroupLabel>
                {formats.map((format) => {
                  const isOurs = typeof format === "string";
                  const Shape = isOurs ? icons[format] : null;
                  return (
                    <MenuItem
                      key={isOurs ? format : format.id}
                      disabled={isNothing}
                      onClick={() => void run(format)}
                    >
                      {Shape ? <Shape aria-hidden="true" /> : !isOurs && format.icon}
                      {isOurs ? words[format] : format.label}
                    </MenuItem>
                  );
                })}
              </MenuGroup>
            </>
          )}
        </MenuContent>
      </Menu>
      {message !== null && (
        <p
          role="alert"
          data-slot="data-table-export-error"
          className="min-w-0 text-destructive text-sm wrap-anywhere forced-colors:font-semibold"
        >
          {message}
        </p>
      )}
      {region}
      {paper &&
        createPortal(
          <div
            ref={sheet}
            data-slot="data-table-export-paper"
            className="hidden bg-background text-foreground print:block"
          >
            <PrintedTable
              table={table}
              rows={paper.rows}
              columns={exportColumns(table, which, paper.rows)}
              locale={locale}
            />
          </div>,
          document.body,
        )}
    </div>
  );
});

/**
 * A menu that saves, copies or prints the rows of a table, with the columns as they are shown. It says
 * how many rows that is, and offers none that it can't get.
 */
// forwardRef loses the type of the rows, so that `loadAll` and a format would not know what they get.
export const DataTableExport = Export as <Row>(
  props: DataTableExportProps<Row> & RefAttributes<HTMLElement>,
) => ReactElement;
