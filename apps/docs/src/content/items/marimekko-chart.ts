import type { ChartSeries, MarimekkoChartOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, chartSeriesRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const marimekkoChartProps = {
  data: {
    type: "readonly T[]",
    description: "One row for each column. They stand in the order of the data.",
  },
  index: { type: "LabelKey<T>", description: "The text or number field that names the columns." },
  series: {
    type: "readonly ChartSeries[]",
    description:
      "The number fields that split each column. The first one lies at the base of all of them: put the largest or the most important one there. In TypeScript, write as const after a list you keep in a constant.",
  },
  widthKey: {
    type: "NumericKey<T>",
    description:
      'The number field with a column\'s width. Without it a column is as wide as the sum of its parts, and with heights="value" all are equally wide.',
  },
  heights: {
    type: '"share" | "value"',
    default: '"share"',
    description:
      "Whether every column has the full height, divided into shares, or is as high as its values are.",
  },
  showValues: {
    type: '"share" | "value" | "none"',
    default: "what the heights show",
    description: "The number in each part. It shows where all of it fits.",
  },
  orientation: {
    type: '"vertical" | "horizontal" | "auto"',
    default: '"auto"',
    description: "Standing columns, or rows. auto has rows where the plot is narrower than 28rem.",
  },
  columnGap: {
    type: "number",
    default: "2",
    description: "Pixels between two columns. They come off both evenly, so no ratio changes.",
  },
  legend: {
    type: "boolean",
    default: "true",
    description: "Whether the series are named above the plot.",
  },
  value: {
    type: "string | null",
    description:
      'The picked part as "column:series", by the column\'s name and the key of the series, when you hold it. With it, with defaultValue or with onValueChange, parts can be picked.',
  },
  defaultValue: { type: "string | null", description: "The part that is picked to begin with." },
  onValueChange: {
    type: "(value, tile) => void",
    description:
      "Called with the picked part, and with null when it is pressed again. tile has column, part, value, and the texts of value, share, total and columnShare.",
  },
  tileLabel: {
    type: "string",
    default: '"{part}, {column}"',
    description: "What a part is called on the button.",
  },
  ofColumnLabel: {
    type: "string",
    default: '"{share} of {column}"',
    description: "A part's share of its column, in tooltip and slider.",
  },
  ofAllLabel: {
    type: "string",
    default: '"{share} of all"',
    description: "A share of everything, in tooltip, slider and table.",
  },
  tileText: {
    type: "(tile) => string",
    default: '"Phones, 40% of all; Birch: 25% of Phones, 10% of all"',
    description: "What the slider says of a part.",
  },
  shareLabel: { type: "string", default: '"Share of all"', description: "Header in the table." },
  widthLabel: {
    type: "string",
    default: "the name of widthKey",
    description: "Names the numbers of widthKey, in tooltip and table.",
  },
  notDrawnLabel: {
    type: "string",
    default: '"not drawn"',
    description: "Stands in the table after a number below zero, which has no area.",
  },
  largestLabel: {
    type: "string",
    default: '"Widest: {column}, {share} of all. Largest part: {part} in {at}, {total} of all."',
    description:
      'The summary for screen readers, with a place for {value} too. With heights="value" it names the highest part.',
  },
  actionText: {
    type: "(name, picked) => string",
    default: '"Select {name}", "Deselect {name}"',
    description: "The button below a chart whose parts can be picked.",
  },
  hintLabel: {
    type: "string",
    default: '"Point at a part to select it"',
    description: "What stands there before a part was pointed at.",
  },
  label: chartBaseRows.label,
  description: chartBaseRows.description,
  showLabel: chartBaseRows.showLabel,
  summary: {
    type: "boolean",
    default: "true",
    description:
      "Without a description, names the widest column and the largest part for screen readers.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The plot with its names is 11, 18 or 26rem high. A height in className wins.",
  },
  format: chartBaseRows.format,
  locale: chartBaseRows.locale,
  indexLabel: chartBaseRows.indexLabel,
  noValueLabel: {
    type: "string",
    default: '"No data"',
    description: "Stands for a missing number in the table.",
  },
  emptyLabel: chartBaseRows.emptyLabel,
  loading: chartBaseRows.loading,
  loadingLabel: chartBaseRows.loadingLabel,
} satisfies PropDocs<MarimekkoChartOwnProps>;

export default {
  kind: "chart",
  id: "marimekko-chart",
  title: "Marimekko Chart",
  description: "Shares inside columns whose width shows how big each column is.",
  category: "charts",
  keywords: ["mekko", "mosaic plot", "market map", "variable width bars", "market share"],
  imports: ["MarimekkoChart"],
  usage:
    'export function Market() {\n  const market = [\n    { device: "Phones", alder: 62, birch: 48 },\n    { device: "Laptops", alder: 28, birch: 41 },\n    { device: "Tablets", alder: 24, birch: 9 },\n  ];\n\n  return (\n    <MarimekkoChart\n      data={market}\n      index="device"\n      series={[\n        { key: "alder", label: "Alder" },\n        { key: "birch", label: "Birch" },\n      ]}\n      label="Sales by device and maker"\n    />\n  );\n}',
  examples: [
    "marimekko-chart-basic",
    "marimekko-chart-heights",
    "marimekko-chart-narrow",
    "marimekko-chart-selectable",
  ],
  exampleTitles: {
    "marimekko-chart-heights": "Price by amount sold",
    "marimekko-chart-narrow": "Rows in a narrow place",
  },
  props: [
    { component: "MarimekkoChart", rows: marimekkoChartProps, inherits: renderNote("figure") },
    { component: "MarimekkoChart series", rows: chartSeriesRows satisfies PropDocs<ChartSeries> },
  ],
  variants: {
    axes: {
      orientation: ["vertical", "horizontal"],
      heights: ["share", "value"],
      showValues: ["share", "value", "none"],
      size: ["sm", "md", "lg"],
      state: ["default", "selected", "empty"],
    },
    except: [
      {
        when: { state: ["empty"], orientation: ["horizontal"] },
        why: "Without rows all look alike.",
      },
      { when: { state: ["empty"], heights: ["value"] }, why: "The same." },
      { when: { state: ["empty"], showValues: ["value", "none"] }, why: "The same." },
      { when: { state: ["empty"], size: ["sm", "lg"] }, why: "The same." },
    ],
  },
  notes: [
    {
      id: "read-the-area",
      title: "The area is the number",
      text: "A column's width is its share of everything, and a part's height its share of the column, so the area of a part is its share of everything. That holds to the pixel: gaps are taken from both neighbours evenly and move no edge. People compare areas less well than lengths, though. Where one of the two shares is the message, a stacked Bar Chart says it more clearly.",
    },
    {
      id: "how-many",
      title: "How many columns and parts",
      text: "Three to seven columns with two to five parts read well. Put small ones together as Others. A name wider than its column moves to a line above it, with a hairline down to the column, and one without room there is left to the tooltip and the table. Series keep the same order in every column, or nobody could follow one across the chart.",
    },
    {
      id: "real-heights",
      title: "Real heights",
      text: 'With `heights="value"` and a `widthKey` the chart becomes a bar chart whose bars have a width that means something: price by amount sold, or cost by capacity. The area is then the product of the two, such as what was earned.',
    },
    {
      id: "zero-and-below",
      title: "Zero and below",
      text: "A column with nothing in it keeps a thin line and its name. Numbers below zero have no area: they are left out, and the table says that they aren't drawn.",
    },
    layoutNote(
      "The plot takes the width there is. In a place under 28rem the columns lie down and become rows, whose names stand beside them. CSS decides that, so the first paint of a server is already right.",
      "In a right-to-left page the plot keeps its direction, with the scale on the left.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    {
      keys: "Tab",
      action: "Moves to the plot, at the first or the picked part, or at the one you left.",
    },
    {
      keys: "Arrow keys",
      action:
        "Move to the next part in the column, or to the same series in the next one, as it looks.",
    },
    { keys: "Home or End", action: "Moves along the series to its first or last column." },
    { keys: "Ctrl + Home or Ctrl + End", action: "Moves to the first or the last part of all." },
    { keys: "Page Up or Page Down", action: "Goes through all parts, column by column." },
    { keys: "Enter or Space", action: "Picks the part, in a chart whose parts can be picked." },
    { keys: "Escape", action: "Hides the tooltip." },
  ],
  accessibility:
    "The chart is a figure named by label, and described by description or by its widest column and its largest part. The parts are one stop in the Tab order, a slider that says both shares, such as Phones, 40% of all; Birch: 25% of Phones, 10% of all. For screen readers a table follows with every number and both shares. Series differ by their fill as well as by colour, the same in the legend. Touch users tap a part; where parts can be picked, a second tap or the button below picks it. In forced colours the parts are solid, hollow and striped.",
  motion:
    "The other series fade over 150ms while one is pointed at, and at once for people who prefer reduced motion. Nothing else moves.",
} as const satisfies Item;
