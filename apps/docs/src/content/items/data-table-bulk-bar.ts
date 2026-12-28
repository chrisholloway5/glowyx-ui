import type { DataTableBulkBarOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<DataTableBulkBarOwnProps<unknown>> = {
  table: {
    type: "DataTableModel<Row>",
    description: "What useDataTable gives, with a selectionMode.",
  },
  children: {
    type: "ReactNode | (selection) => ReactNode",
    description:
      "The actions, each a SelectionBarAction. A function gets ids, allMatching, filters, search, count and clear.",
  },
  variant: {
    type: '"floating" | "toolbar" | "header"',
    default: '"floating"',
    description:
      "A pill over the bottom of the table, which goes after it, a row in the place of head, or a row over the table's header, which goes before the table.",
  },
  head: {
    type: "ReactNode",
    description: 'The toolbar that "toolbar" takes the place of. It keeps its height.',
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "Buttons of 28 or 32px.",
  },
  showSelectAll: {
    type: "boolean",
    default: "true",
    description: "Offers to select the other pages too, once all of this page is selected.",
  },
  clearAfter: {
    type: "boolean",
    default: "false",
    description: "Takes the rows out of the selection once an action's promise is done.",
  },
  message: {
    type: "ReactNode",
    description:
      "A short sentence beside the number, such as why something didn't work. It is said aloud.",
  },
  label: {
    type: "string",
    default: '"Actions for the selected rows"',
    description: "Names the bar for screen readers.",
  },
  labels: {
    type: "Partial<DataTableBulkBarLabels>",
    description:
      "The words it writes, for another language: selected, none, allSelected, otherPages, hidden, elsewhere, selectAll, someFailed, clear and more. Those with numbers are functions, which get them as text.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the reader's own",
    description: "The language of its numbers.",
  },
  target: {
    type: "RefObject<HTMLElement | null>",
    default: "the nearest table",
    description: "Where Escape clears the selection, and to which the focus goes back.",
  },
};

export default {
  kind: "component",
  id: "data-table-bulk-bar",
  title: "Data Table Bulk Bar",
  description:
    "Appears when table rows are ticked, says how many, and offers what to do with them.",
  category: "data-display",
  keywords: [
    "bulk actions",
    "batch actions",
    "selected rows",
    "row selection",
    "select all pages",
    "contextual toolbar",
  ],
  imports: ["DataTableBulkBar", "SelectionBarAction", "useDataTable"],
  usage:
    'const rows = [{ id: "2041" }, { id: "2042" }];\nconst columns = [{ id: "id", header: "Invoice" }];\n\nexport function Invoices() {\n  const table = useDataTable({\n    rows,\n    columns,\n    getRowId: (row) => row.id,\n    selectionMode: "multiple",\n    defaultState: { selected: ["2041"] },\n  });\n\n  return (\n    <>\n      {/* Your table, with table.pageRows. */}\n      <DataTableBulkBar table={table}>\n        {({ ids }) => (\n          <SelectionBarAction onClick={() => console.log(ids)}>Send</SelectionBarAction>\n        )}\n      </DataTableBulkBar>\n    </>\n  );\n}',
  clientUsage: true,
  examples: [
    "data-table-bulk-bar-toolbar",
    "data-table-bulk-bar-floating",
    "data-table-bulk-bar-all-matching",
    "data-table-bulk-bar-some-failed",
  ],
  exampleTitles: {
    "data-table-bulk-bar-toolbar": "In the toolbar's place",
    "data-table-bulk-bar-all-matching": "All that match, over the header",
  },
  notes: [
    {
      id: "all-matching",
      title: "More than this page",
      text: 'Ticking a whole page offers "Select all 340 that match". In a table with `mode: "server"` this sets `allMatching` and empties `ids`: send your server the `filters` and the `search` instead. A new filter ends it, since it would then mean other rows. When a row is taken out, the rest of this page stays selected.',
    },
    {
      id: "failed",
      title: "When some rows fail",
      text: "Return a promise from `onClick`. While it runs the button shows it and the other actions wait. When it says `{ failed: ids }`, those rows stay selected with a sentence, and the others are taken out, so another press tries only what is left. A promise that fails as a whole changes nothing: catch it, and give `message` a sentence.",
    },
    {
      id: "number",
      title: "What the number means",
      text: 'It is how many rows the action is for, also of those out of sight, and the bar says where they are: "14 selected, 10 on other pages, 2 hidden by filters". Rows that `isRowSelectable` refuses are never among them.',
    },
    {
      id: "which-one",
      title: "Without a table",
      text: "For photos, emails or files take `SelectionBar`, which this is made of. It needs only a number.",
    },
  ],
  props: [
    {
      component: "DataTableBulkBar",
      rows: props,
      inherits: {
        text: "Also takes strategy and showLabels, and any div attribute, as described at",
        label: "Selection Bar",
        href: "/docs/components/selection-bar/",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["floating", "toolbar", "header"],
      size: ["sm", "md"],
      state: ["page", "all-matching", "working", "some-failed"],
    },
  },
  exceptions: [
    {
      check: "forced-colors",
      example: "variants",
      why: "Over the header the bar hides the names of the columns on purpose, until nothing is selected.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Goes from the table to the bar, and leaves it again." },
    { keys: "Arrow Left and Right", action: "Move between its buttons." },
    { keys: "Escape", action: "Clears the selection, and goes back to the row last used." },
  ],
  accessibility:
    'It is a toolbar with a name. It comes without taking the focus, and screen readers say "3 selected" once and not at each tick. What went wrong is said too. When the bar goes while the focus is in it, the focus goes back to the row, or to the table when that row is gone. Rows that get the focus scroll clear of the bar. Over a header it leaves the box that selects the page free, and steps aside while somebody tabs through the buttons below it. It isn\'t printed.',
  motion:
    "The floating bar rises and fades in, the others fade in. With reduced motion it is there at once.",
  size: {
    limit: 3600,
    why: "It can lie over a sticky header, says where the selected rows are, and sorts out which of them failed.",
  },
} as const satisfies Item;
