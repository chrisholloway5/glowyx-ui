import type { ChartTableOwnProps, ChartTableSeries } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartRows } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const tableProps = {
  data: { type: "readonly T[]", description: "The rows, as the chart has them." },
  index: {
    type: "LabelKey<T> | TimeKey<T>",
    description: 'The field that names each row: a text, or with indexScale="time" a date.',
  },
  series: { type: "ChartTableSeries[]", description: "The columns, as the chart has them." },
  label: { type: "string", description: "The table's caption, and its name." },
  showLabel: {
    type: "boolean",
    default: "false",
    description: "Whether the caption shows. A heading around the table often says the same.",
  },
  indexScale: {
    type: '"label" | "time"',
    default: '"label"',
    description: "With time the first column is written as dates, and sorts by them.",
  },
  format: chartRows.format,
  locale: chartRows.locale,
  timeZone: { type: "string", default: '"UTC"', description: "For dates, as an IANA name." },
  indexLabel: {
    type: "string",
    default: "the index field's name",
    description: "Header of the first column.",
  },
  noValueLabel: chartRows.noValueLabel,
  total: {
    type: '"none" | "sum" | "mean"',
    default: '"none"',
    description: "A last row with the sum or the mean of the values there are.",
  },
  bars: {
    type: "boolean",
    default: "false",
    description: "Draws a bar behind each number, all of a column to one scale.",
  },
  swatch: {
    type: "ChartSwatchKind",
    default: '"bar"',
    description: "The sample before each header, as the chart draws it.",
  },
  sortable: {
    type: "boolean",
    default: "true",
    description: "Makes the headers buttons that sort. A third press restores the order.",
  },
  maxRows: { type: "number", default: "100", description: "More rows than this come in pages." },
  size: { type: '"sm" | "md"', default: '"md"', description: "How tight the rows are." },
  text: {
    type: "Partial<ChartTableText>",
    description:
      "The table's own words, for another language: sum, mean, previous, next, pages and shown.",
  },
} satisfies PropDocs<ChartTableOwnProps>;

const seriesProps = {
  key: { type: "string", description: "The number field of this column." },
  label: { type: "string", description: "Its header." },
  color: {
    type: "string",
    default: "the chart colour of its place",
    description: "Any CSS colour, for the sample and the bars.",
  },
  format: {
    type: "Intl.NumberFormatOptions",
    default: "the table's",
    description: "For a column with a unit of its own.",
  },
} satisfies PropDocs<ChartTableSeries>;

export default {
  kind: "chart",
  id: "chart-table",
  title: "Chart Table",
  description: "The numbers behind a chart as a table that people can open, sort and copy.",
  category: "charts",
  keywords: ["data table", "chart data", "view as table", "sortable table", "accessible chart"],
  imports: ["ChartTable"],
  usage:
    'export function Visits() {\n  const months = [\n    { month: "January", search: 420, direct: 260 },\n    { month: "February", search: 460, direct: 250 },\n  ];\n\n  return (\n    <ChartTable\n      data={months}\n      index="month"\n      series={[\n        { key: "search", label: "Search" },\n        { key: "direct", label: "Direct" },\n      ]}\n      label="Visits by source"\n      indexLabel="Month"\n    />\n  );\n}',
  examples: ["chart-table-basic", "chart-table-bars", "chart-table-total", "chart-table-many"],
  props: [
    { component: "ChartTable", rows: tableProps, inherits: renderNote("div") },
    { component: "ChartTable series", rows: seriesProps },
  ],
  variants: {
    axes: { size: ["sm", "md"], bars: [false, true], total: ["none", "sum", "mean"] },
  },
  notes: [
    {
      id: "in-a-chart",
      title: "In a chart",
      text: "The table that a chart brings by itself is for screen readers only. Put this one below the chart, or behind a button, for everybody who wants to read, sort or copy the numbers. It takes the chart's own `data`, `index` and `series`.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Moves through the headers and the page buttons." },
    { keys: "Enter or Space", action: "Sorts by the column, turns the order round, restores it." },
    { keys: "Arrow Left or Arrow Right", action: "Scrolls a table that is wider than its place." },
  ],
  accessibility:
    "A native table with a caption and with headers for its columns and rows. The sorted column says so by aria-sort. A table wider than its place can be focused and scrolled, and its first column stays. The bars are decoration.",
} as const satisfies Item;
