import type { FileFormat } from "./export-dialog-file";

export interface ExportColumn {
  id: string;
  /** Its name in the list, and in the first line of a file for spreadsheets. */
  label: string;
  /** What its values are: a day is "2026-11-18", a moment "2026-11-18T07:40:00Z". Default text. */
  kind?: "text" | "number" | "day" | "moment";
  /** Why it can't be exported by whoever is signed in. */
  locked?: string;
}

/** A row by the ids of the columns. */
export type Row = Readonly<Record<string, string | number | null>>;

export interface Scope {
  value: string;
  label: string;
  /** How many rows that are, by your server. */
  count: number;
}

/** The columns, their order and the form of the file under a name. Never the rows. */
export interface SavedForm {
  name: string;
  columns: readonly string[];
  format: FileFormat;
}

/** The language of the page. A file for spreadsheets has the numbers and dates of its region. */
export const locale = "en-US";
export const timeZone = "UTC";

export const text = {
  title: "Export deliveries",
  summary: "340 of 2,100 deliveries match",
};

/** What the file is called, before the day and the ending. */
export const fileName = "deliveries";

export const scopes: readonly Scope[] = [
  { value: "chosen", label: "The ones you ticked", count: 3 },
  { value: "matching", label: "All that match", count: 340 },
  { value: "all", label: "Every delivery", count: 2100 },
];

export const columns: readonly ExportColumn[] = [
  { id: "number", label: "Number" },
  { id: "day", label: "Day", kind: "day" },
  { id: "left", label: "Left the yard", kind: "moment" },
  { id: "customer", label: "Customer" },
  { id: "place", label: "Place" },
  { id: "goods", label: "Goods" },
  { id: "volume", label: "Volume in m³", kind: "number" },
  { id: "weight", label: "Weight in kg", kind: "number" },
  { id: "lorry", label: "Lorry" },
  { id: "driver", label: "Driver" },
  { id: "slip", label: "Delivery note" },
  { id: "status", label: "Status" },
  { id: "remark", label: "Remark" },
  {
    id: "price",
    label: "Price",
    kind: "number",
    locked: "Only the bookkeeping may export prices.",
  },
];

export const forms: readonly SavedForm[] = [
  {
    name: "For the bookkeeper",
    columns: ["number", "day", "customer", "goods", "volume", "slip"],
    format: "spreadsheet",
  },
  {
    name: "For the lorry firm",
    columns: ["number", "left", "place", "weight", "lorry", "driver"],
    format: "programs",
  },
];

/** What the dialog begins with. */
export const start: SavedForm = {
  name: "",
  columns: ["number", "day", "customer", "place", "goods", "volume", "slip", "remark"],
  format: "spreadsheet",
};

export const labels = {
  open: "Export…",
  lost: "The choices could not be loaded. Try again.",
  close: "Close",
  cancel: "Cancel",
  // The choices
  form: "Saved form",
  noForm: "None",
  rows: "Rows",
  rowsOf: (label: string, count: string) => `${label} (${count})`,
  format: "File",
  spreadsheet: "CSV for spreadsheets",
  spreadsheetText: (separator: string) =>
    `Numbers and dates as in your region, with a ${separator} between the fields.`,
  comma: "comma",
  semicolon: "semicolon",
  programs: "CSV for programs",
  programsText: "Commas, points and the time in UTC, the same everywhere.",
  json: "JSON",
  jsonText: "For developers.",
  columns: "Columns",
  columnsOf: (chosen: string, all: string) => `${chosen} of ${all} columns`,
  columnsHint: "The file has them in this order.",
  /** The handle of a column, the menu it opens, and what is said after a move. */
  move: {
    handle: (column: string) => `Move ${column}`,
    up: "Move up",
    down: "Move down",
    toStart: "Move to the start",
    toEnd: "Move to the end",
    moved: ({ item, position, count }: { item: string; position: number; count: number }) =>
      `${item} is now ${position} of ${count}`,
    interrupted: (column: string) => `The list has changed, so ${column} was not moved`,
  },
  remember: "Remember these choices",
  rememberAs: "Name of the form",
  save: "Save",
  notSaved: "It could not be saved. Try again.",
  // The look
  look: "First lines",
  noLook: "The first lines could not be loaded.",
  retry: "Try again",
  /** `name` is the file's, `size` such as "48 kB". */
  about: (name: string, size: string) => `${name}, about ${size}`,
  // What is missing
  noColumns: "Tick one column at least.",
  noRows: "There are no rows to export.",
  // On the way, and afterwards
  submit: (count: string) => `Export ${count} rows`,
  submitOne: "Export 1 row",
  making: "Making the file",
  stop: "Stop",
  stopped: "Stopped. No file was made.",
  failed: "The file could not be made. Try again.",
  ready: (name: string) => `${name} is ready`,
  readyText: "Your browser keeps it with the downloads, or asks you where to.",
  /** How many rows it has, and how many it should have had where these are others. */
  readyRows: (count: number, rows: string, counted: string | null) =>
    `It has ${rows} ${count === 1 ? "row" : "rows"}${
      counted === null
        ? "."
        : `, and not ${counted}. The list may have changed since it was counted.`
    }`,
  again: "Download again",
  back: "Change the choices",
  large: (count: string) =>
    `${count} rows are made on the server. You can go on working, and we tell you when the file is there.`,
  ask: "Have it made",
  notAsked: "Nobody has answered, so it may not be made. Try again.",
  asked: "The file is being made",
  askedText: "You can close this. We tell you when it is there.",
};
