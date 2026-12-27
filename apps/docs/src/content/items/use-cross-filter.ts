import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-cross-filter",
  title: "useCrossFilter",
  description: "One set of rows and many charts: a pick in one filters all the others, never its own.",
  category: "hooks",
  keywords: [
    "cross filtering",
    "linked charts",
    "dashboard filters",
    "brush",
    "facet",
    "filter rows",
    "histogram brush",
    "filters in the address",
  ],
  imports: ["Button", "useCrossFilter"],
  usage: `const { rows, rowsFor, setFilter, clear, count, total } = useCrossFilter(sales, {
  region: { value: (row) => row.region },
});

<Chart rows={rowsFor("region")} onPick={(region) => setFilter("region", { in: [region] })} />
<p role="status">{count} of {total} rows</p>
<Button onClick={clear}>Clear filters</Button>`,
  clientUsage: true,
  examples: ["use-cross-filter-basic", "use-cross-filter-range", "use-cross-filter-address"],
  exampleTitles: {
    "use-cross-filter-basic": "Two charts and a table that filter each other",
    "use-cross-filter-range": "A histogram whose brush filters the rest",
    "use-cross-filter-address": "The filters in the page's address",
  },
  notes: [
    {
      id: "own-pick",
      title: "A chart is not filtered by its own pick",
      text: "That is the rule people miss when they write this by hand. `rowsFor(name)` leaves that dimension's own filter out and applies the rest, so a chart of regions keeps every bar and has something left to pick. A table takes `rows`, which every filter applies to.",
      code: `// Every region stays, so the others can still be picked.
<RegionChart rows={rowsFor("region")} />
// Only North, and only Shop.
<SalesTable rows={rows} />`,
    },
    {
      id: "cost",
      title: "One pass, not one per chart",
      text: "Each answer is kept until the rows or a filter changes, so ten charts over 50,000 rows filter once and not ten times. Dragging a range works out only what depends on it. The rows and the dimensions are compared by identity: build them once, outside the render, or every render filters again.",
    },
    {
      id: "plain-data",
      title: "A filter is plain data",
      text: "A filter is `{ in: [...] }` or `{ from, to }`, so it can be kept in storage or put into an address and given back as `defaultFilters`. A filter for a name that has no dimension is kept and ignored, so an old address doesn't break the page. An empty list, or a range without any end, removes the filter.",
    },
    {
      id: "missing",
      title: "Rows without a value",
      text: "A row whose dimension has no value passes only while that dimension has no filter. Give the dimension a value for every row, such as `\"Unknown\"`, when a missing value should stay in the charts.",
    },
    {
      id: "controlled",
      title: "Holding the filters yourself",
      text: "Give `filters` and the hook changes them only through that prop, and calls `onFiltersChange` in the event that asks. Without it the hook keeps them itself and `defaultFilters` is what it begins with. New rows keep the filters.",
    },
  ],
  signature:
    "useCrossFilter<Row>(rows: Row[], dimensions: CrossFilterDimensions<Row>, options?: UseCrossFilterOptions): UseCrossFilterResult<Row>",
  parameters: {
    rows: {
      type: "Row[]",
      description:
        "The rows to filter. Compared by identity: build it once, or every render filters again.",
    },
    dimensions: {
      type: "Record<string, { value: (row: Row) => string | number | null | undefined }>",
      description:
        "One entry per dimension, by the name the charts use. Its `value` gives the row's value for that dimension, or undefined when the row has none.",
    },
    "options.filters": {
      type: "CrossFilters",
      description:
        "The filters, when the owner holds them. undefined leaves them to the hook. Then the hook changes them only through this prop.",
    },
    "options.defaultFilters": {
      type: "CrossFilters",
      default: "no filters",
      description:
        "What the hook begins with when it holds the filters itself. Later changes of it do nothing.",
    },
    "options.onFiltersChange": {
      type: "(filters: CrossFilters) => void",
      description:
        "Called once in the event that asks for another set of filters, controlled or not, with the whole set.",
    },
  },
  returns: {
    type: "UseCrossFilterResult<Row>",
    description:
      "The rows to draw and the filters to change them with. Every answer is kept until the rows or a filter changes.",
    rows: {
      rows: {
        type: "Row[]",
        description: "The rows that pass every filter. A table takes these.",
      },
      rowsFor: {
        type: "(name: string) => Row[]",
        description:
          "The rows that pass every filter but its own. A chart of that dimension takes these, so its other bars stay.",
      },
      filters: {
        type: "CrossFilters",
        description: "The filters now in force, by name. A name without a dimension is in it and does nothing.",
      },
      setFilter: {
        type: "(name: string, filter: CrossFilter | null) => void",
        description:
          "Sets one filter, or removes it with null, an empty list or a range without any end. The same in every render.",
      },
      clear: {
        type: "() => void",
        description: "Removes every filter. The same in every render.",
      },
      count: { type: "number", description: "How many rows pass every filter." },
      total: { type: "number", description: "How many rows there are altogether." },
    },
  },
  accessibility:
    "The hook draws nothing. Put the line that belongs beside such a dashboard, \"312 of 4,810 rows\", in an element with `role=\"status\"` that is there from the start, and one button that clears every filter, so that a screen reader hears the change and can undo it. Each bar is a button with `aria-pressed`.",
} as const satisfies Item;
