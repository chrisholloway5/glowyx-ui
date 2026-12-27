import type { DataGridOwnProps, DataGridStatusOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const gridRows: PropDocs<DataGridOwnProps<unknown>> = {
  table: {
    type: "DataTableModel<Row>",
    description: 'What useDataTable gives, with all rows on one page: pageSize: "all".',
  },
  label: { type: "string", description: "Names the grid for screen readers." },
  onCellsChange: {
    type: "(changes: GridChange[]) => void | Promise<unknown>",
    description:
      "Asks for new values, those of one deed in one list: id, column, value and before. Put them into your rows. Return a promise to show that they are being saved. Refused, the old values are back and the error's message stands at the cells. Without it nothing can be changed.",
  },
  selection: {
    type: '"range" | "rows" | "cell"',
    default: '"range"',
    description: "What can be marked: a rectangle of cells, whole rows, or one cell.",
  },
  editable: {
    type: "boolean | ((row: Row, column: DataColumn<Row>) => boolean)",
    default: "true",
    description:
      "Whether cells of columns with an edit can be changed, or a function that says it for each cell.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Nothing can be changed. Marking and copying still can.",
  },
  editors: {
    type: "Record<string, GridEditor>",
    default: "text and number",
    description: "More editors, by the names that columns have in edit.",
  },
  features: {
    type: "GridFeature<Row>[]",
    description: "Additions, each made by a hook of its own.",
  },
  rowNumbers: {
    type: "boolean",
    default: "false",
    description: "Numbers at the start of the rows. A press marks the row.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height of the rows: 28, 36 or 44px at the usual size of text.",
  },
  lines: {
    type: '"grid" | "rows"',
    default: '"grid"',
    description: "Lines around each cell, or only between the rows.",
  },
  height: {
    type: "number | string",
    default: '"70vh"',
    description: "The most height it takes, in px or as CSS. The rows scroll in it.",
  },
  defaultActive: {
    type: "{ id: string; column: string }",
    default: "the first cell",
    description: "The cell that Tab reaches first.",
  },
  onActiveChange: {
    type: "(place: { id: string; column: string } | null) => void",
    description: "Called when somebody comes to another cell. null for a header.",
  },
  onRangeChange: {
    type: "(range: { from: GridPlace; to: GridPlace } | null) => void",
    description: "Called when other cells are marked, with the two corners.",
  },
  handleRef: {
    type: "Ref<DataGridHandle<Row>>",
    description:
      "Gets what can be done from outside: focus, reveal, select, edit, change, problem, mark, announce, getState and subscribe.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "Rows are on their way. Without any there are grey bars.",
  },
  error: {
    type: "ReactNode",
    description: "What went wrong, in a sentence. It stands above the rows that are there.",
  },
  onRetry: { type: "() => void", description: "Adds a button to the error that tries again." },
  empty: {
    type: "ReactNode",
    default: '"Nothing here yet"',
    description: "What stands in place of the rows when there are none at all.",
  },
  noMatches: {
    type: "ReactNode",
    default: '"Nothing matches"',
    description:
      "The same when the search or a filter hides them all. A text gets a button that clears both.",
  },
  labels: {
    type: "Partial<DataGridLabels>",
    description:
      "The words, for another language: sortBy, marked, fixed, gone, emptied, misread, saving, refused, overwritten, sorted, unsorted, matching, empty, noMatches, clear, retry, loading, yes and no.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the reader's own",
    description: "The language of its numbers and days, and how a typed number is read.",
  },
  children: {
    type: "ReactNode",
    description: "What stands below the rows and reads the grid, such as a DataGridStatus.",
  },
};

const statusRows: PropDocs<DataGridStatusOwnProps> = {
  total: {
    type: "number",
    description: "How many rows there are in all, when a filter hides some of them.",
  },
  labels: {
    type: "Partial<DataGridStatusLabels>",
    description: "The words, for another language: rows and cells.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the reader's own",
    description: "The language of its numbers.",
  },
  children: { type: "ReactNode", description: "Stands at the end, such as sums or a button." },
};

export default {
  kind: "component",
  id: "data-grid",
  title: "Data Grid",
  description: "A sheet of cells to move through and fill in with the keyboard, as a spreadsheet.",
  category: "data-display",
  keywords: [
    "spreadsheet",
    "editable table",
    "editable cells",
    "cell selection",
    "bulk edit",
    "price list editor",
    "virtualized grid",
    "excel",
  ],
  imports: ["DataGrid", "useDataTable", "applyGridChanges"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage:
    'const columns = [\n  { id: "name", header: "Product", rowHeader: true, edit: "text" },\n  { id: "price", header: "Price", edit: "number", align: "end" as const },\n];\n\nexport function Prices({ products }: { products: { id: string; name: string; price: number }[] }) {\n  const [rows, setRows] = useState(products);\n  const table = useDataTable({\n    rows,\n    columns,\n    getRowId: (product) => product.id,\n    defaultState: { pageSize: "all" },\n  });\n\n  return (\n    <DataGrid\n      table={table}\n      label="Prices"\n      onCellsChange={(changes) =>\n        setRows((last) => applyGridChanges(last, changes, (product) => product.id))\n      }\n    />\n  );\n}',
  clientUsage: true,
  examples: ["data-grid-basic", "data-grid-with-status", "data-grid-wide", "data-grid-read-only"],
  exampleTitles: {
    "data-grid-basic": "A price list to fill in",
    "data-grid-with-status": "Saved on a server, with a line below",
    "data-grid-wide": "100,000 rows by 200 columns",
    "data-grid-read-only": "Only to look at",
  },
  notes: [
    {
      id: "which-one",
      title: "Data Grid or Data Table",
      text: "Take `DataTable` when people read rows, open them or tick them: it is lighter, its cells are as wide as what is in them, and a screen reader goes through it with its usual keys. Take `DataGrid` when people fill in many cells one after the other, or mark cells to copy and add up. It takes over the arrow keys, which is only worth it then. For one value on a page, `InlineEdit` is enough.",
    },
    {
      id: "columns",
      title: "Columns that can be changed",
      text: 'A column with an `edit` can be changed, one without is fixed. `"text"` and `"number"` are there. `validate` says what is wrong with a value: the cell is marked, and the value stays, since people correct a sheet in any order. What isn\'t a number in a column of numbers stays as it was typed, too, so check the values again before you use them. A column without a `width` is 160px wide, and the last one without takes the room that is left.',
    },
    {
      id: "changes",
      title: "Your rows are yours",
      text: "The grid holds no copy of the data. `onCellsChange` gets one list for one deed: a typed value is a list of one, Delete over fifty cells a list of fifty. Give changed rows as new objects, as `applyGridChanges` does. A promise shows the new values at once, and gives the old ones back when it is refused, with the error's message at the cells. F2 there begins with what couldn't be saved, and Escape or the old value takes the message away. Set the rows before the promise ends. When somebody else has changed a cell meanwhile, the one who typed last wins, and what it said stands at the cell.",
      code: '<DataGrid\n  table={table}\n  label="Prices"\n  onCellsChange={async (changes) => {\n    await savePrices(changes);\n    setRows((last) => applyGridChanges(last, changes, getRowId));\n  }}\n/>',
    },
    {
      id: "order",
      title: "Rows stay where they are",
      text: "In a sorted grid a row doesn't jump away when its value changes, and one that no longer meets the filter stays in sight. Both happen with the next sort, filter or search. A new row stands behind the one it follows in `rows`. With `mode: \"server\"` the order is your server's, so leave it as it is after a change.",
    },
    {
      id: "speed",
      title: "Long and wide sheets",
      text: "Only the rows in view are in the page, and from 30 columns on only the columns in view. A step with the arrow keys draws two cells. A cell without a `cell` function of yours is drawn again only when its value is another one, so leave it out where the value will do. Write the columns outside the component. The browser's own search and its printer find only what is in view: give people `DataTableSearch`, and a file from `toCsv` to print.",
    },
    {
      id: "parts",
      title: "Parts of your own",
      text: "What stands inside `<DataGrid>` can ask `useDataGridState` for what is marked, and `useDataGrid` for functions that go to a cell, mark, change and say something. A part draws again only when its own piece of the state is another one.",
      code: "function Marked() {\n  const range = useDataGridState((state) => state.range);\n  return <p>{range ? range.end.row - range.start.row + 1 : 0} rows marked</p>;\n}",
    },
    {
      id: "composed",
      title: "Japanese, Chinese and Korean",
      text: "A browser gives the first key on a cell as a plain letter, before it can become part of a word. So people who write that way begin with Enter, F2 or a double click. The Enter that ends a word doesn't end the edit.",
    },
  ],
  props: [
    { component: "DataGrid", rows: gridRows, inherits: renderNote("div") },
    { component: "DataGridStatus", rows: statusRows, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      lines: ["grid", "rows"],
      selection: ["range", "rows", "cell"],
      state: ["ready", "read-only", "loading", "empty", "error"],
    },
    except: [
      {
        when: { state: ["read-only", "loading", "empty", "error"], size: ["sm", "lg"] },
        why: "Drawn at md: only the height of the rows differs.",
      },
      {
        when: { state: ["read-only", "loading", "empty", "error"], lines: ["rows"] },
        why: "Drawn with lines around the cells: the others differ as in a grid that is ready.",
      },
      {
        when: {
          state: ["read-only", "loading", "empty", "error"],
          selection: ["rows", "cell"],
        },
        why: "Drawn with a range: it looks the same until somebody marks something.",
      },
      {
        when: { size: ["sm", "lg"], lines: ["rows"] },
        why: "Drawn with lines around the cells: the height of the rows is the same without them.",
      },
      {
        when: { size: ["sm", "lg"], selection: ["rows", "cell"] },
        why: "Drawn with a range: what can be marked doesn't change the height of the rows.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Tab",
      action:
        "Goes into the grid, to the cell where one was last, and out of it. After an edit that ended with Tab it goes on to the next cell that can be changed, until Escape or an arrow key.",
    },
    { keys: "Arrow keys", action: "Go from cell to cell, and up into the header." },
    {
      keys: "Home, End",
      action: "Go to the first and the last cell of the row, with Ctrl of the whole grid.",
    },
    {
      keys: "Ctrl + an arrow key",
      action: "Goes to the first or the last cell that way. On a Mac with Cmd too.",
    },
    { keys: "Page Up, Page Down", action: "Go up and down by as many rows as are in view." },
    { keys: "Shift + a key that moves", action: "Marks up to there." },
    {
      keys: "Ctrl + Space, Shift + Space, Ctrl + A",
      action: "Mark the column, the row and everything.",
    },
    { keys: "A letter", action: "Writes in place of the old value." },
    { keys: "Enter or F2", action: "Changes the old value. On a header, Enter sorts." },
    {
      keys: "Enter, Tab",
      action:
        "While writing, keep the value and go down or on to the next cell that can be changed. With Shift they go back. After a few Tabs, Enter goes to the next row where the first of them began.",
    },
    {
      keys: "Escape",
      action: "While writing, leaves the old value. Else marks nothing any more.",
    },
    { keys: "Delete or Backspace", action: "Empties the marked cells." },
  ],
  accessibility:
    "A real table with role=grid and one Tab stop. As rows and columns are missing from the page, aria-rowcount and aria-colcount say how many there are, and each row and cell says which one it is. The keys move the real focus, so a screen reader reads each cell with its headers; tell people to use the arrow keys in the grid, since a screen reader's own table keys only find what is in the page. Cells that can't be changed are aria-readonly, a value with a mistake is aria-invalid and described by the words that stand at it, and so is its field. What is wrong with a new value, or wasn't saved, is said with the name of its cell, since people are in another one by then. How much is marked is said once it rests. The frame of a marked block, the corner of a cell with a remark and the frame of the active cell are lines, so forced colours show them. On a touch screen a tap goes to a cell, a second one writes, a drag scrolls, and round handles make the block larger.",
  motion: "The text of a cell that is being saved pulses, and stands still with reduced motion.",
} as const satisfies Item;
