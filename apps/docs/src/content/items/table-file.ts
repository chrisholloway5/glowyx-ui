import type { Item } from "../item.ts";

const tableFile = {
  kind: "lib",
  id: "table-file",
  title: "Table File",
  description: "Writes and reads CSV and tab-separated text, and saves text as a file.",
  exports: [
    "toCsv",
    "toTsv",
    "parseCsv",
    "parseTsv",
    "downloadText",
    "ParseCsvOptions",
    "TableFileColumn",
    "TableFileValue",
    "ToCsvOptions",
    "ToTsvOptions",
  ],
} as const satisfies Item;

export default tableFile;
