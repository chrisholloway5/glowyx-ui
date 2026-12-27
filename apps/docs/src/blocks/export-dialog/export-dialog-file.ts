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

const days = { day: "2-digit", month: "2-digit", year: "numeric" } as const;
const times = { hour: "2-digit", minute: "2-digit" } as const;

/**
 * How a spreadsheet of the region reads a day or a moment: all the digits of the year, none of its own
 * script, and between the day and the time a space. With a comma there, with the narrow space before "AM" or
 * with the marks that Arabic puts between the numbers, Excel takes it for a text and can't sort it.
 */
function dateFor({ locale, timeZone }: FileOptions, kind: "day" | "moment") {
  const region = `${locale.replace(/-u-.*$/, "")}-u-nu-latn-ca-gregory`;
  const zone = kind === "day" ? "UTC" : timeZone;
  const parts = (kind === "day" ? [days] : [days, times]).map(
    (part) => new Intl.DateTimeFormat(region, { ...part, timeZone: zone }),
  );
  return (value: string) => {
    const date = new Date(kind === "day" ? `${value}T00:00:00Z` : value);
    // What is no date is left as it came: one bad row mustn't take the file from all the others.
    if (Number.isNaN(date.getTime())) return value;
    return parts
      .map((part) => part.format(date))
      .join(" ")
      .replace(/[\u200e\u200f\u061c]/g, "")
      .replace(/\s/g, " ");
  };
}

/** The same everywhere, or as it came where it is no moment. */
function utcOf(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toISOString();
}

/** A short whole number, which a spreadsheet leaves as it is. */
const isPlain = (text: string) => /^(0|[1-9]\d{0,10})$/.test(text);
/**
 * A text of digits that is a name: of "0034…" or 18 digits a spreadsheet would make another number, of "1-2"
 * the first of February, of "1.10" 1.1 and of "12E4" 120000. A tab in front keeps it a text.
 */
const isName = (text: string) =>
  /^\d[\d.,:/\-\s]*%?$|^\d+(\.\d+)?e[+-]?\d+$/i.test(text) && !isPlain(text);
/** `toCsv` takes every tab for the beginning of a formula. Before a digit it is none. */
const guardedName = /(^|[,;])"'(\t\d)/gm;

/** Some servers send an amount as a text, "12.50", which a spreadsheet in Germany takes for a date. */
const numberOf = (value: string) =>
  value.trim() !== "" && Number.isFinite(Number(value)) ? Number(value) : value;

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
        if (typeof value !== "string") return value;
        if (!isSheet) return kind === "moment" ? utcOf(value) : value;
        if (kind === "day") return day(value);
        if (kind === "moment") return moment(value);
        if (kind === "number") return numberOf(value);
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
