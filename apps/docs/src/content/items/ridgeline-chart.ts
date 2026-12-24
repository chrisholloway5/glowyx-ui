import type { ChartSeries, RidgelineChartOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartAccessibility, chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, chartSeriesRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

// The names of the rows are its legend, and their number gives it its height.
const {
  size,
  legend,
  legendPlacement,
  hiddenSeries,
  defaultHiddenSeries,
  onHiddenSeriesChange,
  value,
  defaultValue,
  onValueChange,
  idKey,
  valueAxis,
  guide,
  rowWidth,
  ...baseRows
} = chartBaseRows;

const ridgelineChartProps = {
  data: {
    type: "readonly T[]",
    description:
      "One row for each measured value with valueKey, or one for each point along the axis with series.",
  },
  index: {
    type: "LabelKey<T> | TimeKey<T>",
    description:
      "The field that says which group a value belongs to. With series, the one that names the points along the axis.",
  },
  valueKey: {
    type: "NumericKey<T>",
    description:
      "The field with the measured values. Each group becomes a curve of how they are spread, in the order in which the groups first appear.",
  },
  series: {
    type: "ChartSeries[]",
    description:
      "Finished curves in place of valueKey: one number field for each, from the top down. In TypeScript, write as const after a list you keep in a constant.",
  },
  indexScale: {
    type: '"label" | "time" | "number"',
    default: '"label"',
    description:
      "With series: points one after the other, or at their true distance by time or by number.",
  },
  overlap: {
    type: "number",
    default: "1.6",
    description:
      "How far the highest curve rises, in rows. With 1 it ends at the row above, and none overlap.",
  },
  fill: {
    type: '"soft" | "ramp"',
    default: '"soft"',
    description:
      "A tint of the row's colour, or steps of colour by the value on the axis, with their legend. Steps need an axis of numbers.",
  },
  scale: {
    type: '"shared" | "own"',
    default: '"shared"',
    description:
      "One height scale for all curves, or each as high as it can be, which the summary then says.",
  },
  median: {
    type: "boolean",
    default: "false",
    description: "Marks the median of each group of measured values.",
  },
  rowHeight: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "1.25, 2 or 3rem for each row. The chart is as high as its rows need.",
  },
  bandwidth: {
    type: 'number | "auto"',
    default: '"auto"',
    description: "The width of smoothing in the unit of the values. All rows share one.",
  },
  min: {
    type: "number",
    description:
      "A limit that no measured value can pass, such as 0 for a time. The curves end there, and values beyond it are left out.",
  },
  max: { type: "number", description: "The same at the upper end, such as 100 for a percentage." },
  color: {
    type: "string",
    default: "var(--chart-1)",
    description: "The colour of all rows, but for a series with one of its own. Any CSS colour.",
  },
  valueLabel: { type: "string", description: "What the values are, written below the axis." },
  percentileText: {
    type: "(percent: number) => string",
    default: '"5th percentile" and so on, and "Median"',
    description: "The percentile columns of the hidden table for measured values.",
  },
  groupText: {
    type: "(facts: GroupFacts) => string",
    description:
      "The sentence about a group in the summary. By default how many values it has, its median and its middle half. The facts are label, count, countText, median, low, high, min and max.",
  },
  ownNote: { type: "string", description: 'The sentence of the summary with scale="own".' },
  ...baseRows,
} satisfies PropDocs<RidgelineChartOwnProps>;

export default {
  kind: "chart",
  id: "ridgeline-chart",
  title: "Ridgeline Chart",
  description: "Many overlapping curves on one axis, one row for each group or month.",
  category: "charts",
  keywords: ["joy plot", "joyplot", "distribution", "kernel density", "small multiples", "seasons"],
  imports: ["RidgelineChart"],
  usage:
    'export function Temperatures({ days }: { days: { month: string; degrees: number }[] }) {\n  return (\n    <RidgelineChart\n      data={days}\n      index="month"\n      valueKey="degrees"\n      format={{ style: "unit", unit: "celsius" }}\n      label="Temperature of the day by month"\n    />\n  );\n}',
  examples: [
    "ridgeline-chart-basic",
    "ridgeline-chart-ramp",
    "ridgeline-chart-series",
    "ridgeline-chart-median",
  ],
  props: [
    { component: "RidgelineChart", rows: ridgelineChartProps, inherits: renderNote("figure") },
    {
      component: "RidgelineChart series",
      rows: chartSeriesRows satisfies PropDocs<Pick<ChartSeries, "key" | "label" | "color">>,
    },
  ],
  variants: {
    axes: {
      rowHeight: ["sm", "md", "lg"],
      fill: ["soft", "ramp"],
      overlap: ["none", "some", "strong"],
      scale: ["shared", "own"],
    },
  },
  notes: [
    {
      id: "heights",
      title: "Heights",
      text: 'All curves have the same area, so a group whose values lie close together is high and narrow, and one that is widely spread is low. That is what one compares. If a single high peak presses the others flat, `scale="own"` lets each rise as far as it can, and the heights then say nothing between the rows. In a chart of finished curves the heights are your numbers, from zero up, or from the lowest one where some are below zero.',
    },
    {
      id: "measured-or-finished",
      title: "Measured values or finished curves",
      text: "With `valueKey` you pass raw values, and the chart works out how they are spread. With `series` you pass one number field for each row, over weeks, hours or anything else on the axis, and a `null` is a gap. A group with fewer than ten measured values draws a tick for each, because a curve would invent a shape, and one whose values are all the same draws one upright line.",
    },
    layoutNote(
      "A Ridgeline Chart is as high as its rows need: `rowHeight` for each, and room for the first curve. A height in `className` wins, and the rows then share it.",
      "The plot doesn't mirror in a right-to-left page, so the names stay on its left and the arrow keys follow the screen, while the tooltip and table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    {
      keys: "Tab",
      action: "Moves to the plot, at the crest of the first row, or where you left it.",
    },
    { keys: "Arrow Right or Arrow Left", action: "Moves along the row." },
    {
      keys: "Arrow Down or Arrow Up",
      action: "Moves to the row below or above, at the same place of the axis.",
    },
    { keys: "Page Up or Page Down", action: "Jumps a tenth of the row." },
    { keys: "Home or End", action: "Moves to the start or the end of the row." },
    { keys: "Control + Home or Control + End", action: "Moves to the first or the last row." },
    { keys: "Escape", action: "Hides the tooltip." },
  ],
  accessibility: `${chartAccessibility} The arrow keys move along a row and from row to row, and the slider says the name of the row, the place and the share of its values around it. For measured values the table has the 5th to the 95th percentile of each group. The pointer means the row whose base line is next below it. No row needs its colour: its name stands at its base line.`,
  motion:
    'With animate="enter" the curves draw themselves in once, from left to right, when they are first seen. New data shows at once, because a curve that is worked out anew has no points that could glide. With reduced motion nothing moves. The tooltip follows the pointer at once.',
  size: {
    limit: 4_500,
    why: "Its rows overlap, so it finds the row under the pointer and walks from row to row itself, for measured values and for finished curves.",
  },
} as const satisfies Item;
