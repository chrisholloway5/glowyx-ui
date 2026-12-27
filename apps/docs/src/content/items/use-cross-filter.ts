import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-cross-filter",
  title: "useCrossFilter",
  description: "One set of rows, many charts: a pick in one filters all the others.",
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
  usage: `const sales = [
  { region: "North", price: 120 },
  { region: "South", price: 80 },
];
const dimensions = {
  region: { value: (row: (typeof sales)[number]) => row.region },
  price: { value: (row: (typeof sales)[number]) => row.price },
};

export function Dashboard() {
  const { rowsFor, setFilter, count, total } = useCrossFilter(sales, dimensions);

  return (
    <>
      <Button onClick={() => setFilter("region", { in: ["North"] })}>Only the north</Button>
      <p>Regions still to pick: {rowsFor("region").length}</p>
      <p role="status">
        {count} of {total} rows
      </p>
    </>
  );
}`,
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
      title: "A chart isn't filtered by its own pick",
      text: "Filtered by itself it would lose all its other bars, and there would be nothing left to pick. So give a chart `rowsFor(name)`, which leaves out the filter of that name, and a table `rows`.",
    },
    {
      id: "cost",
      title: "Write the dimensions outside your component",
      text: "Each answer is kept until its rows, its functions or one of its filters change, so ten charts over 50,000 rows don't filter at each render. Functions and lists that are made anew in each render undo that.",
    },
    {
      id: "plain-data",
      title: "Filters are plain data",
      text: "They can be stored and given back in `defaultFilters`, or stand in the address with `useAddressState`, as in the third example. A name that has no dimension any more is kept and changes nothing.",
    },
    {
      id: "missing",
      title: "Rows without a value",
      text: 'Where the value is `null` or `undefined`, a row passes only while that dimension has no filter. Give back a word of your own, such as "Unknown", to make it something that can be picked.',
    },
  ],
  signature:
    "useCrossFilter<Row>(rows: readonly Row[], dimensions: CrossFilterDimensions<Row>, options?: UseCrossFilterOptions): CrossFilterModel<Row>",
  parameters: {
    rows: { type: "readonly Row[]", required: true, description: "All rows." },
    dimensions: {
      type: "Record<string, { value: (row: Row) => string | number | null | undefined }>",
      required: true,
      description: "What can be filtered, by name, and how to read it from a row.",
    },
    "options.filters": { type: "CrossFilters", description: "The filters, when you hold them." },
    "options.defaultFilters": {
      type: "CrossFilters",
      default: "{}",
      description: "The filters at first.",
    },
    "options.onFiltersChange": {
      type: "(filters: CrossFilters) => void",
      description: "Called with all filters when one changes.",
    },
  },
  returns: {
    type: "CrossFilterModel<Row>",
    description: "The rows for each chart and for a table, and what changes the filters.",
    rows: {
      rows: {
        type: "readonly Row[]",
        description: "The rows that pass every filter, as for a table.",
      },
      rowsFor: {
        type: "(name: string) => readonly Row[]",
        description: "The rows for the chart of that dimension: every filter counts but its own.",
      },
      filters: {
        type: "CrossFilters",
        description:
          'The filters by name: { in: ["North"] } for some values, { from: 10, to: 20 } for a range with both its ends.',
      },
      setFilter: {
        type: "(name: string, filter: CrossFilter | null) => void",
        description:
          "Sets the filter of a dimension. null, an empty list and a range without ends take it away.",
      },
      clear: { type: "() => void", description: "Takes all filters away." },
      count: { type: "number", description: "How many rows pass every filter." },
      total: { type: "number", description: "How many rows there are." },
    },
  },
  accessibility:
    'It draws nothing. A pick changes charts that somebody may not see, so say what is left, such as "312 of 4,810 rows", in an element with `role="status"`, and have one button that takes all filters away. Bars that can be picked are buttons with `aria-pressed`.',
} as const satisfies Item;
