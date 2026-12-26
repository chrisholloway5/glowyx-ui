import type { HeatmapCategory, HeatmapColumn, HeatmapOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { heatmapColoursNote, heatmapRows } from "../shared/heatmaps.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const heatmapProps = {
  data: { type: "readonly T[]", description: "One entry for each row of cells." },
  index: { type: "LabelKey<T>", description: "The text or number field that names the rows." },
  series: {
    type: "{ key, label }[]",
    description:
      "The columns: the field each one reads, and its name. In TypeScript, write as const after a list you keep in a constant.",
  },
  scale: heatmapRows.scale,
  categories: {
    type: "HeatmapCategory[]",
    description:
      "What the cells can be, when they hold a kind and not a number. The fields then hold the key of a category as text, and scale, format and totals mean nothing.",
  },
  mark: {
    type: '"cell" | "circle"',
    default: '"cell"',
    description: "Filled cells, or circles whose area grows with the value, as on a punch card.",
  },
  showValues: {
    type: '"auto" | "always" | "never"',
    default: '"auto"',
    description:
      "Whether values are written in the cells: where they fit, always, or never. Categories always are, and in forced colours every value is.",
  },
  cellRatio: {
    type: 'number | "fill"',
    default: "1, or what the texts need",
    description:
      "How many times as wide as high a cell is. With fill the rows share the height of the chart, which size or className sets.",
  },
  columnGroups: {
    type: "{ label, span }[]",
    description: "Names over neighbouring columns. The spans add up to the number of columns.",
  },
  totals: {
    type: '"none" | "rows" | "columns" | "both"',
    default: '"none"',
    description:
      "Sums at the end of the rows, below the columns, or both, as small bars with their number. Missing values are left out.",
  },
  legend: heatmapRows.legend,
  rangeLabel: heatmapRows.rangeLabel,
  valueLabel: heatmapRows.valueLabel,
  value: {
    type: "string | null",
    description:
      "The picked cell as \"row:column\", when you hold it: the row's text in the index field or in idKey, and the column's key. With it, with defaultValue or with onValueChange, cells can be picked.",
  },
  defaultValue: { type: "string | null", description: "The cell that is picked to begin with." },
  onValueChange: {
    type: "(value, cell) => void",
    description:
      "Called with the picked cell, and with null when it is pressed again. cell is { row, column }: the place of its row in data and the key of its column, so that nobody has to take value apart.",
  },
  idKey: {
    type: "LabelKey<T>",
    default: "the index field",
    description: "The field that tells rows apart, where two of them have the same name.",
  },
  totalLabel: { type: "string", default: '"Total"', description: "The name of the sums." },
  extremesLabel: {
    type: "string",
    default: '"Highest: {highest} at {highestAt}. Lowest: {lowest} at {lowestAt}."',
    description:
      "The summary for screen readers, with places for {highest}, {highestAt}, {lowest} and {lowestAt}.",
  },
  actionText: {
    type: "(name, picked) => string",
    default: '"Select {name}", "Deselect {name}"',
    description: "The button below a chart whose cells can be picked.",
  },
  hintLabel: {
    type: "string",
    default: '"Point at a cell to select it"',
    description: "What stands there before a cell was pointed at.",
  },
  label: chartBaseRows.label,
  description: chartBaseRows.description,
  showLabel: chartBaseRows.showLabel,
  summary: {
    type: "boolean",
    default: "true",
    description:
      "Without a description, tells screen readers where the highest and the lowest value are, or how many cells there are of each category.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "Cells grow with the chart up to 1.75, 2.5 or 3.5rem in height. With cellRatio fill it is the height of the chart: 10, 16 or 24rem.",
  },
  format: chartBaseRows.format,
  locale: chartBaseRows.locale,
  indexLabel: chartBaseRows.indexLabel,
  noValueLabel: chartBaseRows.noValueLabel,
  emptyLabel: chartBaseRows.emptyLabel,
  loading: chartBaseRows.loading,
  loadingLabel: chartBaseRows.loadingLabel,
} satisfies PropDocs<HeatmapOwnProps>;

export default {
  kind: "chart",
  id: "heatmap",
  title: "Heatmap",
  description: "A table of numbers as shades, to find busy and quiet spots at a glance.",
  category: "charts",
  keywords: ["heat map", "matrix", "punch card", "busy hours", "confusion matrix", "permissions"],
  imports: ["Heatmap"],
  usage:
    'export function BusyHours() {\n  const orders = [\n    { day: "Monday", noon: 26, evening: 31 },\n    { day: "Friday", noon: 38, evening: 58 },\n    { day: "Sunday", noon: 39, evening: 0 },\n  ];\n\n  return (\n    <Heatmap\n      data={orders}\n      index="day"\n      series={[\n        { key: "noon", label: "Noon" },\n        { key: "evening", label: "Evening" },\n      ]}\n      valueLabel="{value} orders"\n      label="Orders by day and time"\n    />\n  );\n}',
  examples: [
    "heatmap-basic",
    "heatmap-scores",
    "heatmap-diverging",
    "heatmap-circles",
    "heatmap-confusion",
    "heatmap-categories",
  ],
  props: [
    { component: "Heatmap", rows: heatmapProps, inherits: renderNote("figure") },
    {
      component: "Heatmap series",
      rows: {
        key: { type: "string", description: "The field that the cells of this column read." },
        label: {
          type: "string",
          description: "The column's name, above it and in every sentence.",
        },
      } satisfies PropDocs<HeatmapColumn>,
    },
    {
      component: "Heatmap categories",
      rows: {
        key: { type: "string", description: "What stands in the data." },
        label: { type: "string", description: "Its name in the key, the tooltip and the table." },
        color: {
          type: "string",
          default: "the chart colours, in order",
          description: "Any CSS colour. Black or white is written on it, whichever reads better.",
        },
        mark: {
          type: "string",
          default: "the label",
          description: "A letter or a sign to write in the cell, for cells too small for the name.",
        },
      } satisfies PropDocs<HeatmapCategory>,
    },
  ],
  variants: {
    axes: {
      scale: ["sequential", "diverging", "categories"],
      mark: ["cell", "circle"],
      steps: [3, 5, 7],
      totals: ["none", "both"],
      size: ["sm", "md", "lg"],
    },
    except: [
      {
        when: { scale: ["categories"], steps: [3, 7] },
        why: "Categories have a colour each and no steps.",
      },
      { when: { scale: ["categories"], totals: ["both"] }, why: "Categories can't be added up." },
      {
        when: { scale: ["categories"], mark: ["circle"] },
        why: "A category has no size that a circle could show.",
      },
      {
        when: { scale: ["diverging"], totals: ["both"] },
        why: "What is measured from a middle, such as a change, is seldom added up.",
      },
    ],
  },
  notes: [
    {
      id: "zero-and-missing",
      title: "Zero and missing values",
      text: "Zero is a value: it has the lowest step, and says 0. A field that is `null`, `undefined` or no number is missing: its cell is hatched, the key explains the hatching, and tooltip and table say `noValueLabel`. Sums leave it out.",
    },
    heatmapColoursNote,
    {
      id: "categories",
      title: "Kinds instead of numbers",
      text: "With `categories` a field holds the key of a kind, such as a level of access or of skill. Each cell has its `mark` or its name written in it, so that nobody has to tell colours apart. A text that is no key counts as missing, which shows a typing mistake at once.",
    },
    {
      id: "very-many",
      title: "Very many cells",
      text: "Above 3,000 cells the chart draws one shape for each colour in place of an element for each cell, and writes no values in them. Tooltip, keyboard and table stay; the table for screen readers ends after 500 rows and counts the others. From about 20,000 cells on, group the rows first: nobody can tell cells of two pixels apart.",
    },
    layoutNote(
      "The cells share the width that the names leave. They are never narrower than 24 pixels, or than the values that are always written: a chart with more columns than fit scrolls sideways inside itself, and the names of the rows stay. Those take up to a third of the width and then wrap. Up to twelve columns get the room for their names. More of them, or names of more than twelve letters, thin out and stand upright where that isn't enough.",
      "In a right-to-left page the columns run from the right, and the arrow keys follow them.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    {
      keys: "Tab",
      action: "Moves to the plot, at the first or the picked cell, or at the one you left.",
    },
    { keys: "Arrow keys", action: "Move by one cell, as it looks. They stop at the edge." },
    { keys: "Home or End", action: "Moves to the first or the last cell of the row." },
    { keys: "Ctrl + Home or Ctrl + End", action: "Moves to the first or the last cell of all." },
    { keys: "Page Up or Page Down", action: "Moves up or down by a tenth of the rows." },
    { keys: "Enter or Space", action: "Picks the cell, in a chart whose cells can be picked." },
    { keys: "Escape", action: "Hides the tooltip." },
  ],
  accessibility:
    "The chart is a figure named by label, and described by description or by a sentence on the highest and the lowest value. The cells are one stop in the Tab order, a slider that moves in both directions and says row, column and value, such as Tuesday, 14:00: 42 orders. A table with row and column headers follows for screen readers. Touch users tap a cell; where cells can be picked, a second tap or the button below picks it. Categories carry a letter or their name besides the colour. In forced colours every value is written and every cell has a border.",
  motion:
    "Nothing moves by itself. The tooltip and the outline follow the pointer and the keys at once.",
  variables: [
    {
      name: "--glowyx-heatmap-cell-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.3)",
      description: "The corner of a cell, in the correlation matrix and the adjacency matrix too.",
      part: ["heatmap-cell", "heatmap-swatch"],
    },
  ],
} as const satisfies Item;
