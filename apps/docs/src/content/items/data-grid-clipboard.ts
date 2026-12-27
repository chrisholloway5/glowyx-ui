import type {
  GridClipboard,
  GridFeature,
  PastePreviewProps,
  UseGridClipboardOptions,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseGridClipboardOptions<unknown>> = {
  copyHeaders: {
    type: "boolean",
    default: "false",
    description: "Puts the names of the columns above what is copied.",
  },
  onPasteOverflow: {
    type: '"ask" | "add-rows" | "cut"',
    default: '"ask"',
    description:
      "What to do when a block has more rows than there is room for: ask, add rows, or leave the rest out.",
  },
  onAddRows: {
    type: "(count: number) => void | Promise<unknown>",
    description:
      "Add so many empty rows at the end of yours. The block is pasted once they are there. If they still aren't ten seconds after your promise has ended, the paste is given up. Without it no rows can be added.",
  },
  fill: {
    type: "boolean",
    default: "true",
    description:
      "Whether marked cells can be filled from their first ones, with keys and by dragging a corner.",
  },
  previewFrom: {
    type: "number",
    default: "200",
    description: "From how many cells on a paste is shown before it is done. Infinity for never.",
  },
  parse: {
    type: "(text: string, column: DataColumn<Row>, row: Row) => unknown",
    default: "as the column's editor reads it",
    description: "Makes a value of a pasted text.",
  },
  format: {
    type: "(value: unknown, column: DataColumn<Row>, row: Row) => string",
    default: "as the column's editor writes it",
    description: "Makes a text of a value that is copied.",
  },
  onMessage: {
    type: "(message: string) => void",
    description:
      "Gets each sentence that is said to screen readers, such as Pasted 24 cells, 2 skipped, for a message that everybody sees.",
  },
  labels: {
    type: "Partial<GridClipboardLabels>",
    description:
      "The words, for another language: copied, cut, pasted, filled, refused, notAdded, and those of the preview: title, fixed, wrong, rowsOver, columnsOver, paste, pasteFit, addRows and cancel.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the reader's own",
    description: "The language of the numbers in its words. Values are read by the grid's locale.",
  },
};

const returned: PropDocs<Omit<GridClipboard<unknown>, keyof GridFeature<unknown>>> = {
  copyRange: {
    type: "() => Promise<void>",
    description: "Copies what is marked, for a button. Call it in the press itself.",
  },
  paste: {
    type: "(text: string) => void",
    description: "Pastes a text at the marked cells, as Ctrl + V does.",
  },
  fillRange: {
    type: '(direction: "down" | "end") => void',
    description: "Fills what is marked from its first row or its first column.",
  },
};

const preview: PropDocs<PastePreviewProps> = {
  plan: {
    type: "{ count, fixed, wrong, example, rowsOver, columnsOver }",
    description:
      "How many cells there are, how many are fixed, how many would be marked as wrong and one of those texts, and what is past the end.",
  },
  onPaste: {
    type: '(how: "cut" | "add-rows") => void',
    description: "Goes on: with what fits, or with new rows for the rest.",
  },
  onCancel: {
    type: "() => void",
    description: "Called when somebody says no, also while rows are being added.",
  },
  canAddRows: { type: "boolean", default: "false", description: "Whether rows can be added." },
  busy: { type: "boolean", default: "false", description: "The rows are being added." },
  error: { type: "ReactNode", description: "What went wrong, in a sentence." },
  labels: {
    type: "Partial<PastePreviewLabels>",
    description:
      "The words, for another language: title, fixed, wrong, rowsOver, columnsOver, paste, pasteFit, addRows and cancel.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the reader's own",
    description: "The language of its numbers.",
  },
};

export default {
  kind: "component",
  id: "data-grid-clipboard",
  title: "Data Grid Clipboard",
  description: "Copy, cut, paste and fill for a data grid, to and from spreadsheets.",
  category: "data-display",
  keywords: [
    "paste from excel",
    "copy to spreadsheet",
    "fill handle",
    "fill down",
    "autofill",
    "copy cells",
    "bulk paste",
    "tsv",
  ],
  imports: ["DataGrid", "useDataTable", "useGridClipboard", "applyGridChanges"],
  usageImports: [{ from: "react", names: ["useState"] }],
  needs: ["data-grid"],
  usage:
    'const columns = [\n  { id: "name", header: "Product", rowHeader: true, edit: "text" },\n  { id: "price", header: "Price", edit: "number", align: "end" as const },\n];\n\nexport function Prices({ products }: { products: { id: string; name: string; price: number }[] }) {\n  const [rows, setRows] = useState(products);\n  const clipboard = useGridClipboard<(typeof products)[number]>();\n  const table = useDataTable({\n    rows,\n    columns,\n    getRowId: (product) => product.id,\n    defaultState: { pageSize: "all" },\n  });\n\n  return (\n    <DataGrid\n      table={table}\n      label="Prices"\n      features={[clipboard]}\n      onCellsChange={(changes) =>\n        setRows((last) => applyGridChanges(last, changes, (product) => product.id))\n      }\n    />\n  );\n}',
  clientUsage: true,
  examples: [
    "data-grid-clipboard-spreadsheet",
    "data-grid-clipboard-fill",
    "data-grid-clipboard-large-paste",
  ],
  exampleTitles: {
    "data-grid-clipboard-spreadsheet": "To and from a spreadsheet",
    "data-grid-clipboard-fill": "Fill down, across and on",
    "data-grid-clipboard-large-paste": "A large paste, and rows for it",
  },
  notes: [
    {
      id: "values",
      title: "What is copied and how it is read",
      text: 'A cell is copied as its editor writes it: a number with the reader\'s decimal sign and nothing between the thousands, a choice by its name, a day in digits. Pasted, each text is read by the editor of the column it lands in, so "1.200,50" is a number for a German reader. What can\'t be read stays as text and is marked. `format` and `parse` change that. A text such as "=1+1" is copied as it is, unlike in a file from `toCsv`: people paste by hand what they have just seen, and an apostrophe before it would come back with it.',
    },
    {
      id: "where",
      title: "Where a block goes",
      text: "It begins at the first marked cell. One cell fills all that is marked, and a block is repeated when what is marked is a multiple of it. Rows and columns that are hidden are never touched. Cells that can't be changed stay and are counted, and so are values with a mistake: Pasted 24 cells, 2 skipped, 1 marked as wrong. Show that with `onMessage`, or only screen readers hear it. One paste is one list in `onCellsChange`, and one step for `useGridHistory`.",
    },
    {
      id: "runs",
      title: "What goes on by itself",
      text: "Drag the small square at the corner of what is marked. Two numbers or days go on with the same step, months too: 31 January, 28 February, 31 March. One day goes on day by day, and Shelf 9 with Shelf 10. A single number is repeated, and so is everything else. Ctrl + D and Ctrl + R only repeat. On a touch screen the square is missing: give people a button with `fillRange`.",
    },
    {
      id: "permission",
      title: "No permission needed",
      text: "Ctrl + C, X and V are the browser's own events, so it asks nobody. They count while the focus is on a cell, and in a field they are the field's. A button can copy with `copyRange`. No button can paste: browsers let a page read the clipboard only after asking.",
    },
  ],
  props: [
    { component: "useGridClipboard(options)", rows: options },
    { component: "useGridClipboard returns", rows: returned },
    { component: "PastePreview", rows: preview },
  ],
  variants: null,
  keyboard: [
    { keys: "Ctrl + C, Ctrl + X", action: "Copy and cut what is marked, with Cmd on a Mac." },
    { keys: "Ctrl + V", action: "Pastes at the marked cells." },
    { keys: "Ctrl + D", action: "Fills down from the first marked row, or from the cell above." },
    {
      keys: "Ctrl + R",
      action: "Fills across from the first marked column, or from the cell before.",
    },
  ],
  accessibility:
    "Everything can be done with keys, so the square that is dragged is hidden from screen readers. Each deed is said aloud with how many cells it was and how many were skipped. The preview is a dialog with the likeliest answer in focus, and afterwards the focus is back on the cell.",
} as const satisfies Item;
