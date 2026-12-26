export type TableFileValue = string | number | boolean | Date | null | undefined;

/** One column of the file. The columns of a data table fit as they are. */
export interface TableFileColumn<Row> {
  /** Its name in the first line. Without one: `header` if that is text, or else `id`. */
  label?: string | undefined;
  header?: unknown | undefined;
  id?: string | undefined;
  /**
   * What stands in the file for a row. A column without it, such as one of buttons, is left out.
   * Dates are written in the time zone of whoever runs this: for a day that must be the same
   * everywhere, give text ("2026-12-24").
   */
  value?: ((row: Row) => TableFileValue) | undefined;
}

export interface ToTsvOptions {
  /** Whether the first line holds the columns' names. Default true. */
  header?: boolean | undefined;
  /** The sign before a number's decimals. Many European spreadsheets read only ",". Default ".". */
  decimal?: "." | "," | undefined;
  /**
   * A spreadsheet runs a text such as "=HYPERLINK(…)" as a formula, whoever typed it into your app.
   * "escape", the default, puts an apostrophe before it. "keep" leaves it, for files that only
   * programs read.
   */
  formulas?: "escape" | "keep" | undefined;
}

export interface ToCsvOptions extends ToTsvOptions {
  /** Where the decimal sign is a comma, spreadsheets expect ";". Default ",". */
  separator?: "," | ";" | "\t" | "|" | undefined;
  /** Whether to begin with a byte order mark, without which Excel garbles accents. Default true. */
  bom?: boolean | undefined;
}

export interface ParseCsvOptions {
  /** What stands between the fields. "auto", the default, finds out from the first rows. */
  separator?: "auto" | "," | ";" | "\t" | "|" | undefined;
}

// The full-width signs count too: Japanese and Chinese spreadsheets read them as the plain ones.
// A sign alone is no formula, and "-" often stands for "nothing". At the start of a file, a byte order mark
// is taken for the file's own, and what follows it for the first cell.
const formula = /^\ufeff*[=+\-@\t\r\n＝＋－＠][\s\S]/;
// "-12.50" from a database starts like a formula and is none.
const plainNumber = /^\ufeff*[+-]?\d+(?:[.,]\d+)*%?$/;

const pad = (value: number, length = 2) => String(value).padStart(length, "0");

/** With a space and not a "T", which spreadsheets don't take for a date. */
function dateText(date: Date): string {
  if (Number.isNaN(date.getTime())) return "";
  const [year, month, day] = [date.getFullYear(), date.getMonth(), date.getDate()];
  const text = `${pad(year, 4)}-${pad(month + 1)}-${pad(day)}`;
  // Compared with the day's start and not with 0:00, which some days don't have.
  if (new Date(year, month, day).getTime() === date.getTime()) return text;
  const time = [date.getHours(), date.getMinutes(), date.getSeconds()].map((n) => pad(n)).join(":");
  const rest = date.getMilliseconds();
  return `${text} ${time}${rest ? `.${pad(rest, 3)}` : ""}`;
}

function write<Row>(
  rows: readonly Row[],
  columns: readonly TableFileColumn<Row>[],
  { header = true, decimal = ".", formulas = "escape" }: ToTsvOptions,
  separator: string,
  needsQuotes: RegExp,
): string {
  const field = (value: TableFileValue): string => {
    let text: string;
    if (value instanceof Date) text = dateText(value);
    else if (typeof value === "number") {
      text = Number.isFinite(value) ? String(value).replace(".", decimal) : "";
    } else {
      text = String(value ?? "");
      if (formulas === "escape" && formula.test(text) && !plainNumber.test(text)) text = `'${text}`;
    }
    return needsQuotes.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };

  const lines: string[][] = [];
  const used = columns.flatMap(({ id, header: heading, label, value }) =>
    value ? [{ name: label ?? (typeof heading === "string" ? heading : id), value }] : [],
  );
  if (used.length === 0) return "";
  if (header) lines.push(used.map(({ name }) => field(name)));
  for (const row of rows) lines.push(used.map(({ value }) => field(value(row))));
  return lines.map((line) => `${line.join(separator)}\r\n`).join("");
}

/**
 * The rows as comma-separated text, for a file. Every line ends in CRLF, and a field that holds the
 * separator, a quote or a line break stands in quotes. Runs on a server too.
 */
export function toCsv<Row>(
  rows: readonly Row[],
  columns: readonly TableFileColumn<Row>[],
  { separator = ",", bom = true, ...options }: ToCsvOptions = {},
): string {
  // Quoted as well: every other sign that readers may split by, so that they find the right one, and
  // spaces at the ends and a byte order mark at the start, which some cut off. An empty field that is
  // alone needs quotes because an empty line would be no row at all.
  const alone = columns.filter(({ value }) => value).length === 1;
  const needsQuotes = alone ? /[",;\t|\r\n]|^[ \ufeff]| $|^$/ : /[",;\t|\r\n]|^[ \ufeff]| $/;
  return `${bom ? "\ufeff" : ""}${write(rows, columns, options, separator, needsQuotes)}`;
}

/** The rows as spreadsheets put them on the clipboard: tabs, and quotes only where they are needed. */
export function toTsv<Row>(
  rows: readonly Row[],
  columns: readonly TableFileColumn<Row>[],
  options: ToTsvOptions = {},
): string {
  return write(rows, columns, options, "\t", /^["\ufeff]|[\t\r\n]/);
}

/** Where the quotes opened at `open` close, or -1 when what follows shows that they are plain text. */
function closingQuote(text: string, open: number, separator: string): number {
  let at = text.indexOf('"', open + 1);
  while (at !== -1 && text[at + 1] === '"') at = text.indexOf('"', at + 2);
  const after = text[at + 1];
  return after === undefined || after === separator || after === "\r" || after === "\n" ? at : -1;
}

function read(text: string, separator: string, keepEmptyEnd: boolean, limit = Infinity) {
  const rows: string[][] = [];
  let row: string[] = [];
  let broken = 0; // How many fields have quotes in them that say nothing with this separator.
  let filled = 0; // How many rows there are up to the last that isn't an empty line.
  let at = 0;
  while (at < text.length || row.length > 0) {
    const close = text[at] === '"' ? closingQuote(text, at, separator) : -1;
    let end = close + 1;
    if (close === -1) {
      end = at;
      while (end < text.length) {
        const sign = text[end];
        if (sign === separator || sign === "\n" || sign === "\r") break;
        end++;
      }
      const field = text.slice(at, end);
      if (field.includes('"')) broken++;
      row.push(field);
    } else row.push(text.slice(at + 1, close).replaceAll('""', '"'));

    at = end + 1;
    if (text[end] === separator) continue;
    if (text[end] === "\r" && text[at] === "\n") at++;
    rows.push(row);
    if (keepEmptyEnd || close !== -1 || row.length > 1 || row[0]) filled = rows.length;
    if (rows.length >= limit) break;
    row = [];
  }
  return { rows: rows.slice(0, filled), broken };
}

/** The separator that splits most of the first rows as it splits the first one, into the most fields. */
function findSeparator(text: string): string {
  let best = { separator: ",", share: 0, width: 1 };
  // On a tie the first wins. A comma comes late: it is also in amounts and in sentences.
  for (const separator of ["\t", ";", ",", "|"]) {
    const sample = read(text, separator, false, 20);
    const rows = sample.rows.filter((row) => row.length > 1 || row[0]);
    const width = rows[0]?.length ?? 1;
    if (width === 1) continue;
    // Cut at a sign inside quotes, a field is left with one quote of the two.
    const share = rows.filter((row) => row.length === width).length / (rows.length + sample.broken);
    if (share > best.share || (share === best.share && width > best.width)) {
      best = { separator, share, width };
    }
  }
  return best.separator;
}

const withoutMark = (text: string) => (text.startsWith("\ufeff") ? text.slice(1) : text);

/**
 * The fields of a comma-separated file, row by row, all as text. The first row is the header, if
 * the file has one. Rows are as long as they are in the file, an empty line between rows is `[""]`,
 * and empty lines at the end are left out. Quotes that nobody closed are read as plain text.
 */
export function parseCsv(text: string, { separator = "auto" }: ParseCsvOptions = {}): string[][] {
  let body = withoutMark(text);
  // Some files name their separator in a first line, for Excel.
  const named = /^sep=([,;\t|])(?:\r\n?|\n|$)/i.exec(body);
  if (named) body = body.slice(named[0].length);
  const used = separator === "auto" ? (named?.[1] ?? findSeparator(body)) : separator;
  return read(body, used, false).rows;
}

/** The cells that somebody copied in a spreadsheet, row by row, with the empty ones at the end. */
export function parseTsv(text: string): string[][] {
  return read(withoutMark(text), "\t", true).rows;
}

/**
 * Has the browser save the text as a file. Call it from a press: browsers may stop a download that
 * nobody asked for.
 */
export function downloadText(text: string, name: string, type = "text/csv;charset=utf-8"): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // Not at once: Safari reads the file only later, and would save an empty one.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
