import type { DataTableExportOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<DataTableExportOwnProps<unknown>> = {
  table: {
    type: "DataTableModel<Row>",
    description: "Required. What useDataTable returns.",
  },
  fileName: {
    type: "string | ((day: string) => string)",
    default: '"table"',
    description:
      'The file\'s name, to which the day and the ending are added: "orders-2026-03-14.csv". A function is given the day and returns the whole name without the ending.',
  },
  formats: {
    type: '("csv" | "tsv" | "json" | "copy" | "print" | TableExportFormat<Row>)[]',
    default: '["csv", "copy", "print"]',
    description:
      "What people can choose from, in order. One of your own has id, label, icon and run.",
  },
  scope: {
    type: '"choose" | "selected" | "matching" | "all"',
    default: '"choose"',
    description:
      "Which rows. choose asks when there is a choice, and begins with the ticked ones if there are any.",
  },
  columns: {
    type: '"visible" | "all"',
    default: '"visible"',
    description: "Whether the hidden columns are left out or taken too.",
  },
  loadAll: {
    type: "(state: DataTableState, options: { scope: TableExportScope; signal: AbortSignal }) => Promise<Row[]>",
    description:
      "Fetches the rows for a table in server mode, sorted by state.sort. state has no pages, and no search and filters when all or the chosen rows are wanted.",
  },
  separator: {
    type: '"," | ";" | "\\t" | "|"',
    default: '","',
    description: "What stands between the fields of a CSV file.",
  },
  decimal: {
    type: '"." | ","',
    default: '"."',
    description: "The sign before the decimals, in a file and on the clipboard.",
  },
  label: { type: "string", default: '"Export"', description: "The button's words." },
  showLabel: {
    type: "boolean",
    default: "true",
    description: "false leaves only the icon, with the words in a tooltip.",
  },
  variant: {
    type: '"default" | "secondary" | "outline" | "ghost"',
    default: '"outline"',
    description: "How much the button stands out.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height: 32, 40 or 44px. Give it the toolbar's.",
  },
  labels: {
    type: "Partial<DataTableExportLabels>",
    description:
      "The words, for another language: rows, selected, matching, all, page, count, csv, tsv, json, copy, print, working, cancel, cancelled, done, copied, refused and error.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "For the numbers and days that people read. In a file they are always plain. By default the reader's own.",
  },
  className: {
    type: "string",
    description: "Styles the element around the button and its message.",
  },
};

export default {
  kind: "component",
  id: "data-table-export",
  title: "Data Table Export",
  description: "A menu to download or copy a table's rows, or to print them all.",
  category: "data-display",
  keywords: [
    "csv export",
    "download table",
    "excel",
    "spreadsheet",
    "print table",
    "copy rows",
    "json export",
  ],
  imports: ["DataTableExport", "useDataTable"],
  usage:
    'export function Orders({ orders }: { orders: { id: string; buyer: string }[] }) {\n  const table = useDataTable({\n    rows: orders,\n    columns: [{ id: "buyer", header: "Buyer" }],\n    getRowId: (order) => order.id,\n  });\n  return <DataTableExport table={table} fileName="orders" />;\n}',
  clientUsage: true,
  examples: [
    "data-table-export-basic",
    "data-table-export-from-a-server",
    "data-table-export-own-format",
  ],
  exampleTitles: {
    "data-table-export-from-a-server": "Rows that are on a server",
    "data-table-export-own-format": "A format of your own",
  },
  notes: [
    {
      id: "what-is-in-it",
      title: "What stands in the file",
      text: "The rows in the order they are shown, with the columns in theirs. The first line has the columns' plain names. The cells have what `value` reads, and not what `cell` draws, so amounts can be added up. A column of buttons, which reads nothing, is left out. A text that a spreadsheet would run as a formula gets an apostrophe before it. On paper the cells look as in the table, and the header is on every sheet.",
    },
    {
      id: "server",
      title: "Rows that are on a server",
      text: 'In `"server"` mode the table has one page. Without `loadAll` the menu offers that page and calls it so. With it, people choose from everything. The function gets the state with `pageSize: "all"`, so the one that fetches your pages often does. Pass `signal` on to `fetch`: the menu has a Cancel while it works.',
      code: '<DataTableExport\n  table={table}\n  loadAll={async (state, { signal }) => {\n    const answer = await fetch("/api/orders?" + toQuery(state), { signal });\n    if (!answer.ok) throw new Error(answer.statusText);\n    return answer.json();\n  }}\n/>',
    },
    {
      id: "spreadsheets",
      title: "Spreadsheets with a decimal comma",
      text: "Excel in German, French or Spanish reads a CSV file with semicolons and decimal commas. Say so for those readers. The pasted text of Copy follows `decimal` too.",
      code: '<DataTableExport table={table} separator=";" decimal="," />',
    },
    {
      id: "xlsx",
      title: "A real spreadsheet file",
      text: "A library that writes xlsx files weighs more than the whole table, so none is built in. Load one in a format of your own, only when somebody asks for it. `writeSheet` stands for your code.",
      code: 'const xlsx: TableExportFormat<Order> = {\n  id: "xlsx",\n  label: "Excel file",\n  async run(rows, columns, { fileName }) {\n    const { writeSheet } = await import("./write-sheet");\n    downloadFile(await writeSheet(rows, columns), fileName + ".xlsx");\n  },\n};',
    },
    {
      id: "without-a-button",
      title: "Only the text",
      text: "`exportTable` gives the text without any button, for an upload or an email. It takes the `format`, the `scope`, the `columns` and rows of your own.",
      code: 'const text = exportTable(table, { format: "csv", scope: "selected" });',
    },
  ],
  props: [
    {
      component: "DataTableExport",
      rows: props,
      inherits: {
        text: "Its other props and its ref go to a Button. See",
        label: "Button",
        href: "/docs/components/button/",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["outline", "default", "secondary", "ghost"],
      size: ["sm", "md", "lg"],
      showLabel: [true, false],
    },
  },
  keyboard: [
    { keys: "Enter or Space", action: "Opens the menu, and chooses in it." },
    { keys: "Up, Down", action: "Through the choice of rows and the formats." },
    { keys: "Escape", action: "Closes the menu." },
  ],
  accessibility:
    'A menu. Its rows are a group of radio items with their numbers, and the formats a group named by how many rows they are for. The end is said politely: "orders-2026-03-14.csv, 340 rows". What went wrong stands beside the button and is said at once, a copy that the browser refused too. While it works the button keeps its name and the focus and is marked as busy, and its menu has Cancel. No new window opens.',
  motion: "The ring turns while it works. With reduced motion it stands still.",
  size: {
    limit: 3_700,
    why: "It holds the menu, loading with a cancel, the copy, the sheet for the printer and eighteen texts that can be translated.",
  },
} as const satisfies Item;
