import type { ChartSeries, DumbbellChartOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import {
  chartAccessibility,
  chartBaseRows,
  chartFrameMotion,
  chartKeyboard,
} from "../shared/chart-base.ts";
import { chartColoursNote, chartRows, chartSeriesRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const dumbbellChartProps = {
  ...chartBaseRows,
  data: {
    type: "readonly T[]",
    description: "One row for each line of dots.",
  },
  index: { ...chartRows.index, description: "The text or number field that names each row." },
  series: {
    type: "ChartSeries[]",
    description:
      "The number fields whose dots a row joins, two to four, from the first to the last. In TypeScript, write as const after a list you keep in a constant.",
  },
  direction: {
    type: "boolean",
    default: "false",
    description:
      "Shows a change: the line narrows from the first dot to the last, and ends in an arrow where the two are more than 24px apart.",
  },
  sort: {
    type: '"none" | "first" | "last" | "gap"',
    default: '"none"',
    description:
      "As given, or the largest first: by the first series, by the last, or by the change between them. A fall is a change below zero, so falls come last, and missing values after them.",
  },
  labels: {
    type: '"none" | "values" | "gap"',
    default: '"none"',
    description:
      "Writes the lowest and the highest value outside their dots, or the change on the line, and beside it where the line is short.",
  },
  goodWhen: {
    type: '"up" | "down" | "none"',
    default: '"none"',
    description:
      "Whether more is good. The line then has the colour of a change for the better or for the worse.",
  },
  headLabels: {
    type: "boolean",
    default: "true",
    description:
      "Writes the names over the dots of the first row. Under 20rem, in a vertical chart, and where that row lacks a value, a legend names them.",
  },
  changeLabel: {
    type: "string",
    default: '"Change"',
    description:
      "What the last value less the first is, in the tooltip, the table and what screen readers read.",
  },
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description:
      "Rows below each other, as high as they need, or columns side by side for a few short names.",
  },
  baseline: {
    type: '"data" | "zero"',
    default: '"data"',
    description:
      "Whether the axis fits the data or always has zero. Dots are read by their place, so they need none.",
  },
  legend: {
    ...chartBaseRows.legend,
    default: "the names over the first row",
    description:
      'Names the series above the chart instead of over the first row. With "toggle" each name is a button that hides or shows its series.',
  },
} satisfies PropDocs<DumbbellChartOwnProps<object>>;

const dumbbellChartSeriesProps = { ...chartSeriesRows } satisfies PropDocs<ChartSeries>;

export default {
  kind: "chart",
  id: "dumbbell-chart",
  title: "Dumbbell Chart",
  description: "Two or more dots joined in each row, to show a gap or a change between them.",
  category: "charts",
  size: {
    limit: 4_100,
    why: "It draws its own line, arrow and dots, which grow where they meet, and fits numbers and the series' names to them, all in CSS.",
  },
  keywords: [
    "dot plot",
    "gap",
    "before and after",
    "change",
    "arrow plot",
    "range",
    "connected dots",
  ],
  imports: ["DumbbellChart"],
  usage:
    'export function BikeTrips() {\n  const cities = [\n    { city: "Berlin", before: 34, after: 51 },\n    { city: "Paris", before: 14, after: 38 },\n    { city: "Dublin", before: 15, after: 15 },\n  ];\n\n  return (\n    <DumbbellChart\n      data={cities}\n      index="city"\n      series={[\n        { key: "before", label: "2015" },\n        { key: "after", label: "2025" },\n      ]}\n      label="Trips by bike, by city"\n    />\n  );\n}',
  examples: [
    "dumbbell-chart-basic",
    "dumbbell-chart-change",
    "dumbbell-chart-gap",
    "dumbbell-chart-three",
  ],
  props: [
    { component: "DumbbellChart", rows: dumbbellChartProps, inherits: renderNote("figure") },
    { component: "DumbbellChart series", rows: dumbbellChartSeriesProps },
  ],
  variants: {
    axes: {
      orientation: ["horizontal", "vertical"],
      direction: ["without", "with"],
      labels: ["none", "values", "gap"],
      size: ["sm", "md", "lg"],
    },
  },
  notes: [
    {
      id: "equal-values",
      title: "Equal values",
      text: "Dots at the same place all stay in sight: the earlier one grows and stands as a ring around the later one. A row that lacks a value has its other dots, and its line joins only those. Without its first or last value it has no change, and so no arrow and no colour for better or worse.",
    },
    layoutNote(
      "A horizontal chart is as high as its rows need: 1.5, 1.75 or 2.25rem each, by `size`. A vertical one is 10, 16 or 24rem high, and a height in `className` wins.",
      "The plot doesn't mirror in a right-to-left page: numbers grow to the right, and the arrow keys follow the screen. Tooltip and table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: chartKeyboard,
  accessibility: `${chartAccessibility} The slider and the table also have the change with its sign. Series differ by shape and not by colour alone, and a change for the better or the worse can be told by its arrow and its number.`,
  motion: chartFrameMotion,
} as const satisfies Item;
