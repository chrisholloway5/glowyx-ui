import type { MissingDataChartOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<MissingDataChartOwnProps> = {
  rows: { type: "readonly T[]", description: "The rows of your table." },
  columns: {
    type: "readonly { id, label, value?(row) }[]",
    description: "The columns that are looked at. Without value the row's field of the id.",
  },
  isMissing: {
    type: "(value: unknown) => boolean",
    default: 'null, undefined, "", NaN',
    description:
      "Whether a value isn't there. 0 and false are there, and a date that is none is not. Write it outside the render: a new one counts the table again.",
  },
  sort: {
    type: '"data" | "most-missing"',
    default: '"data"',
    description: "The order of the columns.",
  },
  sortRowsBy: {
    type: "string",
    description: "The id of a column by whose values the rows are drawn, missing ones last.",
  },
  view: {
    type: '"rows" | "together"',
    default: '"rows"',
    description: "The rows as they are, or those with the same holes side by side.",
  },
  value: { type: "string | null", description: "The picked column." },
  defaultValue: { type: "string | null", default: "null", description: "Picked to begin with." },
  onValueChange: {
    type: "(value: string | null) => void",
    description: "A column was picked or let go.",
  },
  labels: {
    type: "Partial<MissingDataChartLabels>",
    description: "The words, among them the sentences.",
  },
  label: { type: "string", description: "The chart's name." },
  description: { type: "string", description: "In place of the summary that is read." },
  showLabel: { type: "boolean", default: "false", description: "Writes the name above." },
  summary: {
    type: "boolean",
    default: "true",
    description: "Says in a sentence where the holes are.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "How high the drawing is." },
  format: {
    type: "Intl.NumberFormatOptions",
    description: "How a share is written. Default a percentage with one decimal.",
  },
  locale: { type: "Intl.LocalesArgument", description: "The language of the numbers." },
  emptyLabel: { type: "string", default: '"No data"', description: "Shows without rows." },
  loading: {
    type: "boolean",
    default: "false",
    description: "Shows that the rows are on their way.",
  },
  loadingLabel: { type: "string", default: '"Loading"', description: "Read while loading." },
};

export default {
  kind: "chart",
  id: "missing-data-chart",
  title: "Missing Data Chart",
  description: "Where a table has holes: which columns, which rows, and which gaps come together.",
  category: "charts",
  keywords: ["missing values", "null matrix", "data quality", "gaps in data", "completeness"],
  imports: ["MissingDataChart"],
  usage:
    'export function Gaps() {\n  const rows = [{ phone: "555 1", mail: "" }, { phone: null, mail: null }];\n\n  return (\n    <MissingDataChart\n      rows={rows}\n      columns={[\n        { id: "phone", label: "Phone" },\n        { id: "mail", label: "Mail" },\n      ]}\n      label="Gaps"\n    />\n  );\n}',
  examples: ["missing-data-chart-basic", "missing-data-chart-together"],
  props: [{ component: "MissingDataChart", rows: ownProps, inherits: renderNote("figure") }],
  variants: { axes: { view: ["rows", "together"], size: ["sm", "md", "lg"] } },
  notes: [
    {
      id: "reading",
      title: "Reading it",
      text: "The drawing has a column for each column of the table and runs from the first row at the top to the last. Ink is a hole. With more than 200 rows one stroke stands for several, the darker the more of them are missing: a single hole is still drawn, and the full ink is a stroke of which nothing is there. It fills nothing in.",
    },
    layoutNote(
      "The drawing is 8, 12 or 18rem high; the list of columns stands beside it, and below it in a narrow place.",
      "The drawing runs from left to right on every page; the list follows the page.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    { keys: "Arrow keys", action: "Moves along the columns." },
    { keys: "Home or End", action: "To the first or the last column." },
    { keys: "Enter or Space", action: "Picks the column, or lets it go." },
  ],
  accessibility:
    "A sentence says where the holes are, a table has each column's holes and share, the columns are buttons behind one tab stop, and gaps that come together are sentences. A share is never read as none or all when it isn't.",
} as const satisfies Item;
