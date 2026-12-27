import type { UseVirtualTableOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseVirtualTableOptions> = {
  estimate: {
    type: "number",
    default: "40",
    description:
      "The height of a row that hasn't been drawn yet, in px. The nearer the truth, the steadier the scrollbar.",
  },
  overscan: {
    type: "number",
    default: "8",
    description: "Rows drawn above and below those in view.",
  },
  onEndReached: {
    type: "() => void",
    description: "Called once when the last rows come near, to load more.",
  },
  hasMore: { type: "boolean", default: "false", description: "Whether there are more to load." },
  loadingMore: {
    type: "boolean",
    default: "false",
    description: "More rows are on their way: three rows of grey bars stand at the end.",
  },
  addedLabel: {
    type: "(added: string, all: string) => string",
    default: '"50 more rows, 250 in all"',
    description: "Said aloud when more rows have come.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the reader's own",
    description: "The language of the numbers in addedLabel.",
  },
  handleRef: {
    type: "Ref<VirtualTableHandle>",
    description:
      "Gets scrollToRow(id, { align }), which also finds a row that has never been drawn.",
  },
};

export default {
  kind: "component",
  id: "virtual-table",
  title: "Virtual Table",
  description: "Lets a Data Table hold a hundred thousand rows by drawing only those in view.",
  category: "data-display",
  keywords: [
    "virtualized table",
    "windowing",
    "large table",
    "infinite scroll table",
    "endless table",
    "tanstack virtual",
  ],
  imports: ["DataTable", "useDataTable", "useVirtualTable"],
  usage:
    'const columns = [\n  { id: "name", header: "Name", rowHeader: true, sortable: true },\n  { id: "town", header: "Town", sortable: true },\n];\n\nexport function People({ people }: { people: { id: string; name: string; town: string }[] }) {\n  const virtual = useVirtualTable<(typeof people)[number]>();\n  const table = useDataTable({\n    rows: people,\n    columns,\n    getRowId: (person) => person.id,\n    defaultState: { pageSize: "all" },\n  });\n\n  return (\n    <DataTable table={table} label="People" features={[virtual]} stickyHeader maxHeight="60vh" />\n  );\n}',
  clientUsage: true,
  examples: ["virtual-table-basic", "virtual-table-endless"],
  exampleTitles: {
    "virtual-table-basic": "100,000 rows",
    "virtual-table-endless": "Loads as it is scrolled",
  },
  notes: [
    {
      id: "set-up",
      title: "What it needs",
      text: "Put what the hook gives into `features`, and `pageSize: \"all\"` into the table's `defaultState`: else it only has the rows of one page. Something has to scroll: the table's own box with a `maxHeight`, a box around it, or the page. Up to 100 rows are all drawn, so it costs nothing on a short table.",
    },
    {
      id: "lost",
      title: "What is lost",
      text: "The browser's own search finds only the rows in view, and only those are printed. Give people a search of yours, and an export for the whole list. If nobody reads more than the first rows, pages are the better way: `DataTablePagination` says where people are, and they can come back to a page.",
    },
    {
      id: "widths",
      title: "The width of the columns",
      text: "The first rows decide how wide the columns are, and they keep it, since each new row would change it while people scroll. Later rows with longer words wrap. Give a column a `width` when its first rows are short and others aren't. The widths are taken again when the box gets another width or columns come and go.",
    },
    {
      id: "endless",
      title: "Loading at the end",
      text: "`onEndReached` runs once for each length of the list, when the last row comes near, and not while `loadingMore` is on. After a failure it doesn't run by itself again: show the error and call your function from its button. Keep a way to reach what stands below such a table.",
    },
  ],
  props: [{ component: "useVirtualTable", rows: options }],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      more: ["none", "loads-at-end"],
      state: ["ready", "loading-more", "at-end"],
    },
    except: [
      {
        when: { more: ["none"], state: ["loading-more"] },
        why: "A table that has all its rows loads none.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes to the box that scrolls, and through what the rows hold." },
    { keys: "Arrow keys, Page Up, Page Down", action: "Scroll the box while it has the focus." },
  ],
  accessibility:
    "The rows are real rows of a real table. As some are missing from the page, aria-rowcount says how many there are and aria-rowindex which one each is, with the header as the first; while nobody knows how many will come, the count is -1. The row with the focus and its neighbours stay in the page when they scroll out of sight, so the focus is never lost and Tab finds the next row. When more rows have loaded, a polite message says how many.",
  motion: "Nothing moves by itself.",
} as const satisfies Item;
