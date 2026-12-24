import type { TableHeadOwnProps, TableProps, TableSortButtonProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, partsNote, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs, PropRow } from "../types.ts";

const tableProps = {
  render: renderRow,
  className: classNameRow,
} satisfies Partial<PropDocs<TableProps>>;

const tableRowProps: Record<string, PropRow> = {
  "data-selected": {
    type: "boolean",
    default: "false",
    description:
      'Gives a selected row a background, as data-state="selected" does in code written for shadcn/ui. The fill is faint, so keep a checkbox in the row as the sign.',
  },
};

const tableHeadProps: PropDocs<TableHeadOwnProps> = {
  sort: {
    type: '"ascending" | "descending"',
    description:
      "How this column is sorted, when it is the sorted one. Sets aria-sort. Leave it out on every other column.",
  },
};

const tableSortButtonProps = {
  render: renderRow,
  className: classNameRow,
} satisfies Partial<PropDocs<TableSortButtonProps>>;

export default {
  kind: "component",
  id: "table",
  title: "Table",
  description: "A semantic table with a caption, header, body, footer and sortable columns.",
  category: "data-display",
  keywords: ["data table", "sorting", "rows and columns", "row selection", "grid"],
  imports: [
    "Table",
    "TableBody",
    "TableCaption",
    "TableCell",
    "TableHead",
    "TableHeader",
    "TableRow",
  ],
  usage:
    'export function Orders() {\n  return (\n    <Table>\n      <TableCaption>Recent orders</TableCaption>\n      <TableHeader>\n        <TableRow>\n          <TableHead>Order</TableHead>\n          <TableHead>Customer</TableHead>\n        </TableRow>\n      </TableHeader>\n      <TableBody>\n        <TableRow>\n          <TableHead scope="row">#1042</TableHead>\n          <TableCell>Ana Silva</TableCell>\n        </TableRow>\n      </TableBody>\n    </Table>\n  );\n}',
  examples: ["table-basic", "table-sortable", "table-selectable"],
  props: [
    { component: "Table", rows: tableProps, inherits: partsNote },
    { component: "TableRow", rows: tableRowProps },
    { component: "TableHead", rows: tableHeadProps },
    { component: "TableSortButton", rows: tableSortButtonProps, inherits: renderNote("button") },
  ],
  // What it holds makes its look: the examples show the parts.
  variants: null,
  keyboard: [
    { keys: "Enter or Space", action: "On a sort button, sorts its column." },
    {
      keys: "Arrow keys",
      action: "Scroll a table that is wider than its container, once the table has focus.",
    },
  ],
  accessibility:
    'Name the table with TableCaption, and use TableHead for header cells. The cell that names a row, such as an order number, is a TableHead with scope="row": a screen reader then says whose value each cell holds. In a sortable column, sort on TableHead sets aria-sort, and TableSortButton is the button that changes it; its arrow is hidden from screen readers. In a table with rows to select, name each checkbox after its row: the checkbox tells a screen reader what is selected. aria-selected colours a row too, but is for a grid and says little in a plain table. A table wider than its container scrolls sideways, and joins the Tab order so keyboard users can scroll it. A screen reader then reads its container as a group with the table\'s name.',
  motion: "Colours change over 150 ms; at once with reduced motion.",
} as const satisfies Item;
