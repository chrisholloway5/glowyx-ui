import type {
  DataGridNextErrorOwnProps,
  DataGridRowButtonsOwnProps,
  GridHistory,
  GridRows,
  UseGridHistoryOptions,
  UseGridRowsOptions,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const historyOptions: PropDocs<UseGridHistoryOptions> = {
  limit: {
    type: "number",
    default: "100",
    description: "The most steps that are kept. The oldest go first.",
  },
  labels: {
    type: "Partial<GridHistoryLabels>",
    description: "The words, for another language: undone, redone, nothingToUndo, nothingToRedo.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the reader's own",
    description: "The language of the numbers in them.",
  },
};

const history: PropDocs<
  Omit<GridHistory<unknown>, keyof import("glowyx-ui").GridFeature<unknown>>
> = {
  undo: {
    type: "() => void",
    description:
      "Takes the last step back. With the focus in the grid it goes to the step's first cell, else that is only scrolled to.",
  },
  redo: { type: "() => void", description: "Takes it forward again." },
  canUndo: { type: "boolean", description: "Whether there is a step back." },
  canRedo: { type: "boolean", description: "Whether there is one forward." },
  clear: {
    type: "() => void",
    description: "Forgets all steps, such as after loading other rows.",
  },
};

const rowOptions: PropDocs<UseGridRowsOptions<unknown>> = {
  create: {
    type: "() => Row",
    description: "Required. Makes an empty row, with an id that no other one has.",
  },
  onInsert: {
    type: "(rows: Row[], after: string | null) => void | Promise<unknown>",
    description:
      "Put them into your rows behind the one with the id after, or at the start when it is null. While a promise is on its way no second row can be made.",
  },
  onDuplicate: {
    type: "(ids: string[]) => void | Promise<unknown>",
    description: "Copy the rows with these ids, each behind its own.",
  },
  onDelete: {
    type: "(ids: string[]) => void | Promise<unknown>",
    description: "Take the rows with these ids away.",
  },
  labels: {
    type: "Partial<GridRowsLabels>",
    description: "The words, for another language: added, deleted and failed.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the reader's own",
    description: "The language of the numbers in them.",
  },
};

const rows: PropDocs<Omit<GridRows<unknown>, keyof import("glowyx-ui").GridFeature<unknown>>> = {
  insert: {
    type: "() => void",
    description: "Adds a row below the marked ones, and goes to its first cell to fill in.",
  },
  duplicate: { type: "() => void", description: "Copies the rows that have a marked cell." },
  remove: { type: "() => void", description: "Deletes them." },
  can: {
    type: "{ insert: boolean; duplicate: boolean; remove: boolean }",
    description: "What you gave a function for.",
  },
  busy: {
    type: '"insert" | "duplicate" | "remove" | null',
    description: "What is being done, for as long as your promise is on its way.",
  },
  error: { type: "string", description: "Why the last one didn't work, until the next." },
};

const buttonRows: PropDocs<DataGridRowButtonsOwnProps> = {
  rows: {
    type: "GridRows<Row>",
    description: "Required. What useGridRows gives. Only what it has a function for gets a button.",
  },
  labels: {
    type: "Partial<DataGridRowButtonsLabels>",
    description: "The words, for another language: group, insert, duplicate and remove.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the reader's own",
    description: "The language of its numbers.",
  },
};

const errorRows: PropDocs<DataGridNextErrorOwnProps> = {
  labels: {
    type: "Partial<DataGridNextErrorLabels>",
    description: "The words, for another language: next and none.",
  },
};

export default {
  kind: "component",
  id: "data-grid-editing",
  title: "Data Grid Editing",
  description: "Editors for a data grid, a way back, and rows to add, copy and delete.",
  category: "data-display",
  keywords: [
    "cell editor",
    "inline cell editing",
    "undo redo table",
    "add row",
    "delete rows",
    "date cell",
    "dropdown cell",
    "cell validation",
  ],
  imports: ["DataGrid", "gridEditors", "useDataTable", "applyGridChanges", "useGridHistory"],
  usageImports: [{ from: "react", names: ["useState"] }],
  needs: ["data-grid", "use-grid-history", "use-grid-rows"],
  usage:
    'interface Task {\n  id: string;\n  name: string;\n  due: string | null;\n  done: boolean;\n}\n\nconst columns = [\n  { id: "name", header: "Task", rowHeader: true, edit: "text" },\n  { id: "due", header: "Due", edit: "date" },\n  { id: "done", header: "Done", edit: "checkbox" },\n];\n\nexport function Tasks({ tasks }: { tasks: Task[] }) {\n  const [rows, setRows] = useState(tasks);\n  const history = useGridHistory<(typeof tasks)[number]>();\n  const table = useDataTable({\n    rows,\n    columns,\n    getRowId: (task) => task.id,\n    defaultState: { pageSize: "all" },\n  });\n\n  return (\n    <DataGrid\n      table={table}\n      label="Tasks"\n      editors={gridEditors}\n      features={[history]}\n      onCellsChange={(changes) =>\n        setRows((last) => applyGridChanges(last, changes, (task) => task.id))\n      }\n    />\n  );\n}',
  clientUsage: true,
  examples: [
    "data-grid-editing-every-editor",
    "data-grid-editing-checks",
    "data-grid-editing-undo",
    "data-grid-editing-new-rows",
  ],
  exampleTitles: {
    "data-grid-editing-every-editor": "Every editor",
    "data-grid-editing-checks": "Checks, and a way to the next mistake",
    "data-grid-editing-undo": "Undo and redo",
    "data-grid-editing-new-rows": "New, copied and deleted rows",
  },
  notes: [
    {
      id: "editors",
      title: "The editors",
      text: 'Give `gridEditors` to the grid, and name one in each column\'s `edit`. `"text"` and `"number"` are always there. `"select"` takes its choices from the `options` in the column\'s `filter`. `"checkbox"` stands in the cell and is ticked with one press. `"date"` holds "2026-12-24" in your rows and reads what people type: "24/12", "24 Dec", "24122026". `"long-text"` has several lines. `"tags"` holds a list of texts. `"link"` shows an address to follow, and never one that would run a script. Emptied, a choice and a day are `null`, and tags an empty list. An app that needs only one of them can import that alone, such as `GridDateEditor`, and leave the others out of its bundle.',
    },
    {
      id: "own-editor",
      title: "An editor of your own",
      text: "For one line of text, tell `GridFieldEditor` how a value is written and how it is read. For anything else, `useGridEditor` gives your field the keys that end an edit, and `describedBy` is for its `aria-describedby`. `draw` says what the cell shows, `misread` what a wrong value should have been, and `write` and `parse` turn a value into a text and back, for copying and pasting.",
      code: 'function PercentEditor(props: GridEditorProps) {\n  const { write, parse } = PercentEditor;\n  return <GridFieldEditor {...props} inputMode="decimal" write={write} read={parse} />;\n}\nPercentEditor.write = (value: unknown) =>\n  typeof value === "number" ? String(Number((value * 100).toFixed(2))) : String(value ?? "");\nPercentEditor.parse = (text: string) => {\n  const typed = text.replace("%", "").trim();\n  if (!typed) return null;\n  const number = Number(typed);\n  return Number.isNaN(number) ? text : number / 100;\n};\nPercentEditor.draw = (value: unknown) =>\n  typeof value === "number" ? PercentEditor.write(value) + " %" : PercentEditor.write(value);\nPercentEditor.misread = (value: unknown) => (typeof value === "string" ? "number" : undefined);\n\nconst columns = [{ id: "discount", header: "Discount", edit: PercentEditor }];',
    },
    {
      id: "checks",
      title: "Checks",
      text: "`validate` of a column gets the value and its row, and returns what is wrong in a sentence, or nothing. The value stays in the cell, marked, since people put a sheet right in any order. So check again on your server before you use the rows. `DataGridNextError` goes to the next cell with a mistake, also to one your server refused.",
    },
    {
      id: "undo",
      title: "What undo covers",
      text: "One deed is one step, also when it filled or emptied a thousand cells. It goes back to the cell it changed, wherever that has been sorted to. A cell that somebody else has changed since keeps their value. What your server makes of a value, such as a rounded price, is no change of somebody else's when it is in `rows` as your promise ends. And what your promise refused is no step. Rows that were added or deleted aren't steps: before deleting, ask, or show a message with a button that brings them back.",
    },
  ],
  props: [
    { component: "useGridHistory(options)", rows: historyOptions },
    { component: "useGridHistory returns", rows: history },
    { component: "useGridRows(options)", rows: rowOptions },
    { component: "useGridRows returns", rows },
    { component: "DataGridRowButtons", rows: buttonRows, inherits: renderNote("div") },
    { component: "DataGridNextError", rows: errorRows },
  ],
  variants: {
    axes: {
      editor: ["select", "checkbox", "date", "long-text", "tags", "link"],
      state: ["filled", "wrong", "fixed"],
    },
  },
  keyboard: [
    {
      keys: "A letter",
      action:
        "Begins a new value. In a cell with choices it picks the first that begins with it, and more letters look for the whole word.",
    },
    {
      keys: "Enter or F2",
      action: "Changes the old value. On a link, Enter follows it and F2 changes it.",
    },
    { keys: "Space", action: "Ticks a checkbox." },
    {
      keys: "Shift + Enter, Alt + Enter",
      action: "Begin a new line in a long text. Enter alone ends the edit.",
    },
    {
      keys: "Ctrl + Z, Ctrl + Y or Ctrl + Shift + Z",
      action:
        "Take a deed back and forward, with Cmd on a Mac. In a field they are the field's own.",
    },
    { keys: "Ctrl + Enter", action: "Adds a row below, with useGridRows." },
  ],
  accessibility:
    "Each field is named after its column and its row, such as Due, Paint the door. A value that can't be read or that a check objects to is aria-invalid, and its cell is described by the reason. A checkbox and a link take the focus of their cell, so a screen reader names them at once. What undo and the row buttons did is said aloud, with how many cells or rows. After a new row the focus is on its first cell to fill in, unless somebody has gone on meanwhile. After deleting, it stays in the grid or on the button.",
} as const satisfies Item;
