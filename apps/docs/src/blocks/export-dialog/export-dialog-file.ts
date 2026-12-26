import { type TableFileColumn, toCsv } from "glowyx-ui";
import type { ExportColumn, Row } from "./export-dialog-data";

export type FileFormat = "spreadsheet" | "programs" | "json";

export interface FileOptions {
  /** Whose numbers and dates the spreadsheet will expect. */
  locale: string;
  /** Whose clock a moment is written by, in the form for spreadsheets. */
  timeZone?: string | undefined;
}

/** What a region puts between a number and its decimals. */
export const decimalOf = (locale: string) =>
  new Intl.NumberFormat(locale).formatToParts(1.5).find(({ type }) => type === "decimal")?.value ===
  ","
    ? ","
    : ".";

const twoDigits = { day: "2-digit", month: "2-digit", year: "numeric" } as const;

/** A day or a moment as the region writes it: all the digits of the year, and none of its own script. */
function dateFor({ locale, timeZone }: FileOptions, kind: "day" | "moment") {
  return new Intl.DateTimeFormat(`${locale.replace(/-u-.*$/, "")}-u-nu-latn-ca-gregory`, {
    ...twoDigits,
    ...(kind === "day" ? { timeZone: "UTC" } : { timeZone, hour: "2-digit", minute: "2-digit" }),
  });
}

/**
 * A number that is a name: with so many digits, or with a zero in front, a spreadsheet would change it. A
 * tab in front keeps it a text, and isn't seen in the cell.
 */
const isName = (text: string) => /^(0\d+|\d{12,})$/.test(text);
/** `toCsv` takes every tab for the beginning of a formula. Before digits alone it is none. */
const guardedName = /(^|[,;])"'(\t\d+")/gm;

/**
 * The file's text. The look at its first lines is made by this as well, from fewer rows, so that the two
 * can't differ.
 */
export function textOf(
  rows: readonly Row[],
  columns: readonly ExportColumn[],
  format: FileFormat,
  options: FileOptions,
): string {
  if (format === "json") {
    const all = rows.map((row) =>
      Object.fromEntries(columns.map(({ id }) => [id, row[id] ?? null])),
    );
    return `${JSON.stringify(all, null, 2)}\n`;
  }
  const isSheet = format === "spreadsheet";
  const [day, moment] = [dateFor(options, "day"), dateFor(options, "moment")];
  const used = columns.map(
    ({ id, label, kind }): TableFileColumn<Row> => ({
      label: isSheet ? label : id,
      value: (row) => {
        const value = row[id] ?? null;
        if (value === null || typeof value === "number" || !isSheet) {
          return kind === "moment" && value !== null ? new Date(value).toISOString() : value;
        }
        if (kind === "day") return day.format(new Date(`${value}T00:00:00Z`));
        if (kind === "moment") return moment.format(new Date(value));
        return isName(value) ? `\t${value}` : value;
      },
    }),
  );
  if (!isSheet) return toCsv(rows, used, { bom: false, formulas: "keep" });
  const decimal = decimalOf(options.locale);
  const text = toCsv(rows, used, { decimal, separator: decimal === "," ? ";" : "," });
  return text.replace(guardedName, '$1"$2');
}

/** What the browser is told that the file is, and how its name ends. */
export const kindOf = (format: FileFormat) =>
  format === "json"
    ? { type: "application/json", ending: "json" }
    : { type: "text/csv;charset=utf-8", ending: "csv" };

/** About how large the whole file will be, from a few of its rows. */
export function sizeOf(few: string, none: string, rows: number, count: number): number {
  const bytes = (text: string) => new TextEncoder().encode(text).length;
  const head = bytes(none);
  return rows === 0 ? head : head + ((bytes(few) - head) / rows) * count;
}
