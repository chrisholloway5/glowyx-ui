import type { RangeBarChartOwnProps, RangeBarChartRange } from "glowyx-ui";
import type { Item } from "../item.ts";
import {
  chartAccessibility,
  chartBaseRows,
  chartFrameMotion,
  chartKeyboard,
} from "../shared/chart-base.ts";
import { chartColoursNote, chartSeriesRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rangeBarChartProps = {
  data: { type: "readonly T[]", description: "One row for each bar." },
  index: {
    type: "LabelKey<T>",
    description: "The text or number field that names each row, shown as written.",
  },
  lowKey: {
    type: "NumericKey<T>",
    description:
      'The field of the value each bar starts at. With valueScale="time" it is a date: ISO 8601 text, milliseconds or a Date.',
  },
  highKey: {
    type: "NumericKey<T>",
    description:
      "The field of the value each bar ends at. An end before the start is taken for it.",
  },
  marker: {
    type: "{ key, label }",
    description:
      "A value within the range, such as the median: a tick in the bar, or a dot where it lies outside.",
  },
  ranges: {
    type: "RangeBarChartRange[]",
    description:
      "Two or three bars for each row, in place of lowKey, highKey and marker. In TypeScript, write as const after a list you keep in a constant.",
  },
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description:
      "horizontal has the rows below each other, with room for long names, and is as high as they need. vertical suits months and other steps in time.",
  },
  labels: {
    type: '"none" | "ends" | "inside"',
    default: '"ends"',
    description:
      "ends writes both ends beyond the bar, and in it at the plot's edge. inside writes them in the bar where they fit. A line has no room within, so it has them beyond its ends.",
  },
  shape: {
    type: '"bar" | "capsule" | "line"',
    default: '"bar"',
    description: "A bar with small corners, one with round ends, or a thin line between two dots.",
  },
  sort: {
    type: '"none" | "low" | "high" | "span"',
    default: '"none"',
    description:
      "Puts the lowest start, the highest end or the longest range first, by the first range, in the drawing and the table alike. Rows without one come last.",
  },
  valueScale: {
    type: '"linear" | "time" | "log" | "symlog"',
    default: '"linear"',
    description: "What the values are: numbers, times, or numbers on an axis of powers of ten.",
  },
  baseline: {
    type: '"zero" | "data"',
    default: '"data"',
    description:
      "Whether the value axis has zero, or fits the data. The length of a bar is a difference, so it is true on either.",
  },
  min: { type: "number", description: "The lower end of the value axis." },
  max: { type: "number", description: "The upper end of the value axis." },
  rangeLabel: {
    type: "string",
    default: '"Range"',
    description: "The name of the only range, in the tooltip and what the slider reads.",
  },
  lowLabel: { type: "string", default: '"Low"', description: "A column of the hidden table." },
  highLabel: { type: "string", default: '"High"', description: "A column of the hidden table." },
  spanLabel: {
    type: "string",
    default: '"Span"',
    description:
      "The column with the length of each range; of times it is in minutes, hours or days.",
  },
  rangeSummary: {
    type: "string",
    default: '"{series}: from {low} at {lowAt} to {high} at {highAt}, widest at {widestAt}."',
    description:
      "The summary's sentence for each range, for another language. {widest} is the length of the longest.",
  },
  ...chartBaseRows,
  legend: {
    ...chartBaseRows.legend,
    description: `${chartBaseRows.legend.description} What the ticks in the bars are stands below it; false leaves that out too.`,
  },
} satisfies PropDocs<RangeBarChartOwnProps>;

const rangeProps = {
  key: {
    type: "string",
    description: "Tells the range apart from the others, for hiddenSeries.",
  },
  label: { type: "string", description: "Its name in the legend, the tooltip and the table." },
  low: { type: "NumericKey<T>", description: "The field of the value it starts at." },
  high: { type: "NumericKey<T>", description: "The field of the value it ends at." },
  color: chartSeriesRows.color,
  marker: { type: "{ key, label }", description: "A value within this range." },
} satisfies PropDocs<RangeBarChartRange>;

export default {
  kind: "chart",
  id: "range-bar-chart",
  title: "Range Bar Chart",
  description:
    "Bars that float between a start and an end, such as pay bands, shifts or the coldest and warmest of a month.",
  size: {
    limit: 3750,
    why: "Both ends, a dot for equal ones, the marker, the texts at either end and what stands for a missing range are drawn for bars, capsules and lines, level and upright.",
  },
  category: "charts",
  keywords: ["floating bars", "span chart", "dumbbell", "salary bands", "min max", "interval"],
  imports: ["RangeBarChart"],
  usage:
    'export function PayBands() {\n  const roles = [\n    { role: "Designer", from: 48000, to: 71000 },\n    { role: "Engineer", from: 56000, to: 92000 },\n    { role: "Support", from: 34000, to: 46000 },\n  ];\n\n  return (\n    <RangeBarChart data={roles} index="role" lowKey="from" highKey="to" label="Pay by role" />\n  );\n}',
  examples: [
    "range-bar-chart-basic",
    "range-bar-chart-shifts",
    "range-bar-chart-temperature",
    "range-bar-chart-two",
    "range-bar-chart-line",
  ],
  props: [
    { component: "RangeBarChart", rows: rangeBarChartProps, inherits: renderNote("figure") },
    { component: "RangeBarChart ranges", rows: rangeProps },
  ],
  variants: {
    axes: {
      orientation: ["horizontal", "vertical"],
      shape: ["bar", "capsule", "line"],
      labels: ["none", "ends", "inside"],
      size: ["sm", "md", "lg"],
    },
    except: [
      {
        when: { shape: ["line"], labels: ["inside"] },
        why: "A line has no room for a text, so it looks as with ends.",
      },
    ],
  },
  notes: [
    {
      id: "edge-cases",
      title: "Equal and missing ends",
      text: 'A range whose two ends are the same is a round dot, not a bar that can\'t be seen. Where an end is missing, the row stays with its name and No data in place of the bar, and its marker is still drawn. An axis of powers has no place for zero and below, so with `valueScale="log"` a range that reaches there has no bar, only its values in tooltip and table: take `symlog` for those.',
    },
    {
      id: "which-chart",
      title: "When to use another chart",
      text: "This chart has one range for each row, or up to three beside each other. To compare amounts from zero, use a Bar Chart: a bar that floats says nothing about how large its two ends are together.",
    },
    layoutNote(
      "A horizontal Range Bar Chart is as high as its rows need: 1.5, 2.125 or 2.75rem each with `size`, and more with several ranges. An upright one is 16rem tall, or 10 and 24rem. Pass `className` to change that, such as `h-80`.",
      "The plot doesn't mirror in a right-to-left page, so low values stay on the left, while the legend, tooltip and table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: chartKeyboard,
  accessibility: `${chartAccessibility} Each row is read with both ends and its marker, and the table adds how long the range is. Several ranges differ by their fill as well as their colour.`,
  motion: chartFrameMotion,
} as const satisfies Item;
