import type { DataTableModel, UseDataTableOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseDataTableOptions<unknown>> = {
  rows: {
    type: "readonly Row[]",
    description: "All rows, or in server mode the page as the server gave it.",
  },
  columns: {
    type: "readonly DataColumn<Row>[]",
    description:
      "One for each column: its id and header, and value for what sorting, filtering and searching read. Without value they read the row's property with the column's id.",
  },
  getRowId: {
    type: "(row: Row) => string",
    description:
      "The id of a row, and always the same one. An index is no id: it stays behind when the rows are sorted.",
  },
  mode: {
    type: '"client" | "server"',
    default: '"client"',
    description:
      "client searches, filters, sorts and pages the rows here. server draws them as they are, and your server does that from the state.",
  },
  rowCount: {
    type: "number",
    description:
      "In server mode, how many rows match on all pages. Leave it undefined while nobody knows.",
  },
  state: {
    type: "Partial<DataTableState>",
    description: "The slices of the state that you hold yourself. The hook holds the others.",
  },
  defaultState: {
    type: "Partial<DataTableState>",
    description: "What the table begins with, and what reset goes back to.",
  },
  onStateChange: {
    type: '(next: DataTableState, change: keyof DataTableState | "several") => void',
    description:
      "Called with the whole next state and the name of the slice that changed: several for setState and reset. A new search, filter or sort brings page: 1 with it.",
  },
  selectionMode: {
    type: '"none" | "single" | "multiple"',
    default: '"none"',
    description: "Whether rows can be selected, and how many.",
  },
  isRowSelectable: {
    type: "(row: Row) => boolean",
    description: "false for a row that can't be selected. Without it all can.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: '"en"',
    description: "The language whose order and numbers sorting and searching go by.",
  },
};

const model: PropDocs<DataTableModel<unknown>> = {
  state: {
    type: "DataTableState",
    description:
      "sort, filters, search, page, pageSize, selected, allMatching, expanded, hidden, order, pinned, pinnedRows and widths. All of it is JSON.",
  },
  defaultState: {
    type: "DataTableState",
    description: "What the table began with, and what reset goes back to.",
  },
  pageRows: { type: "readonly Row[]", description: "The rows to draw." },
  visibleColumns: {
    type: "readonly DataColumn<Row>[]",
    description:
      "The columns to draw, in their order, without the hidden ones. Pinned ones come first and last.",
  },
  matchingRows: {
    type: "readonly Row[]",
    description:
      "What the search and the filters leave, sorted, on all pages. In server mode only this page.",
  },
  rowCount: {
    type: "number | undefined",
    description: "How many rows match, on all pages. undefined when only the server knows.",
  },
  pageCount: {
    type: "number | undefined",
    description: "How many pages those are, at least 1.",
  },
  rows: { type: "readonly Row[]", description: "The rows as they were given." },
  columns: { type: "readonly DataColumn<Row>[]", description: "The columns as they were given." },
  mode: { type: '"client" | "server"', description: "As it was given." },
  selectionMode: { type: '"none" | "single" | "multiple"', description: "As it was given." },
  pageSelection: {
    type: '"none" | "some" | "all"',
    description: "How much of this page is selected, for the checkbox in the header.",
  },
  getRowId: { type: "(row: Row) => string", description: "The id of a row." },
  isRowSelectable: {
    type: "(row: Row) => boolean",
    description: "Whether the row can be selected.",
  },
  isSelected: { type: "(row: Row) => boolean", description: "Whether the row is selected." },
  setSort: {
    type: "(sort: DataTableState['sort']) => void",
    description: "Sorts by these columns, the most important one first.",
  },
  toggleSort: {
    type: "(column: string, options?: { add?: boolean }) => { column, direction }",
    description:
      "Goes from ascending to descending to unsorted, and returns where it is now. add keeps the other columns it is sorted by, as for a press with Shift.",
  },
  setSearch: { type: "(search: string) => void", description: "Searches all columns." },
  setFilter: {
    type: "(column: string, filter: { operator, value } | null) => void",
    description: "Puts one condition in the place of all on that column. null takes them away.",
  },
  setFilters: {
    type: "(filters: QueryCondition[]) => void",
    description: "Sets all conditions.",
  },
  clearFilters: { type: "() => void", description: "Takes the filters and the search away." },
  setPage: {
    type: "(page: number) => void",
    description: "Goes to a page, or to the nearest there is. The first is 1.",
  },
  setPageSize: {
    type: '(pageSize: number | "all") => void',
    description: "Changes how many rows a page has, and keeps the first row of now in view.",
  },
  toggleRow: {
    type: "(ids: string | string[], selected?: boolean) => void",
    description: "Selects a row or several by their ids, or takes them out.",
  },
  togglePage: {
    type: "(selected?: boolean) => { selected, count }",
    description: "Selects the whole page, or takes it out when all of it is selected.",
  },
  selectAllMatching: {
    type: "() => { count: number | undefined }",
    description: "Selects what matches on all pages.",
  },
  clearSelection: { type: "() => void", description: "Selects nothing." },
  toggleExpanded: {
    type: "(key: string, expanded?: boolean) => void",
    description: "Opens or closes a row, a panel below one or a group.",
  },
  setHidden: {
    type: "(columns: string[]) => void",
    description: "Hides these columns and shows the others.",
  },
  setOrder: {
    type: "(columns: string[]) => void",
    description: "Arranges the columns. One that isn't named stays behind the one it follows.",
  },
  pin: {
    type: '(column: string, side: "start" | "end" | null) => void',
    description: "Pins a column to a side, or lets it go.",
  },
  pinRow: {
    type: '(id: string, side: "top" | "bottom" | null) => void',
    description: "Holds a row first or last on every page, as long as it matches.",
  },
  setWidth: {
    type: "(column: string, width: number | null) => void",
    description: "Sets a column's width in px. null gives it its own back.",
  },
  setState: {
    type: "(state: Partial<DataTableState>) => void",
    description: "Sets several slices at once, such as those of a saved view.",
  },
  reset: { type: "() => void", description: "Goes back to defaultState." },
};

export default {
  kind: "hook",
  id: "use-data-table",
  title: "useDataTable",
  description: "Holds a table's sort, filters, page, selection and columns, and gives its rows.",
  category: "hooks",
  keywords: [
    "data table",
    "headless table",
    "sorting",
    "filtering",
    "pagination",
    "row selection",
    "server-side table",
  ],
  imports: [
    "Table",
    "TableBody",
    "TableCell",
    "TableHead",
    "TableHeader",
    "TableRow",
    "TableSortButton",
    "useDataTable",
  ],
  usage:
    'const columns = [\n  { id: "name", header: "Room", sortable: true },\n  { id: "seats", header: "Seats", sortable: true },\n];\n\nexport function Rooms({ rooms }: { rooms: { id: string; name: string; seats: number }[] }) {\n  const table = useDataTable({ rows: rooms, columns, getRowId: (room) => room.id });\n  const [sort] = table.state.sort;\n\n  return (\n    <Table aria-label="Rooms">\n      <TableHeader>\n        <TableRow>\n          {table.visibleColumns.map(({ id, header }) => (\n            <TableHead key={id} sort={sort?.column === id ? sort.direction : undefined}>\n              <TableSortButton onClick={() => table.toggleSort(id)}>{header}</TableSortButton>\n            </TableHead>\n          ))}\n        </TableRow>\n      </TableHeader>\n      <TableBody>\n        {table.pageRows.map((room) => (\n          <TableRow key={room.id}>\n            <TableCell>{room.name}</TableCell>\n            <TableCell>{room.seats}</TableCell>\n          </TableRow>\n        ))}\n      </TableBody>\n    </Table>\n  );\n}',
  clientUsage: true,
  examples: [
    "use-data-table-client",
    "use-data-table-selection",
    "use-data-table-server",
    "use-data-table-in-the-address",
  ],
  exampleTitles: {
    "use-data-table-client": "Search, sort and page",
    "use-data-table-selection": "Selecting rows",
    "use-data-table-server": "Rows from a server",
    "use-data-table-in-the-address": "State in the address",
  },
  notes: [
    {
      id: "columns",
      title: "Columns",
      text: "Sorting, filtering and searching read `value`, never the drawn cell, so an amount sorts as a number however it is written. Write the columns outside the component, or in `useMemo` when they need something from it: columns with new functions in every render make a new model each time.",
      code: 'const columns: DataColumn<Order>[] = [\n  { id: "customer", header: "Customer", value: (order) => order.customer.name, sortable: true },\n  { id: "total", header: "Total", sortable: true, filter: "number" },\n  { id: "priority", header: "Priority", sortable: (a, b) => rank[a.priority] - rank[b.priority] },\n];',
    },
    {
      id: "state",
      title: "Whose state it is",
      text: "Each slice in `state` is yours: it changes only when you change it. The others are held here. `onStateChange` gives the whole next state, so one that is kept elsewhere, such as in the address, can take all of what belongs together: a new filter and `page: 1`. A slice that doesn't fit, from an old link or an older version of your app, counts as its default.",
    },
    {
      id: "server",
      title: "With a server",
      text: "Ask your server whenever `table.state` changes, or only the slices of it that it needs, and give its page as `rows`. While the first answer is on its way, leave `rowCount` undefined and not 0, or the table takes itself for empty and goes to page 1.",
      code: 'const [state, setState] = useState<Partial<DataTableState>>({ pageSize: 25 });\nconst { sort, filters, search, page } = state;\nconst { data } = useQuery({\n  queryKey: ["orders", sort, filters, search, page],\n  queryFn: () => fetchOrders(state),\n  placeholderData: (previous) => previous,\n});\nconst table = useDataTable({\n  mode: "server",\n  rows: data?.rows ?? none,\n  rowCount: data?.total,\n  columns,\n  getRowId: (order) => order.id,\n  state,\n  onStateChange: setState,\n});',
    },
    {
      id: "all-matching",
      title: "All that match",
      text: "`selectAllMatching` sets `allMatching`. In server mode `selected` is then empty: send the filters and the search with your action, not a list of ids. When somebody takes one row out, the other rows of the page stay selected. A new filter or search ends it, since it would mean other rows.",
    },
    {
      id: "gone-rows",
      title: "Rows that go",
      text: "Selection goes by id, so it lasts through sorting, paging and a refetch. In client mode a row that is gone is no longer selected; in server mode it may be on another page and stays. When the last page empties, the one before it is shown.",
    },
  ],
  signature: "useDataTable<Row>(options: UseDataTableOptions<Row>): DataTableModel<Row>",
  parameters: Object.fromEntries(
    Object.entries(options).map(([name, row]) => [`options.${name}`, row]),
  ),
  returns: {
    type: "DataTableModel<Row>",
    description:
      "The table as it is now, and all that can be done with it. The same object until something changes, with functions that never change.",
    rows: model,
  },
  accessibility:
    "It draws nothing. Set sort on the one sorted TableHead, name each checkbox after its row, and say the number of rows in a live region after a search or a new page: the focus stays where it is, so nobody hears of it otherwise.",
  size: {
    limit: 3700,
    why: "It holds the whole state of a table, thirteen slices that an app may take over one by one, and works out rows, pages and columns from it.",
  },
} as const satisfies Item;
