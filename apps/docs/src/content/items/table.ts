import type {
  TableCellOwnProps,
  TableHeadOwnProps,
  TableOwnProps,
  TableProps,
  TableRowOwnProps,
  TableSortButtonProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, partsNote, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs, PropRow } from "../types.ts";

const tableOwnProps: PropDocs<TableOwnProps> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "How high the rows are: 32, 40 or 52px with a line of text in them.",
  },
  lines: {
    type: '"rows" | "grid" | "none"',
    default: '"rows"',
    description: "Lines between the rows, between all cells, or none.",
  },
  stripes: {
    type: "boolean",
    default: "false",
    description: "Tints every second row of a body.",
  },
  stickyHeader: {
    type: 'boolean | "page"',
    default: "false",
    description:
      "Keeps the header in sight. true: while the box scrolls, which needs maxHeight. page: while the page scrolls, as long as the table isn't wider than its box.",
  },
  maxHeight: {
    type: "number | string",
    description:
      "The most height the box takes, in px or as CSS. It then scrolls both ways, and is printed whole.",
  },
  surface: {
    type: '"plain" | "card"',
    default: '"plain"',
    description: "card puts the table on a card, with a border.",
  },
  containerClassName: {
    type: "string",
    description: "Classes for the box around the table, which scrolls.",
  },
};

const tableProps = {
  ...tableOwnProps,
  render: renderRow,
  className: classNameRow,
} satisfies Partial<PropDocs<TableProps>>;

const tableRowOwnProps: PropDocs<TableRowOwnProps> = {
  tone: {
    type: '"default" | "success" | "warning" | "error"',
    default: '"default"',
    description:
      "Marks a row that needs a look, with a bar at its start and a faint fill. Say why in one of its cells: a screen reader hears nothing of it.",
  },
};

const tableRowProps: Record<string, PropRow> = {
  ...tableRowOwnProps,
  "data-selected": {
    type: "boolean",
    default: "false",
    description:
      'Gives a selected row a background, as data-state="selected" does in code written for shadcn/ui. The fill is faint, so keep a checkbox in the row as the sign.',
  },
};

const tableCellProps: PropDocs<TableCellOwnProps> = {
  numeric: {
    type: "boolean",
    default: "false",
    description: "Puts figures at the end of the cell, each digit as wide as the others.",
  },
  pin: {
    type: '"start" | "end"',
    description:
      "Keeps the column at this side while the table scrolls sideways, up to four at each. Set it on the column's cells in every row, the header's and the footer's too.",
  },
  truncate: {
    type: "boolean",
    default: "false",
    description:
      "Keeps the text on one line and cuts what is longer than 16rem, or than a max-w-… class of yours. Put a Truncate in the cell, so that people can read all of it.",
  },
};

const tableHeadProps: PropDocs<TableHeadOwnProps> = {
  ...tableCellProps,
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
  description: "Rows and columns, with sorting, a header that stays and pinned columns.",
  category: "data-display",
  keywords: [
    "data table",
    "data grid",
    "sorting",
    "rows and columns",
    "row selection",
    "sticky header",
    "pinned column",
    "dense table",
  ],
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
  examples: [
    "table-basic",
    "table-sortable",
    "table-selectable",
    "table-dense",
    "table-sticky-header",
    "table-pinned-columns",
    "table-row-tones",
  ],
  exampleTitles: {
    "table-dense": "Small rows with a grid",
    "table-sticky-header": "A header that stays",
    "table-pinned-columns": "Pinned columns",
    "table-row-tones": "Rows with a tone",
  },
  notes: [
    {
      id: "sticky-header",
      title: "Which header stays where",
      text: "A box that scrolls holds its header: it can't stick to the page. So `stickyHeader` goes with `maxHeight`. With `stickyHeader=\"page\"` the box doesn't scroll while the table fits, and the header stays below your own bars, at `--glowyx-sticky-top`. On a screen where the table is too wide it scrolls away with the table, because the box has to scroll sideways.",
      code: '<Table stickyHeader maxHeight="60vh">…</Table>\n\n<Table stickyHeader="page">…</Table>',
    },
    {
      id: "pinned-columns",
      title: "Pinned columns",
      text: "Give `pin` to every cell of the column. Columns that would take more than half of the box scroll along, so a phone keeps the first one and has room left for the others. Pinned cells are opaque. On something other than the page, a card or a dialog, tell the box its colour; a row with a fill of your own sets it twice.",
      code: '<Table containerClassName="[--glowyx-table-surface:var(--accent)]">\n  …\n  <TableRow className="hover:bg-muted/50 hover:[--glowyx-table-fill:--theme(--color-muted/50%)]">',
    },
    {
      id: "long-text",
      title: "Long text",
      text: "Text in a cell wraps. `truncate` keeps it on one line and lets the column grow to 16rem, or to a `max-w-…` class of the cell. With a `Truncate` in it, people read all of the text with a pointer, by keyboard and by touch.",
      code: '<TableCell truncate className="max-w-48">\n  <Truncate>{order.customer}</Truncate>\n</TableCell>',
    },
    {
      id: "own-space",
      title: "Your own space in the cells",
      text: "Between and beyond the three sizes, two variables set the space in every cell. For all tables at once, set them on `:root`:",
      code: '<Table className="[--glowyx-table-cell-x:0.5rem] [--glowyx-table-cell-y:0.25rem]">…</Table>',
    },
  ],
  props: [
    { component: "Table", rows: tableProps, inherits: partsNote },
    { component: "TableRow", rows: tableRowProps },
    { component: "TableHead", rows: tableHeadProps },
    { component: "TableCell", rows: tableCellProps },
    { component: "TableSortButton", rows: tableSortButtonProps, inherits: renderNote("button") },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      lines: ["rows", "grid", "none"],
      stripes: ["off", "on"],
      surface: ["plain", "card"],
    },
    except: [
      {
        when: { lines: ["none"], stripes: ["off"], size: ["sm", "md"] },
        why: "Nothing would part the rows but space, of which only large ones have enough.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter or Space", action: "On a sort button, sorts its column." },
    {
      keys: "Arrow keys",
      action:
        "Scroll a table that is wider or higher than its container, once the container has focus.",
    },
  ],
  accessibility:
    'Name the table with TableCaption, and use TableHead for header cells. The cell that names a row, such as an order number, is a TableHead with scope="row": a screen reader then says whose value each cell holds. In a sortable column, sort on TableHead sets aria-sort, and TableSortButton is the button that changes it; its arrow is hidden from screen readers. In a table with rows to select, name each checkbox after its row: the checkbox tells a screen reader what is selected. aria-selected colours a row too, but is for a grid and says little in a plain table. A table wider or higher than its container scrolls in it, and the container joins the Tab order so keyboard users can scroll it. A screen reader then reads it as a group with the table\'s name. A button that takes the focus is scrolled clear of a header or a column that stays. The tone of a row is a colour only, so say the same in words in one of its cells.',
  motion:
    "Colours and the shadow of a pinned column change over 150 ms; at once with reduced motion.",
  size: {
    limit: 4800,
    why: "Nine parts, and in the same file what keeps a header and columns in sight: where they stop, what lies under them and which of them a phone has room for. The variables' names weigh 150 bytes, and 200 bytes of selectors spare a browser the search through all cells for a pinned one.",
  },
  variables: [
    {
      name: "--glowyx-table-cell-x",
      default: "var(--glowyx-pad-cell, 0.75rem)",
      description: "The space at the sides of a cell, at every size.",
      part: ["table-head", "table-cell"],
    },
    {
      name: "--glowyx-table-cell-y",
      default: "var(--glowyx-pad-cell-y, 0.625rem)",
      description: "The space above and below in a cell, at every size.",
      part: "table-cell",
    },
    {
      name: "--glowyx-table-head-text",
      default: "revert-layer",
      description: "The text of the head; by itself it is as big as the rest.",
      part: "table-head",
    },
    {
      name: "--glowyx-table-head-weight",
      type: "number",
      default: "500",
      description: "How bold the head is.",
      part: "table-head",
    },
    {
      name: "--glowyx-table-line",
      default: "var(--glowyx-line, 1px)",
      description: "The line between rows, columns and around it all.",
      part: "table-cell",
    },
    {
      name: "--glowyx-table-stripe",
      type: "color",
      default: "color-mix(in oklab, var(--muted) 40%, transparent)",
      description: "Every other row of a striped table.",
      part: "table-row",
    },
  ],
} as const satisfies Item;
