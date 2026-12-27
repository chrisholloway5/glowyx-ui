import type {
  ActiveFiltersOwnProps,
  ColumnFilterButtonOwnProps,
  DataTableFiltersOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const shared = {
  table: { type: "DataTableModel<Row>", description: "What useDataTable gives." },
  applyOn: {
    type: '"change" | "button"',
    default: '"change"',
    description:
      "Filters at every tick, and 300 ms after a key, or waits for Apply, for a server that is slow.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Buttons and fields of 32, 40 or 44px.",
  },
  disabled: { type: "boolean", default: "false", description: "Puts them out of use." },
  labels: {
    type: "Partial<DataTableFiltersLabels>",
    description:
      "The words, for another language: filterBy, filters, clear, clearAll, apply, show, close, search, noMatch, more, noValue, loading, failed, retry, from, to, contains, is, text, comparison, all, yes, no, range and matching.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the reader's own",
    description: "The language of its numbers and days.",
  },
} as const;

const filtersProps: PropDocs<DataTableFiltersOwnProps<unknown>> = {
  ...shared,
  columns: {
    type: "string[]",
    default: "all with a filter",
    description: "The ids of the columns to filter by, in this order.",
  },
  layout: {
    type: '"buttons" | "panel"',
    default: '"buttons"',
    description: "A button for each column, or all controls open below each other.",
  },
  collapse: {
    type: '"auto" | "always" | "never"',
    default: '"auto"',
    description:
      'Whether one "Filters" button with a drawer stands there instead. "auto": where a row of buttons has less than 30rem, or, for a panel, where the window has less than 48rem.',
  },
  counts: {
    type: '"matching" | "none" | Record<string, Record<string, number>>',
    default: '"matching"',
    description:
      "The numbers beside the options: counted from the rows, left out, or yours by column and value.",
  },
  loadOptions: {
    type: "Record<string, () => Promise<QueryOption[]>>",
    description:
      "Loads the options of a choice, by column: when they are first looked at, or at once while there is a filter on them.",
  },
  label: {
    type: "string",
    default: '"Filters"',
    description: "Names the group for screen readers.",
  },
};

const buttonProps: PropDocs<ColumnFilterButtonOwnProps<unknown>> = {
  ...shared,
  column: {
    type: "string",
    description: "The id of a column with a filter. Without one, nothing is drawn.",
  },
  counts: {
    type: '"matching" | "none" | Record<string, number>',
    default: '"matching"',
    description: "The numbers beside the options, yours by value.",
  },
  loadOptions: {
    type: "() => Promise<QueryOption[]>",
    description:
      "Loads the options of a choice: when it is first opened, or at once while there is a filter on it.",
  },
  iconOnly: {
    type: "boolean",
    default: "false",
    description: "Shows only an icon, for a table's header. Its name says it all.",
  },
};

const activeProps: PropDocs<ActiveFiltersOwnProps<unknown>> = {
  table: shared.table,
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Chips of 20, 24 or 28px.",
  },
  label: {
    type: "string",
    default: '"Active filters"',
    description: "Names the list for screen readers.",
  },
  labels: {
    type: "Partial<ActiveFiltersLabels>",
    description: "The words, for another language: clearAll, remove, removed and matching.",
  },
  words: {
    type: "QueryWords",
    description: 'The words of its sentences, such as "is" and "is between".',
  },
  locale: shared.locale,
};

export default {
  kind: "component",
  id: "data-table-filters",
  title: "Data Table Filters",
  description: "Filters for a table's columns: buttons with tick lists, ranges and what is active.",
  category: "data-display",
  keywords: [
    "column filter",
    "faceted filter",
    "filter bar",
    "filter chips",
    "active filters",
    "filter panel",
  ],
  imports: ["ActiveFilters", "DataTableFilters", "useDataTable"],
  usage:
    'const rows = [\n  { id: "1", status: "Paid", total: 40 },\n  { id: "2", status: "Late", total: 75 },\n];\nconst columns = [\n  { id: "status", header: "Status", filter: "choice" as const },\n  { id: "total", header: "Total", filter: "number" as const },\n];\n\nexport function Orders() {\n  const table = useDataTable({ rows, columns, getRowId: (row) => row.id });\n\n  return (\n    <>\n      <DataTableFilters table={table} />\n      <ActiveFilters table={table} />\n      {/* Your table, with table.pageRows. */}\n    </>\n  );\n}',
  clientUsage: true,
  examples: [
    "data-table-filters-buttons",
    "data-table-filters-side-panel",
    "data-table-filters-in-the-header",
    "data-table-filters-server",
  ],
  exampleTitles: { "data-table-filters-server": "Counts from a server" },
  notes: [
    {
      id: "kinds",
      title: "What a column gets",
      text: 'The column\'s `filter` decides: `"choice"` is a list to tick, `"number"` and `"date"` are two fields for from and to, `"text"` finds a part or the whole, `"boolean"` asks for yes or no. Give a field with an `editor` to put a control of your own there, such as a calendar.',
    },
    {
      id: "options",
      title: "The options of a choice",
      text: "They come from `loadOptions` if you give it, else from the column's `options`, and else from the rows. 200 are drawn at most, and from eight on there is a search field. Rows with a gap get \"No value\" at the end. `ActiveFilters` knows only the column's `options`: give it those when a value, such as an id, says nothing to people.",
    },
    {
      id: "counts",
      title: "What the numbers count",
      text: "Each number is how many rows match all other filters, so that Late doesn't fall to 0 as soon as Paid is ticked. In a table with `mode: \"server\"` nothing is counted, since one page knows nothing of the others: pass your server's numbers as `counts`. On a server, `facetCounts` counts in the same way. Where a column holds a `Date`, give it, `filterRows` and `searchRows` the reader's `timeZone`: without one the server's day counts, and that may be another.",
    },
    {
      id: "active",
      title: "What is on",
      text: "`ActiveFilters` shows every filter of the table, also one on a hidden column or on one that is gone, so that nobody wonders where the rows are. It takes no room while there is none. The search isn't among them: its field shows it.",
    },
    {
      id: "width",
      title: "Its width",
      text: "The row of buttons is as wide as its place, and that width decides whether it becomes one button. In a flex row, give it `flex-1`.",
    },
  ],
  props: [
    { component: "DataTableFilters", rows: filtersProps, inherits: renderNote("div") },
    {
      component: "ColumnFilterButton",
      rows: buttonProps,
      inherits: {
        text: "Also takes every prop of",
        label: "Button",
        href: "/docs/components/button/",
      },
    },
    { component: "ActiveFilters", rows: activeProps, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      layout: ["buttons", "panel"],
      kind: ["text", "number", "date", "choice", "boolean"],
      size: ["sm", "md", "lg"],
      state: ["empty", "active", "loading-options", "disabled"],
    },
    except: [
      {
        when: { state: ["loading-options"], kind: ["text", "number", "date", "boolean"] },
        why: "Only a choice has options.",
      },
      {
        when: { layout: ["panel"], kind: ["text", "date", "boolean"] },
        why: "They are the same fields as in a button's popover.",
      },
      {
        when: { state: ["loading-options"], layout: ["buttons"] },
        why: "The options load in the popover, and the closed button looks as ever.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter or Space", action: "Opens a filter, and ticks an option." },
    {
      keys: "Arrow Up and Down",
      action: "Go from option to option, and from the search to the first.",
    },
    { keys: "Enter in a field", action: "Filters at once, or applies." },
    { keys: "Escape", action: "Closes the popover, and gives the focus back to its button." },
    { keys: "Delete or Backspace", action: "Takes the chip away whose cross has the focus." },
  ],
  accessibility:
    'A button\'s name says what is on: "Filter by Status: Paid, Late". The lists are groups of real checkboxes with their count in the name. After a change screen readers say how many rows match, once, and with a server only when the answer is there. When a chip goes, the focus moves to the next one, and after the last to the first filter button. Clear keeps the popover open and the focus.',
  size: {
    limit: 7000,
    why: "Three components in one file, with a control for each of five kinds of column, two layouts and a drawer.",
  },
  variables: [
    {
      name: "--glowyx-data-table-filters-list-height",
      default: "18rem",
      description: "The most height of the choices before they scroll.",
      part: "data-table-filters-list",
    },
    {
      name: "--glowyx-data-table-filters-width",
      default: "15rem",
      description: "How wide the popup of one filter is.",
      part: "popover-content",
    },
  ],
} as const satisfies Item;
