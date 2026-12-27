import type { DataTableBodyOwnProps, DataTableOwnProps, DataTableRowOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const tableRows: PropDocs<DataTableOwnProps<unknown>> = {
  table: { type: "DataTableModel<Row>", description: "What useDataTable gives." },
  label: {
    type: "string",
    description: "Names the table for screen readers. Needed when there is no caption.",
  },
  caption: { type: "ReactNode", description: "A line at the table that names it for everybody." },
  features: {
    type: "TableFeature<Row>[]",
    description:
      "Additions, each made by a hook of its own, such as useVirtualTable. An addition can also say what a press on a row does, as useRecordPanel does.",
  },
  empty: {
    type: "ReactNode",
    default: '"Nothing here yet"',
    description: "What stands in place of the rows when there are none: a text, or an EmptyState.",
  },
  noMatches: {
    type: "ReactNode",
    default: '"Nothing matches"',
    description:
      "The same when the search or a filter hides them all. A text gets a button that clears both.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description:
      "New rows are on their way. The old ones stay, dimmed. Without any there are grey bars.",
  },
  loadingRows: {
    type: "number",
    default: "5",
    description: "How many rows of grey bars stand there until the first ones come.",
  },
  error: {
    type: "ReactNode",
    description: "What went wrong, in a sentence. It stands above the rows that are there.",
  },
  onRetry: { type: "() => void", description: "Adds a button to the error that tries again." },
  rowHref: {
    type: "(row: Row) => string | undefined",
    description:
      "Where a row leads. The cell that names the row holds the link, and the whole row opens it.",
  },
  renderLink: {
    type: "({ href }) => ReactElement",
    description: "Draws those links with your router's own.",
  },
  onRowAction: {
    type: "(row: Row, event: MouseEvent) => void",
    description:
      "Called when a row is pressed, but not on a link, a button or a field in it. The cell that names the row becomes a button, for the keyboard.",
  },
  rowTone: {
    type: "(row: Row) => TableRowProps['tone']",
    description:
      "Marks a row that needs a look: success, warning or error. Say why in one of its cells, too.",
  },
  rowActions: {
    type: "(row: Row) => ReactNode",
    description: "What stands at the end of each row, such as a menu.",
  },
  labels: {
    type: "Partial<DataTableLabels>",
    description:
      "The words, for another language: selectPage, selectRow, select, actions, sorted, unsorted, matching, empty, noMatches, clear, retry, loading, yes and no.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the reader's own",
    description: "The language of its numbers and days.",
  },
  children: {
    type: "ReactNode",
    default: "all three parts",
    description:
      "For a table drawn by hand: the header, the body and the footer, or parts of yours.",
  },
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
  stripes: { type: "boolean", default: "false", description: "Tints every second row." },
  stickyHeader: {
    type: 'boolean | "page"',
    default: "false",
    description:
      "Keeps the header in sight. true: while the box scrolls, which needs maxHeight. page: while the page scrolls.",
  },
  maxHeight: {
    type: "number | string",
    description: "The most height the box of the table takes, in px or as CSS.",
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

const bodyRows: PropDocs<DataTableBodyOwnProps<unknown>> = {
  children: {
    type: "(entry: TableEntry<Row>) => ReactNode",
    default: "a DataTableRow for each",
    description:
      "Draws an entry as a tr: a row, or what a feature has put between them, which kind tells. undefined leaves it to the table.",
  },
};

const rowRows: PropDocs<DataTableRowOwnProps<unknown>> = {
  entry: { type: "TableEntry<Row>", description: "What DataTableBody gives to its function." },
  children: { type: "ReactNode", description: "Cells of your own, in place of the columns'." },
};

export default {
  kind: "component",
  id: "data-table",
  title: "Data Table",
  description: "A table that sorts, selects, pins and pages your rows, from a list of columns.",
  category: "data-display",
  keywords: [
    "data grid",
    "sortable table",
    "selectable rows",
    "clickable rows",
    "server table",
    "table footer",
    "tanstack table",
    "crud",
  ],
  imports: ["DataTable", "useDataTable"],
  usage:
    'const columns = [\n  { id: "name", header: "Room", rowHeader: true, sortable: true },\n  { id: "seats", header: "Seats", align: "end" as const, sortable: true },\n];\n\nexport function Rooms({ rooms }: { rooms: { id: string; name: string; seats: number }[] }) {\n  const table = useDataTable({ rows: rooms, columns, getRowId: (room) => room.id });\n\n  return <DataTable table={table} label="Rooms" />;\n}',
  clientUsage: true,
  examples: [
    "data-table-basic",
    "data-table-together",
    "data-table-select-rows",
    "data-table-row-links",
    "data-table-server",
    "data-table-pinned",
    "data-table-with-totals",
    "data-table-row-menu",
  ],
  exampleTitles: {
    "data-table-together": "With search, filters, columns and pages",
    "data-table-select-rows": "Rows to select",
    "data-table-row-links": "Every row opens a page",
    "data-table-server": "Rows from a server",
    "data-table-pinned": "Pinned columns and groups",
    "data-table-with-totals": "Totals",
    "data-table-row-menu": "A menu for each row",
  },
  notes: [
    {
      id: "which-one",
      title: "Data Table or Table",
      text: "`Table` is the look: you write its rows and cells. `DataTable` draws them from columns, and `useDataTable` holds the sort, the filters, the pages and what is selected. Everything around it, such as `DataTableSearch` and `DataTablePagination`, takes the same `table`, and stands where you put it.",
    },
    {
      id: "columns",
      title: "What a column says",
      text: "`header` is its name, `value` what it is sorted and searched by, and `cell` how it looks. Without a `cell`, a number stands there without separators, since it may be a year, a `Date` as a day, and `true` as Yes. For amounts, dates, people, states, tags and buttons there are ready cells, such as `NumberCell` and `PersonCell`: Data Table Cells. Set `rowHeader` on the column that names the row: a screen reader then says whose value each cell holds. Write the columns outside the component, or keep them with `useMemo`.",
      // biome-ignore lint/suspicious/noTemplateCurlyInString: it is source code to show
      code: 'const columns: DataColumn<Order>[] = [\n  { id: "id", header: "Order", rowHeader: true, sortable: true },\n  { id: "total", header: "Total", align: "end", sortable: true, cell: (order) => euros.format(order.total) },\n  { id: "paid", header: "Paid", footer: (rows) => `${rows.filter(({ paid }) => paid).length} paid` },\n];',
    },
    {
      id: "rows",
      title: "Rows that open something",
      text: "Give `rowHref` when a row has a page of its own: it is a real link, so a middle click and the browser's menu work on it. Give `onRowAction` for anything else, such as a drawer. Neither runs when somebody presses a button or a checkbox in the row, or marks a text to copy it.",
      // biome-ignore lint/suspicious/noTemplateCurlyInString: it is source code to show
      code: '<DataTable\n  table={table}\n  label="Orders"\n  rowHref={(order) => `/orders/${order.id}`}\n  renderLink={({ href }) => <Link href={href} />}\n/>',
    },
    {
      id: "states",
      title: "Loading, empty and errors",
      text: "While new rows load, the old ones stay, so that nobody loses the place. An `error` stands above them. Nothing at all and nothing that matches are two messages: the second has a button that clears the search and the filters.",
    },
    {
      id: "phone",
      title: "On a phone",
      text: "The table scrolls sideways, and a pinned column stays. If people read whole rows there, show them as cards: `DataTableLayout` changes between the table and `DataTableCards` by its own width, and both draw from the same `table`.",
      code: '<DataTableLayout\n  table={<DataTable table={table} label="Orders" />}\n  cards={<DataTableCards table={table} label="Orders" />}\n/>',
    },
    {
      id: "speed",
      title: "Which rows are drawn again",
      text: "A row is drawn again when its own object is another one, so change a row by copying it. A `cell` that reads `context.table` is drawn again with each change of the table. For more than a few hundred rows on one page, add `useVirtualTable`.",
    },
    {
      id: "said-aloud",
      title: "What is said aloud",
      text: "The table says a new order, and after a search how many rows match. It says nothing after a filter: `DataTableFilters` and `FilterBar` do that. If you change `filters` with a control of your own, say the number there.",
    },
  ],
  props: [
    { component: "DataTable", rows: tableRows, inherits: renderNote("div") },
    { component: "DataTableBody", rows: bodyRows },
    { component: "DataTableRow", rows: rowRows },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      lines: ["rows", "grid", "none"],
      surface: ["plain", "card"],
      selection: ["none", "single", "multiple"],
      state: ["ready", "loading", "refreshing", "empty", "error"],
    },
    except: [
      {
        when: { state: ["loading", "refreshing", "empty", "error"], size: ["sm", "lg"] },
        why: "Drawn at md: only the height of the rows differs.",
      },
      {
        when: { state: ["loading", "refreshing", "empty", "error"], lines: ["grid", "none"] },
        why: "Drawn with lines between the rows: the others differ as in a table that is ready.",
      },
      {
        when: {
          state: ["loading", "refreshing", "empty", "error"],
          selection: ["single", "multiple"],
        },
        why: "Drawn without a selection, since there is little or nothing to select.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes through the buttons, links and checkboxes of the table." },
    {
      keys: "Enter or Space",
      action: "On a header, sorts by its column: ascending, descending, not at all.",
    },
    { keys: "Shift + Enter", action: "On a header, sorts by its column after the others." },
    { keys: "Space", action: "On a checkbox, selects its row." },
    { keys: "Shift + Space", action: "On a checkbox, selects the rows since the last one, too." },
    {
      keys: "Arrow keys",
      action:
        "Scroll a table that is wider or higher than its box, once the box has the focus. Between radio buttons they select the next row.",
    },
  ],
  accessibility:
    "A real table, named by `label` or its caption. Only the first column it is sorted by has aria-sort, as ARIA asks; the others show an arrow and their number. Each checkbox is named after its row, \"Select INV-1042\", so give the column that names the row a value people know. While rows load the table is aria-busy, and a polite message tells a new order and how many rows a search leaves, because several screen readers say nothing after a sort. A header that holds more than its sort button takes its name from the column alone. The arrow keys aren't taken: people go through the cells with their screen reader's own keys. The tone of a row is a colour only, so say the same in one of its cells.",
  motion:
    "While rows load again, they fade and a light goes along below the header. With reduced motion the rows are dimmed at once and the light is a line that stands still.",
  size: {
    limit: 7100,
    why: "Five parts that share what they know of the table: groups of headers, pinned cells, rows that are links or buttons, five states and what is said aloud. More, such as long lists, are features in files of their own.",
  },
} as const satisfies Item;
