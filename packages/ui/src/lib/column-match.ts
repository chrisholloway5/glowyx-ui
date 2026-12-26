import { type ParseDateOptions, parseTypedDate } from "./date-format.js";
import { isPlainDate, type PlainDate } from "./date-utils.js";
import { asciiDigits, parseDecimal } from "./decimal-text.js";

/** Text, a choice's `value`, a number, `true` or `false`, or a day as "2026-12-24". `null`: nothing there. */
export type ImportValue = string | number | boolean | null;

export interface ImportOption {
  value: string;
  label: string;
  /** Other words for it that a file may hold. */
  aliases?: readonly string[] | undefined;
}

/** What one record needs, and what it is called elsewhere. */
export interface ImportField {
  id: string;
  label: string;
  /** Other headings for it, such as "Surname" and "Family name" for a last name. */
  aliases?: readonly string[] | undefined;
  /** A postcode or an article number is a text: as a number it would lose its first zeros. */
  kind: "text" | "number" | "money" | "date" | "email" | "choice" | "yes-no";
  /** The answers of a `choice`. For `yes-no`, further words for the values "yes" and "no". */
  options?: readonly ImportOption[] | undefined;
  required?: boolean | undefined;
  /** Whether no two rows may have the same value. */
  unique?: boolean | undefined;
  /**
   * A rule of your own: what is wrong, as a sentence, or `undefined`. Called for values that are there
   * and could be read. The other values of the row are in `values`.
   */
  validate?:
    | ((value: ImportValue, values: ImportRecord["values"]) => string | undefined)
    | undefined;
}

export interface ColumnMatch {
  fieldId: string;
  /** The column that fills the field, from 0. `null` when somebody has to choose one. */
  column: number | null;
  /**
   * `exact`: the heading is the field's name or one of its aliases. `likely`: the heading holds the
   * name, or the values can be nothing else. `guess`: see `suggestion`.
   */
  sure: "exact" | "likely" | "guess" | "none";
  /** With `guess`: a column to offer first. It isn't used until it is chosen. */
  suggestion?: number | undefined;
}

export type DayOrder = "dmy" | "mdy" | "ymd";
export type DecimalSign = "." | ",";

export interface ValueFormat {
  /** How a date in digits is read. Without it, one with several readings is a problem. */
  dayOrder?: DayOrder | undefined;
  /** The sign before the decimals. Without it, a number with several readings is a problem. */
  decimal?: DecimalSign | undefined;
}

export interface ConvertOptions extends ValueFormat {
  /** The language of names of months and signs of currencies. English is always read. */
  locale?: Intl.LocalesArgument | undefined;
  /** Years of two digits are counted from it: from 80 years before to 19 after. Default: today. */
  today?: PlainDate | undefined;
  labels?: Partial<ImportLabels> | undefined;
}

export interface CheckOptions extends ConvertOptions {
  /**
   * The format of a field's column, by the field's id: what people answered when it was ambiguous.
   * `dayOrder` and `decimal` are for all columns that don't show theirs.
   */
  formats?: Readonly<Record<string, ValueFormat>> | undefined;
  /** The number of the first of `rows` in the spreadsheet. Default 2, below one line of headings. */
  firstRow?: number | undefined;
  /** Values the app has already, by the id of a `unique` field. Finding one again is a warning. */
  known?: Readonly<Record<string, Iterable<string | number>>> | undefined;
}

export interface CheckInSlicesOptions extends CheckOptions {
  /** Called between slices with the share that is done, from 0 to 1. */
  onProgress?: ((share: number) => void) | undefined;
  /** Ends the check: the promise is then rejected with the signal's reason. */
  signal?: AbortSignal | undefined;
}

export type ImportReason =
  | "missing"
  | "unmatched"
  | "ambiguous"
  | "format"
  | "digits"
  | "choice"
  | "double"
  | "known"
  | "rule";

export interface ImportProblem {
  /** The row as the spreadsheet numbers it. 0 for the whole file: a needed field has no column. */
  row: number;
  fieldId: string;
  /** What stands in the cell. */
  text: string;
  /** A sentence for people. */
  message: string;
  /** What kind of problem it is, to group them. */
  reason: ImportReason;
  /** `stop`: the row can't be taken like this. `warn`: somebody should have a look. */
  level: "stop" | "warn";
}

export interface ImportRecord {
  /** The row as the spreadsheet numbers it. */
  row: number;
  /** A value for each field, by its id. `null` where nothing is or where it couldn't be read. */
  values: Readonly<Record<string, ImportValue>>;
}

/** How the numbers or dates of a field's column are written, as far as the column shows it. */
export interface ColumnFormat extends ValueFormat {
  fieldId: string;
  /** Whether people have to say it: the column fits several formats, or none. */
  ambiguous: boolean;
  /** A text of the column that shows the question. */
  sample?: string | undefined;
  /** What the sample would be in each format. */
  choices?: readonly { format: DayOrder | DecimalSign; value: string }[] | undefined;
}

export interface CheckResult {
  /** The rows with something in them. */
  records: ImportRecord[];
  /** In the order of the rows. */
  problems: ImportProblem[];
  /** One for each matched date, number and amount. */
  formats: ColumnFormat[];
}

export interface ImportLabels {
  missing: (field: string) => string;
  unmatched: (field: string) => string;
  date: (text: string) => string;
  number: (text: string) => string;
  /** A number too long to be kept exactly. */
  digits: (text: string) => string;
  email: (text: string) => string;
  yesNo: (text: string) => string;
  choice: (text: string, options: readonly string[]) => string;
  ambiguous: (text: string, readings: readonly string[]) => string;
  /** The same value is in an earlier row. */
  double: (text: string, row: number) => string;
  known: (text: string) => string;
}

const english: ImportLabels = {
  missing: (field) => `${field} is missing`,
  unmatched: (field) => `${field} is needed, and no column is chosen for it`,
  date: (text) => `${text} is not a date`,
  number: (text) => `${text} is not a number`,
  digits: (text) => `${text} has too many digits for a number`,
  email: (text) => `${text} is not an e-mail address`,
  yesNo: (text) => `${text} is neither yes nor no`,
  choice: (text, options) =>
    options.length > 6
      ? `${text} is not one of the ${options.length} choices`
      : `${text} is not one of: ${options.join(", ")}`,
  ambiguous: (text, readings) => `${text} can be read as ${readings.join(" or ")}`,
  double: (text, row) => `${text} is in row ${row} already`,
  known: (text) => `${text} exists already`,
};

/** A message holds the start of a long text only: somebody may have pasted a letter into the cell. */
const short = (text: string) =>
  [...text].length > 60 ? `${[...text].slice(0, 59).join("")}…` : text;

/** Without case, accents, spaces and punctuation: "E-Mail Address" is "emailaddress". */
const fold = (text: string) =>
  asciiDigits(text)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/[^\p{L}\p{M}\p{N}]/gu, "");

/** The words of a heading, also of "firstName" and "first_name". */
const wordsOf = (text: string) =>
  text
    .replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2")
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .map(fold)
    .filter(Boolean);

/* ---- One value ---- */

/** What a text says in each format that can read it. */
type Readings = Partial<Record<string, string>>;

const dayOrders: readonly DayOrder[] = ["dmy", "mdy", "ymd"];
const decimalSigns: readonly DecimalSign[] = [".", ","];

const time =
  /(?<=\d)[T,\s]+\d{1,2}[:.]\d{2}(?:[:.]\d{2}(?:[.,]\d+)?)?(?:\s*[ap]\.?m\.?)?\s*(?:Z|[+-]\d\d:?\d\d)?$/i;

/** A day that can be read in one way only, or what it is in each order. `null`: no day at all. */
function readDate(text: string, locale: Intl.LocalesArgument, today: PlainDate) {
  const plain = asciiDigits(text)
    .replace(time, "")
    // No spaces round the signs. A row of them is looked at from its first only, as it may be long.
    .replace(/(?<!\s)\s+(?=[./-])|(?<=[./-])\s+/g, "")
    .replace(/\.$/, "");

  if (/\p{L}/u.test(plain)) {
    // Without a year it would be the nearest one: a guess, and nobody would see it.
    if (plain.match(/\d+/g)?.length !== 2) return null;
    const options: ParseDateOptions = { today, locale };
    return (
      parseTypedDate(plain, options).value ??
      parseTypedDate(plain, { ...options, locale: "en" }).value ??
      null
    );
  }

  const block = /^((?:19|20)\d\d)(\d\d)(\d\d)$/.exec(plain);
  const [, a = "", , b = "", c = ""] =
    /^(\d{1,4})([./\s-])(\d{1,2})\2(\d{1,4})$/.exec(plain) ??
    (block ? [plain, block[1], "", block[2], block[3]] : []);
  const day = (year: string, month: string, day: string) => {
    const date = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
    return isPlainDate(date) ? date : undefined;
  };
  // What begins with a whole year goes on with the month everywhere.
  if (a.length === 4) return (c.length < 3 && day(a, b, c)) || null;
  if (a.length > 2 || (c.length !== 4 && c.length !== 2)) return null;

  const last = Number(today.slice(0, 4)) + 19;
  const whole = (year: string) =>
    year.length === 2 ? String(last - ((last - Number(year)) % 100)) : year;
  const readings: Readings = {};
  const add = (order: DayOrder, date: string | undefined) => {
    if (date) readings[order] = date;
  };
  add("dmy", day(whole(c), b, a));
  add("mdy", day(whole(c), a, b));
  if (a.length === 2 && c.length === 2) add("ymd", day(whole(a), b, c));
  return Object.keys(readings).length > 0 ? readings : null;
}

/** Digits in groups of three, or as in India: two and at last three. */
const grouped = /^[1-9]\d{0,2}(?:,\d{3})+$|^[1-9]\d?(?:,\d{2})+,\d{3}$/;

/** An exact decimal, or what it is with each decimal sign. `null`: no number. */
function readNumber(text: string, locale: Intl.LocalesArgument): string | Readings | null {
  const plain = asciiDigits(text).trim();
  if (/^-?\d{1,15}$/.test(plain)) return plain.replace(/^(-?)0+(?=\d)/, "$1");
  if (!/\d/.test(plain)) return null;
  if (!/[.,]/.test(plain)) return parseDecimal(plain, locale);

  // "Fr.5" has the point of a word, and the end of "5,-" stands for no cents.
  const match = /^(\D*\p{L}\.|\D*?)([.,]?\d(?:[\d.,'’\s]*\d)?)(?:[.,]-{0,2})?(\D*)$/u.exec(plain);
  if (!match) return null;
  const [, before = "", body = "", after = ""] = match;
  const readings: Readings = {};
  for (const sign of decimalSigns) {
    const [start = "", fraction = "", ...more] = body.split(sign);
    const separators = new Set(start.replace(/\d/g, "").replace(/\s/g, " "));
    const fits =
      more.length === 0 &&
      !/\D/.test(fraction) &&
      (separators.size === 0 || (separators.size === 1 && grouped.test(start.replace(/\D/g, ","))));
    if (!fits) continue;
    const digits = `${start.replace(/\D/g, "") || "0"}${fraction && `.${fraction}`}`;
    const value = parseDecimal(`${before}${digits}${after}`, locale);
    if (value !== null) readings[sign] = value;
  }
  return Object.keys(readings).length > 0 ? readings : null;
}

const yes = new Set(["yes", "y", "true", "1", "x", "on", "ja", "j", "oui", "si", "sim"]);
const no = new Set(["no", "n", "false", "0", "off", "nein", "non", "nao", "nee"]);
const address = /^[^\s@<>(),;:"]+@[^\s@<>(),;:".]+(?:\.[^\s@<>(),;:".]+)+$/;

export type ConvertedValue =
  | { value: ImportValue; problem?: undefined; reason?: undefined }
  | { value?: undefined; problem: string; reason: ImportReason };

const isDate = (field: ImportField) => field.kind === "date";
const isNumber = (field: ImportField) => field.kind === "number" || field.kind === "money";

const todayHere = (): PlainDate => {
  const now = new Date();
  const two = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
};

type Read = (text: string) => string | Readings | null;

/** How a date or a number of the field is read, in every format at once. */
function readerOf(field: ImportField, { locale = "en", today }: ConvertOptions): Read | null {
  if (isDate(field)) {
    const day = today ?? todayHere();
    return (text) => readDate(text, locale, day);
  }
  return isNumber(field) ? (text) => readNumber(text, locale) : null;
}

/** Which option a text means. What is written alike counts only where it is one option's. */
function optionFinder(options: readonly ImportOption[]) {
  const plain = new Map<string, string | null>();
  const folded = new Map<string, string | null>();
  const add = (map: Map<string, string | null>, name: string, value: string) => {
    if (name)
      map.set(name, (map.get(name) ?? value) === value && map.get(name) !== null ? value : null);
  };
  for (const { value, label, aliases = [] } of options) {
    for (const name of new Set([value, label, ...aliases])) {
      add(plain, name.trim().toLowerCase(), value);
      add(folded, fold(name), value);
    }
  }
  return (text: string) => plain.get(text.toLowerCase()) ?? folded.get(fold(text)) ?? null;
}

/** Reads the field's cells: what is the same for all of them is worked out once. */
function converter(field: ImportField, options: ConvertOptions): (cell: string) => ConvertedValue {
  const labels = { ...english, ...options.labels };
  const read = readerOf(field, options);
  const format = isDate(field) ? options.dayOrder : options.decimal;
  const { options: choices = [], kind } = field;
  const find = kind === "choice" || kind === "yes-no" ? optionFinder(choices) : () => null;
  const wrong = (reason: ImportReason, problem: string): ConvertedValue => ({ problem, reason });

  return (cell) => {
    const text = cell.trim();
    if (!text) {
      return field.required ? wrong("missing", labels.missing(field.label)) : { value: null };
    }
    const shown = short(text);
    if (read) {
      const found = read(text);
      let value: string | undefined;
      if (typeof found === "string") value = found;
      else if (found && format) value = found[format];
      else if (found) {
        const readings = [...new Set(Object.values(found) as string[])];
        if (readings.length > 1) return wrong("ambiguous", labels.ambiguous(shown, readings));
        [value] = readings;
      }
      if (value === undefined) {
        return wrong("format", isDate(field) ? labels.date(shown) : labels.number(shown));
      }
      if (isDate(field)) return { value };
      const significant = value.replace(/\D/g, "").replace(/^0+/, "");
      // Programs write 0.30000000000000004, which a number holds as it is.
      return significant.length > 15 && String(Number(value)) !== value
        ? wrong("digits", labels.digits(shown))
        : { value: Number(value) };
    }
    if (kind === "email") {
      return address.test(text) ? { value: text } : wrong("format", labels.email(shown));
    }
    if (kind === "choice") {
      const value = find(text);
      if (value !== null) return { value };
      return wrong(
        "choice",
        labels.choice(
          shown,
          choices.map(({ label }) => label),
        ),
      );
    }
    if (kind === "yes-no") {
      const own = find(text);
      const word = fold(text);
      if (own === "yes" || yes.has(word) || /^[✓✔☑]/u.test(text)) return { value: true };
      if (own === "no" || no.has(word)) return { value: false };
      return wrong("format", labels.yesNo(shown));
    }
    return { value: text };
  };
}

/**
 * Reads one cell for a field: its value, or what is wrong with it as a sentence. A date or a number
 * that can be read in two ways is a problem until the options say which way it is.
 */
export function convertValue(
  text: string,
  field: ImportField,
  options: ConvertOptions = {},
): ConvertedValue {
  return converter(field, options)(text);
}

/* ---- Which column fills which field ---- */

interface Candidate {
  field: number;
  column: number;
  /** 3 exact, 2 likely, 1 guess. */
  level: number;
  score: number;
}

/** Whether the words stand one after another in `inside`, however they are cut up: "e mail", "email". */
function holds(inside: readonly string[], name: string): boolean {
  return inside.some((_, from) => {
    let words = "";
    for (let at = from; at < inside.length && words.length < name.length; at++) words += inside[at];
    return words === name;
  });
}

/**
 * Guesses which column fills which field: by the heading, then the aliases, then the shape of the
 * first fifty values. No column fills two fields. What isn't at least likely has no `column`: the
 * person chooses, with the `suggestion` first.
 */
export function matchColumns(
  headers: readonly string[],
  sampleRows: readonly (readonly string[])[],
  fields: readonly ImportField[],
): ColumnMatch[] {
  const width = Math.max(headers.length, ...sampleRows.slice(0, 50).map((row) => row.length));
  const columns = Array.from({ length: width }, (_, column) => {
    const heading = headers[column] ?? "";
    const values = sampleRows.slice(0, 50).flatMap((row) => row[column]?.trim() || []);
    return { name: fold(heading), words: wordsOf(heading), values };
  });

  const candidates: Candidate[] = [];
  fields.forEach((field, index) => {
    const names = [...new Set([field.label, ...(field.aliases ?? []), field.id])];
    const convert = converter({ ...field, required: false }, {});
    const typed = field.kind !== "text";
    columns.forEach(({ name, words, values }, column) => {
      const readable = values.filter((text) => {
        const { reason } = convert(text);
        return reason === undefined || reason === "ambiguous";
      }).length;
      const share = values.length > 0 ? readable / values.length : 0;
      const fits = typed && share > (field.kind === "email" ? 0.5 : 0.8);
      const clashes = typed && values.length > 0 && share < 0.3;
      const add = (level: number, score: number) =>
        candidates.push({ field: index, column, level, score });

      const equal = names.findIndex((each) => name !== "" && fold(each) === name);
      if (equal >= 0) {
        add(3, equal === 0 ? 2 : 1);
        return;
      }
      if (clashes) return;

      let best = 0;
      let within = 0;
      for (const each of names) {
        const own = fold(each);
        if (own && holds(words, own)) best = Math.max(best, own.length / name.length);
        else if (name && holds(wordsOf(each), name)) {
          within = Math.max(within, name.length / own.length);
        }
      }
      // Only these two kinds can be told from their values: anything may hold numbers or days.
      const several = new Set(values).size > 1;
      if (best > 0) add(2, best + (fits ? 1 : 0));
      else if (within > 0) add(fits ? 2 : 1, within);
      else if (fits && (field.kind === "email" || (field.kind === "choice" && several))) add(2, 0);
      else if (fits) add(1, 0);
    });
  });
  candidates.sort((a, b) => b.level - a.level || b.score - a.score);

  const found = new Map<number, ColumnMatch>();
  const taken = new Set<number>();
  const open = (each: Candidate) => !found.has(each.field) && !taken.has(each.column);
  const suggest = ({ field, column }: Candidate) => {
    const fieldId = fields[field]?.id ?? "";
    if (!found.has(field)) {
      found.set(field, { fieldId, column: null, sure: "guess", suggestion: column });
    }
  };
  for (const each of candidates) {
    if (!open(each)) continue;
    // Two columns named "Email", or two fields for one "Name": nobody can know which is meant.
    const rivals = candidates.filter(
      (other) =>
        other !== each &&
        other.level === each.level &&
        other.score === each.score &&
        (other.field === each.field) !== (other.column === each.column) &&
        open(other),
    );
    if (each.level === 1 || rivals.length > 0) {
      suggest(each);
      rivals.forEach(suggest);
      continue;
    }
    taken.add(each.column);
    found.set(each.field, {
      fieldId: fields[each.field]?.id ?? "",
      column: each.column,
      sure: each.level === 3 ? "exact" : "likely",
    });
  }
  return fields.map(({ id }, index) => {
    const match = found.get(index) ?? { fieldId: id, column: null, sure: "none" };
    // A column that was given away after it was suggested is no suggestion any more.
    return match.suggestion !== undefined && taken.has(match.suggestion)
      ? { fieldId: id, column: null, sure: "none" }
      : match;
  });
}

/* ---- The whole table ---- */

type Rows = readonly (readonly string[])[];
type Matches = readonly Pick<ColumnMatch, "fieldId" | "column">[];

/** How many cells or rows are read before the page may have its turn. */
const SLICE = 100;

/** Finds the one format that fits every cell of a column. Hands back how many cells it has read. */
function* settle(rows: Rows, column: number, field: ImportField, options: CheckOptions) {
  const isDay = isDate(field);
  const all: readonly (DayOrder | DecimalSign)[] = isDay ? dayOrders : decimalSigns;
  const read = readerOf(field, options) as Read;
  let left = all;
  let mixed = false;
  let count = 0;
  /** Where the first cell is that isn't clear by itself. */
  let first = rows.length;
  for (const [index, row] of rows.entries()) {
    if (++count % SLICE === 0) yield SLICE;
    const readings = read(row[column]?.trim() ?? "");
    if (!readings || typeof readings === "string") continue;
    first = Math.min(first, index);
    const fitting = left.filter((format) => readings[format] !== undefined);
    if (fitting.length > 0) left = fitting;
    else mixed = true;
    if (mixed) break;
  }
  // Both 25/04 and 04/25: neither says how 03/04 is meant.
  if (mixed) left = all;

  const { id: fieldId } = field;
  const given = isDay ? options.dayOrder : options.decimal;
  const as = (format: DayOrder | DecimalSign | undefined) =>
    ({ fieldId, [isDay ? "dayOrder" : "decimal"]: format, ambiguous: false }) as ColumnFormat;
  if (left.length === 1) return as(left[0]);
  if (!mixed && given && left.includes(given)) return as(given);
  // Is there a cell in which the formats that are left differ? Most often it is one of the first.
  for (let index = first; index < rows.length; index++) {
    // It can be the whole column again. That isn't progress, but the page needs its turn.
    if (++count % SLICE === 0) yield 0;
    const text = rows[index]?.[column]?.trim() ?? "";
    const readings = read(text);
    if (!readings || typeof readings === "string") continue;
    const choices = left.flatMap((format) => {
      const value = readings[format];
      return value === undefined ? [] : [{ format, value }];
    });
    if (new Set(choices.map(({ value }) => value)).size > 1) {
      return { fieldId, ambiguous: true, sample: text, choices } as ColumnFormat;
    }
  }
  return as(left.length < all.length ? left[0] : undefined);
}

const matched = (matches: Matches, fields: readonly ImportField[]) =>
  fields.map((field) => ({
    field,
    column: matches.find(({ fieldId }) => fieldId === field.id)?.column ?? null,
  }));

/** Does the work and stops after every slice, to say how many cells or rows it held. */
function* check(
  rows: Rows,
  matches: Matches,
  fields: readonly ImportField[],
  options: CheckOptions,
): Generator<number, CheckResult> {
  const { firstRow = 2, known = {}, today = todayHere() } = options;
  const labels = { ...english, ...options.labels };
  const problems: ImportProblem[] = [];
  const formats: ColumnFormat[] = [];
  const cells = [];
  for (const { field, column } of matched(matches, fields)) {
    const { id: fieldId } = field;
    let format: ValueFormat = options.formats?.[fieldId] ?? {};
    if (column === null) {
      if (field.required) {
        const message = labels.unmatched(field.label);
        problems.push({ row: 0, fieldId, text: "", message, reason: "unmatched", level: "stop" });
      }
    } else if (isDate(field) || isNumber(field)) {
      const answered = isDate(field) ? format.dayOrder : format.decimal;
      if (answered) formats.push({ fieldId, ...format, ambiguous: false });
      else {
        const found = yield* settle(rows, column, field, { ...options, today });
        formats.push(found);
        format = found;
      }
    }
    cells.push({
      field,
      column,
      convert: converter(field, {
        locale: options.locale,
        today,
        labels: options.labels,
        dayOrder: format.dayOrder,
        decimal: format.decimal,
      }),
      seen: new Map<string, number>(),
      known: new Set([...(known[fieldId] ?? [])].map((value) => sameKey(field, value))),
    });
  }

  const records: ImportRecord[] = [];
  let count = 0;
  for (const [index, cellsOfRow] of rows.entries()) {
    if (++count % SLICE === 0) yield SLICE;
    if (cellsOfRow.every((text) => !text.trim())) continue;
    const row = firstRow + index;
    const values: Record<string, ImportValue> = {};
    const report = (
      field: ImportField,
      text: string,
      reason: ImportReason,
      message: string,
      level: ImportProblem["level"] = "stop",
    ) => problems.push({ row, fieldId: field.id, text, message, reason, level });

    const wrong = new Set<ImportField>();
    for (const { field, column, convert } of cells) {
      values[field.id] = null;
      if (column === null) continue;
      const text = cellsOfRow[column] ?? "";
      const { value, problem, reason } = convert(text);
      if (reason === undefined) values[field.id] = value;
      else {
        wrong.add(field);
        report(field, text, reason, problem);
      }
    }
    for (const { field, column, seen, known } of cells) {
      const value = values[field.id] ?? null;
      if (column === null || value === null || wrong.has(field)) continue;
      const text = cellsOfRow[column] ?? "";
      const message = field.validate?.(value, values);
      if (message !== undefined) report(field, text, "rule", message);
      if (!field.unique) continue;
      const key = sameKey(field, value);
      const before = seen.get(key);
      const shown = short(text.trim());
      if (before !== undefined) report(field, text, "double", labels.double(shown, before));
      else {
        seen.set(key, row);
        if (known.has(key)) report(field, text, "known", labels.known(shown), "warn");
      }
    }
    records.push({ row, values });
  }
  return { records, problems, formats };
}

/** Addresses are the same in capitals. Article numbers aren't: "a1" and "A1" can be two things. */
const sameKey = (field: ImportField, value: string | number | boolean) =>
  field.kind === "email" ? String(value).trim().toLowerCase() : String(value).trim();

/**
 * How the dates and numbers of the matched columns are written, worked out from the whole column: one
 * 25/04 settles it. Where nothing does, `ambiguous` is true, and people have to be asked. Hand their
 * answers to `checkRows` as `formats`.
 */
export function findFormats(
  rows: Rows,
  matches: Matches,
  fields: readonly ImportField[],
  options: ConvertOptions = {},
): ColumnFormat[] {
  return matched(matches, fields).flatMap(({ field, column }) => {
    if (column === null || !(isDate(field) || isNumber(field))) return [];
    const work = settle(rows, column, field, options);
    let step = work.next();
    while (!step.done) step = work.next();
    return [step.value];
  });
}

/**
 * Turns the rows below the headings into records, and says what is wrong with which cell. A row with
 * nothing in it is left out, and still counted.
 */
export function checkRows(
  rows: Rows,
  matches: Matches,
  fields: readonly ImportField[],
  options: CheckOptions = {},
): CheckResult {
  const work = check(rows, matches, fields, options);
  let step = work.next();
  while (!step.done) step = work.next();
  return step.value;
}

/** A turn for the page. Not a timer: browsers hold those back, in a hidden tab to one a second. */
const turn = () =>
  new Promise<void>((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve();
    };
    port2.postMessage(null);
  });

/** `checkRows` for a large table: it gives the page a turn every few milliseconds, and can be ended. */
export async function checkInSlices(
  rows: Rows,
  matches: Matches,
  fields: readonly ImportField[],
  { onProgress, signal, ...options }: CheckInSlicesOptions = {},
): Promise<CheckResult> {
  signal?.throwIfAborted();
  const work = check(rows, matches, fields, options);
  const columns = matched(matches, fields).filter(
    ({ field, column }) => column !== null && (isDate(field) || isNumber(field)),
  );
  const total = rows.length * (columns.length + 1);
  let done = 0;
  let began = performance.now();
  for (let step = work.next(); ; step = work.next()) {
    if (step.done) {
      onProgress?.(1);
      return step.value;
    }
    done += step.value;
    if (performance.now() - began < 10) continue;
    onProgress?.(done / total);
    await turn();
    signal?.throwIfAborted();
    began = performance.now();
  }
}
