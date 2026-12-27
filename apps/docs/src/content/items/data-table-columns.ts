import type { ColumnListOwnProps, DataTableColumnsOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const shared = {
  table: { type: "DataTableModel<Row>", description: "What useDataTable gives." },
  reorder: {
    type: "boolean",
    default: "true",
    description: "Lets people put the columns in order, by dragging or with each handle's menu.",
  },
  pinning: {
    type: "boolean",
    default: "true",
    description: "Adds a button to each column that pins it to a side.",
  },
  search: {
    type: '"auto" | boolean',
    default: '"auto"',
    description: 'A field that finds columns. "auto" shows it from ten columns on.',
  },
  density: {
    type: "{ value; onValueChange }",
    description: "Adds a choice of the rows' height. Give the same value to the table's size.",
  },
  onReset: {
    type: "() => void",
    description: "Runs after Reset, such as to forget a saved view.",
  },
  labels: {
    type: "Partial<DataTableColumnsLabels>",
    description:
      "The words, for another language: hidden, search, noneFound, pinnedStart, columns, pinnedEnd, pin, pinToStart, pinToEnd, unpin, locked, last, inUse, showAll, hideAll, reset, density, low, medium and high.",
  },
  moveLabels: {
    type: "Partial<SortableListLabels>",
    description: "The words of the handles and their menus, for another language.",
  },
} as const;

const listRows: PropDocs<ColumnListOwnProps<unknown>> = {
  ...shared,
  label: {
    type: "string",
    default: '"Columns"',
    description: "Names the list for screen readers.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height of a line: 32, 40 or 52px.",
  },
};

const buttonRows: PropDocs<DataTableColumnsOwnProps<unknown>> = {
  ...shared,
  label: {
    type: "string",
    default: '"Columns"',
    description: "What the button says, and the name of what it opens.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height of the button: 32, 40 or 44px.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the reader's own",
    description: "The language of the number of hidden columns.",
  },
  side: {
    type: '"top" | "bottom" | "left" | "right" | "inline-start" | "inline-end"',
    default: '"bottom"',
    description: "On which side of the button the list opens.",
  },
  align: {
    type: '"start" | "center" | "end"',
    default: '"end"',
    description: "Along which edge of the button it opens.",
  },
};

export default {
  kind: "component",
  id: "data-table-columns",
  title: "Data Table Columns",
  description: "A panel where people choose which columns a table shows, their order and pins.",
  category: "data-display",
  keywords: [
    "column visibility",
    "column chooser",
    "column order",
    "pin columns",
    "view options",
    "table settings",
  ],
  imports: ["DataTable", "DataTableColumns", "useDataTable"],
  usage:
    'const columns = [\n  { id: "name", header: "Room", rowHeader: true, hideable: false },\n  { id: "seats", header: "Seats" },\n  { id: "floor", header: "Floor" },\n];\n\nexport function Rooms({ rooms }: { rooms: { id: string; name: string; seats: number; floor: number }[] }) {\n  const table = useDataTable({ rows: rooms, columns, getRowId: (room) => room.id });\n\n  return (\n    <>\n      <DataTableColumns table={table} />\n      <DataTable table={table} label="Rooms" />\n    </>\n  );\n}',
  clientUsage: true,
  examples: [
    "data-table-columns-basic",
    "data-table-columns-order-and-pins",
    "data-table-columns-in-a-drawer",
  ],
  exampleTitles: {
    "data-table-columns-basic": "Show and hide",
    "data-table-columns-order-and-pins": "Order, pins and row height",
    "data-table-columns-in-a-drawer": "The list alone, in a drawer",
  },
  notes: [
    {
      id: "columns",
      title: "What a column allows",
      text: "`hideable: false` keeps a column in sight, for the one that names the rows. `reorderable: false` keeps it at its place. When a `header` is a picture, give the column a `label` too: the list needs a word.",
    },
    {
      id: "remember",
      title: "Remembering the choice",
      text: "Hidden columns, order and pins are in the table's state. `DataTableViews` saves them under a name, and `onStateChange` gives them to you to keep. A column that a later version of your app adds stands at its place among the `columns`, not at the end of an old order.",
    },
    {
      id: "in-use",
      title: "Hidden and still in use",
      text: 'Hiding a column doesn\'t take its sort or its filter away. The list then says "Still in use" beside it, so that nobody wonders where the rows have gone.',
    },
  ],
  props: [
    {
      component: "DataTableColumns",
      rows: buttonRows,
      inherits: {
        text: "Also takes every prop of",
        label: "Button",
        href: "/docs/components/button/",
      },
    },
    { component: "ColumnList", rows: listRows, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      reorder: ["off", "on"],
      pinning: ["off", "on"],
      state: ["default", "some-hidden", "searching"],
    },
    except: [
      {
        when: { state: ["some-hidden", "searching"], size: ["sm", "lg"] },
        why: "Drawn at md: only the height of the lines differs.",
      },
    ],
  },
  keyboard: [
    { keys: "Space", action: "On a checkbox, shows or hides its column." },
    { keys: "Enter or Space", action: "On a handle, opens a menu that moves the column." },
    { keys: "Alt + Arrow up or down", action: "On a handle, moves the column by one place." },
    { keys: "Enter or Space", action: "On a pin, opens the choice of a side." },
    { keys: "Escape", action: "Closes the panel, and the focus goes back to the button." },
  ],
  accessibility:
    'A list of checkboxes and not a menu, since people tick several. The button says how many columns are hidden: "Columns, 3 hidden". A checkbox that can\'t be changed says why, to screen readers too. What dragging does, the menu of each handle does as well, and a polite message tells the new place. After pinning, the focus is on the same pin at its new place in the list.',
  motion:
    "Columns move aside while one is dragged. With reduced motion they change places at once.",
  size: {
    limit: 3600,
    why: "The list and its button in one file: three parts to drag between, pins, a search, the reasons why a column stays, and 21 words.",
  },
} as const satisfies Item;
