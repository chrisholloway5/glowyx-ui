import type { DataTablePaginationOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<DataTablePaginationOwnProps<unknown>> = {
  table: {
    type: "DataTableModel<Row>",
    description: "What useDataTable gives. Pages, sizes and the selection are read from it.",
  },
  pageSizes: {
    type: '(number | "all")[] | false',
    default: "[10, 25, 50, 100]",
    description:
      'How many rows a page can hold. "all" may be among them, and the present one always is. false hides the choice.',
  },
  variant: {
    type: '"numbers" | "compact" | "simple"',
    default: '"numbers"',
    description:
      'A button for each page, "3 of 12" between two arrows, or only Previous and Next. Where there is less room than 40rem, numbers become compact by themselves.',
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Buttons of 32, 40 or 44px. Give it the size of the table.",
  },
  showSelected: {
    type: "boolean",
    default: "true",
    description: "Says how many rows are selected, and how many of those are out of sight.",
  },
  jump: {
    type: "boolean",
    default: "false",
    description: "Adds a field that goes to a page by its number.",
  },
  sticky: {
    type: "boolean",
    default: "false",
    description:
      "Keeps the line at the bottom of the window, or of the box that scrolls, while the table is in view.",
  },
  hasNext: {
    type: "boolean",
    default: "whether the page is full",
    description:
      "Whether there is a next page, for a server that doesn't know how many rows there are.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description:
      "The page is on its way. The pressed button is marked, and another one can be pressed.",
  },
  disabled: { type: "boolean", default: "false", description: "Puts all of it out of use." },
  label: {
    type: "string",
    default: '"Table pages"',
    description: "Accessible name of the navigation landmark.",
  },
  labels: {
    type: "Partial<DataTablePaginationLabels>",
    description:
      "The words it writes, for another language: range, openRange, empty, pageSize, all, selected, allSelected, otherPages, hidden and elsewhere, and those of Pager for the buttons. Those with numbers are functions, which get them as text.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the reader's own",
    description: "The language of its numbers.",
  },
  target: {
    type: "RefObject<HTMLElement | null>",
    default: "the nearest table",
    description: "The box that goes back to its top with another page.",
  },
};

export default {
  kind: "component",
  id: "data-table-pagination",
  title: "Data Table Pagination",
  description:
    "The line below a table: rows selected, rows shown, rows per page and the page buttons.",
  category: "data-display",
  keywords: [
    "table footer",
    "rows per page",
    "page size",
    "page numbers",
    "selected rows",
    "tanstack table pagination",
  ],
  imports: ["DataTablePagination", "useDataTable"],
  usage:
    'const rows = Array.from({ length: 86 }, (_, index) => ({ id: String(index + 1) }));\nconst columns = [{ id: "id", header: "Booking" }];\n\nexport function Bookings() {\n  const table = useDataTable({ rows, columns, getRowId: (row) => row.id });\n\n  return (\n    <>\n      {/* Your table, with table.pageRows. */}\n      <DataTablePagination table={table} label="Pages of bookings" />\n    </>\n  );\n}',
  clientUsage: true,
  examples: [
    "data-table-pagination-basic",
    "data-table-pagination-unknown-total",
    "data-table-pagination-sticky",
  ],
  exampleTitles: { "data-table-pagination-unknown-total": "A server without a total" },
  notes: [
    {
      id: "which-one",
      title: "Without a table",
      text: "A list of cards or search results has no table state. Take `Pager`, which needs only a page and a number.",
    },
    {
      id: "server",
      title: "Rows from a server",
      text: 'With `mode: "server"` give `useDataTable` the `rowCount` when you know it. Without it the line reads "51 to 75", there is no last page, and Next follows `hasNext`. Keep the old rows on the screen while the new ones load, and leave out answers for a page that people have left again.',
    },
    {
      id: "out-of-sight",
      title: "Selected rows out of sight",
      text: 'Rows stay selected when people go to another page or filter. So that nobody deletes what they can\'t see, the line says it: "14 selected, 10 on other pages". A server\'s table doesn\'t know where its other rows are, and says "10 not on this page".',
    },
    {
      id: "scroll",
      title: "Where a new page begins",
      text: "The table's box goes back to its top. When the table's head has left the window, the page goes to it, below what sticks there if `scroll-padding-top` says so. A page that your code sets scrolls nothing.",
    },
  ],
  props: [{ component: "DataTablePagination", rows: props, inherits: renderNote("nav") }],
  variants: {
    axes: {
      variant: ["numbers", "compact", "simple"],
      size: ["sm", "md", "lg"],
      selected: ["off", "on"],
      state: ["middle", "first", "last", "unknown-total", "one-page"],
    },
    except: [
      {
        when: { variant: ["numbers"], state: ["unknown-total"] },
        why: "Numbers need a last page. It is drawn as compact.",
      },
      {
        when: { variant: ["compact", "simple"], state: ["one-page"] },
        why: "One page has no buttons, so all variants look the same.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves from rows per page to the buttons of the pages." },
    { keys: "Enter or Space", action: "Goes to the page. The focus stays on the button." },
    { keys: "Arrow Down", action: "Opens the choice of rows per page." },
  ],
  accessibility:
    'It is a navigation landmark: name it after the table, such as "Pages of bookings". After a change screen readers say "Page 3 of 12", once the rows are there. The focus stays on the pressed button, also when the page scrolls to the top of the table. A button without a page to go to can still be focused. While it is sticky, rows that get the focus scroll clear of it. It isn\'t printed.',
} as const satisfies Item;
