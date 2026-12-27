import type { ChartSeries, HistogramOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, chartSeriesRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

// Without what the chart leaves out: its ranges are no rows of the data.
const { value, defaultValue, onValueChange, idKey, rowWidth, indexLabel, ...baseRows } =
  chartBaseRows;

const histogramProps = {
  data: { type: "readonly T[]", description: "One row for each measured value, in any order." },
  valueKey: { type: "NumericKey<T>", description: "The field with the values." },
  groupKey: {
    type: "LabelKey<T>",
    description: "The field that says which group a row belongs to. Each group gets bars.",
  },
  series: {
    type: "ChartSeries[]",
    default: "all groups, as they first appear",
    description:
      "Which groups show, in which order, with their names and colours. A key is the group's text in groupKey. Without groupKey the first entry names the only group.",
  },
  ranges: {
    type: "readonly HistogramRange[]",
    description:
      "Ranges that are counted already, each with from, to and count, instead of data and valueKey. A range ends where the next one begins, so ages from 18 to 29 go from 18 to 30.",
  },
  bins: {
    type: 'number | "auto"',
    default: '"auto"',
    description:
      "About how many bars, so that their edges stay round. By default as many as suit the values, and never more than 200.",
  },
  binWidth: {
    type: "number",
    description: "How wide each range is, in the unit of the values. It goes before bins.",
  },
  edges: {
    type: "readonly number[]",
    description:
      "Where the ranges begin and end, also of different widths. It goes before binWidth and bins.",
  },
  min: {
    type: "number",
    description:
      "Where the first range begins. Values below it are left out, and counted in the summary.",
  },
  max: { type: "number", description: "The same at the upper end." },
  measure: {
    type: '"count" | "percent" | "density"',
    default: '"count"',
    description:
      "What the height says: how many values, their share of the group, or how closely they lie. Ranges of different widths are always drawn as density.",
  },
  layout: {
    type: '"overlaid" | "stacked"',
    default: '"overlaid"',
    description: "Two groups through each other, or any number on one another.",
  },
  curve: {
    type: "boolean",
    default: "false",
    description:
      "Adds the smooth curve of the values. Not with fewer than ten values, with ranges or with different widths.",
  },
  markers: {
    type: '("median" | "mean")[]',
    default: "[]",
    description: "Marks these values of every group, with their names. Not with ranges.",
  },
  markerLabels: {
    type: "Partial<Record<HistogramMarker, string>>",
    default: "Median, Mean",
    description: "The names of the markers.",
  },
  valueLabel: { type: "string", description: "What the values are, written below the axis." },
  countLabel: {
    type: "string",
    default: '"Values"',
    description:
      "What is counted: the line of the tooltip and the column of the hidden table where there is one group.",
  },
  shareLabel: {
    type: "string",
    default: '"Share"',
    description: "The header of the table's columns with the shares.",
  },
  rangeLabel: {
    type: "string",
    default: '"Range"',
    description: "The header of the table's first column.",
  },
  underText: {
    type: "string",
    default: '"{from} to under {to}"',
    description:
      "The name of a range that its upper end doesn't belong to: all but the last, which takes the words of text.between.",
  },
  outsideText: {
    type: "string",
    default: '"{count} more outside the range shown."',
    description: "What the summary says of values beyond min and max.",
  },
  rangesText: {
    type: "string",
    default: '"{count} values, most of them in {range}."',
    description: "The summary of ranges.",
  },
  groupText: {
    type: "(facts: GroupFacts) => string",
    description:
      "The sentence about a group in the summary. By default how many values it has, its median and its middle half. The facts are label, count, countText, median, low, high, min and max.",
  },
  ...baseRows,
} satisfies PropDocs<HistogramOwnProps>;

export default {
  kind: "chart",
  id: "histogram",
  title: "Histogram",
  description: "How values are spread: a bar for each range, as high as what falls into it.",
  category: "charts",
  keywords: [
    "distribution",
    "frequency",
    "bins",
    "buckets",
    "spread",
    "median",
    "latency",
    "statistics",
  ],
  imports: ["Histogram"],
  usage:
    'export function Times({ requests }: { requests: { ms: number }[] }) {\n  return (\n    <Histogram\n      data={requests}\n      valueKey="ms"\n      min={0}\n      valueLabel="Response time"\n      label="Response times"\n    />\n  );\n}',
  examples: [
    "histogram-basic",
    "histogram-groups",
    "histogram-whole-numbers",
    "histogram-ranges",
    "histogram-stacked",
  ],
  exampleTitles: {
    "histogram-basic": "With a curve and the median",
    "histogram-groups": "Two groups of different size",
    "histogram-whole-numbers": "A bar for each number",
    "histogram-ranges": "Counted by a database",
    "histogram-stacked": "Groups on one another",
  },
  props: [
    { component: "Histogram", rows: histogramProps, inherits: renderNote("figure") },
    {
      component: "Histogram series",
      rows: chartSeriesRows satisfies PropDocs<Pick<ChartSeries, "key" | "label" | "color">>,
    },
  ],
  variants: {
    axes: {
      measure: ["count", "percent", "density"],
      layout: ["overlaid", "stacked"],
      curve: ["without", "with"],
      size: ["sm", "md", "lg"],
    },
  },
  notes: [
    {
      id: "ranges",
      title: "Which range a value falls into",
      text: "A value on an edge belongs to the range that begins there, so nothing is counted twice; only the last range has its upper end as well. The tooltip says it in words: 20 to under 25. The names below the axis stand at the edges and not in the middle of the bars. Up to twenty whole numbers, such as guests or stars, get a bar each, with the number below its middle.",
    },
    {
      id: "database",
      title: "Many values",
      text: "Millions of values needn't travel to the browser. Let the database count them, for example with `width_bucket` in PostgreSQL, and pass `ranges`. The summary then says where most of them lie, since a median can't be read from counts.",
      code: '<Histogram\n  ranges={[\n    { from: 0, to: 18, count: 1240 },\n    { from: 18, to: 65, count: 5370 },\n  ]}\n  valueLabel="Age"\n  label="Visitors by age"\n/>',
    },
    {
      id: "widths",
      title: "Ranges of different widths",
      text: "A range twice as wide collects about twice as much, and a bar twice as high would say that there is more of it. So with different widths the area of a bar stands for its count, not its height, and the value axis is hidden. Tooltip and table keep the counts. This also happens when `max` cuts the last range short, as 12 does with a `binWidth` of 5.",
    },
    {
      id: "groups",
      title: "Several groups",
      text: 'All groups share the same ranges. Where they differ in size, compare them with `measure="percent"`. More than two are hard to read through each other: put them on one another, or take Ridgeline Chart, which gives each a row. For smooth curves without bars there is Density Chart.',
    },
    layoutNote(
      "A Histogram is 16rem tall, or 10 and 24rem with `size`. Pass `className` to change that, such as `h-80`.",
      "The plot doesn't mirror in a right-to-left page, so the bars, the axis and the arrow keys follow the screen, while the legend, tooltip and table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the plot, which is one stop." },
    { keys: "Arrow Right or Arrow Up", action: "Moves on to the next bar." },
    { keys: "Arrow Left or Arrow Down", action: "Moves back to the previous bar." },
    { keys: "Page Up or Page Down", action: "Jumps a tenth of the bars." },
    { keys: "Home or End", action: "Moves to the first or the last bar." },
    { keys: "Escape", action: "Hides the tooltip." },
  ],
  accessibility:
    "The chart is a figure named by label, and described by description or by a summary: how many values each group has, its median and its middle half. The plot is one stop in the Tab order, a slider that goes from bar to bar and reads the range, its count and its share. A table for screen readers follows, with all ranges. In forced colours bars keep an edge. Two groups through each other then differ by the tooltip and the table alone, so stack them where that matters.",
  motion:
    'With animate="enter" the bars grow from the axis once, when they are first seen. With reduced motion nothing moves. The tooltip follows the pointer at once.',
} as const satisfies Item;
