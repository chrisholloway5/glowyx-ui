import type { ChartSeries, DensityChartOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, chartSeriesRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

// Without what the chart leaves out: its places along the axis are no rows of the data.
const { value, defaultValue, onValueChange, idKey, rowWidth, indexLabel, ...baseRows } =
  chartBaseRows;

const densityChartProps = {
  data: { type: "readonly T[]", description: "One row for each measured value, in any order." },
  valueKey: { type: "NumericKey<T>", description: "The field with the values." },
  groupKey: {
    type: "LabelKey<T>",
    description: "The field that says which group a row belongs to. Each group gets a curve.",
  },
  series: {
    type: "ChartSeries[]",
    default: "all groups, as they first appear",
    description:
      "Which groups show, in which order, with their names and colours. A key is the group's text in groupKey. Without groupKey the first entry names the only curve.",
  },
  type: {
    type: '"density" | "cumulative"',
    default: '"density"',
    description:
      "How the values are spread, smoothed, or the exact share that is at or below each value.",
  },
  bandwidth: {
    type: 'number | "auto"',
    default: '"auto"',
    description:
      "The width of smoothing in the unit of the values, for all curves. A cumulative chart isn't smoothed.",
  },
  min: {
    type: "number",
    description:
      "A limit that no value can pass, such as 0 for a time. The curves end there, and values beyond it are left out.",
  },
  max: { type: "number", description: "The same at the upper end, such as 100 for a percentage." },
  normalize: {
    type: '"each" | "count"',
    default: '"each"',
    description: "Curves of equal area, or an area that follows how many values a group has.",
  },
  fill: {
    type: "boolean",
    default: "true",
    description: "Tints what is under a curve. A cumulative chart has lines alone.",
  },
  rug: {
    type: "boolean",
    default: "false",
    description: "Adds a small tick for each value along the axis.",
  },
  markers: {
    type: '("median" | "mean" | "p90" | "p95" | "p99")[]',
    default: "[]",
    description: "Marks these values on every curve, with their names.",
  },
  valueLabel: { type: "string", description: "What the values are, written below the axis." },
  shareLabel: {
    type: "string",
    default: '"Share of values"',
    description: "The line of the tooltip when there is one curve without a name.",
  },
  belowText: {
    type: "string",
    default: '"At or below {value}"',
    description: "What the tooltip of a cumulative chart begins with.",
  },
  markerLabels: {
    type: "Partial<Record<DensityChartMarker, string>>",
    default: "Median, Mean, p90, p95, p99",
    description: "The names of the markers.",
  },
  percentileText: {
    type: "(percent: number) => string",
    default: '"5th percentile" and so on, and "Median"',
    description: "The percentile columns of the hidden table.",
  },
  groupLabel: {
    type: "string",
    default: '"Group"',
    description: "The header of the table's first column.",
  },
  groupText: {
    type: "(facts: GroupFacts) => string",
    description:
      "The sentence about a group in the summary. By default how many values it has, its median and its middle half. The facts are label, count, countText, median, low, high, min and max.",
  },
  ...baseRows,
} satisfies PropDocs<DensityChartOwnProps>;

export default {
  kind: "chart",
  id: "density-chart",
  title: "Density Chart",
  description: "Smooth curves of how values are spread, or of the share at or below each value.",
  category: "charts",
  keywords: [
    "distribution",
    "kernel density",
    "kde",
    "ecdf",
    "cumulative distribution",
    "percentile",
    "p95",
    "latency",
  ],
  imports: ["DensityChart"],
  usage:
    'export function Times({ requests }: { requests: { version: string; ms: number }[] }) {\n  return (\n    <DensityChart\n      data={requests}\n      valueKey="ms"\n      groupKey="version"\n      min={0}\n      valueLabel="Response time"\n      label="Response times by version"\n    />\n  );\n}',
  examples: [
    "density-chart-basic",
    "density-chart-cumulative",
    "density-chart-limits",
    "density-chart-percentiles",
  ],
  props: [
    { component: "DensityChart", rows: densityChartProps, inherits: renderNote("figure") },
    {
      component: "DensityChart series",
      rows: chartSeriesRows satisfies PropDocs<Pick<ChartSeries, "key" | "label" | "color">>,
    },
  ],
  variants: {
    axes: {
      type: ["density", "cumulative"],
      fill: ["with", "without"],
      rug: ["without", "with"],
      size: ["sm", "md", "lg"],
    },
    except: [
      {
        when: { type: ["cumulative"], fill: ["without"] },
        why: "A cumulative chart has lines alone.",
      },
    ],
  },
  notes: [
    {
      id: "limits",
      title: "Limits of the values",
      text: "A smooth curve runs on a little past the lowest and the highest value. For a waiting time that means below zero, which nobody has waited. Pass `min={0}`, or `min` and `max` for a percentage: what would lie outside is folded back inside, so that the area stays right and the curve ends at the limit.",
    },
    {
      id: "reading",
      title: "What the numbers mean",
      text: "The height of a density has no unit that helps a reader, so the axis for it is hidden. The tooltip and the slider say something else: the share of the values within one step of the axis around the place one is on, counted and not smoothed. A cumulative chart is exact all over. It reads both ways: at 240 ms it says that 80% are at or below, and at the height of 80% one finds the 240 ms.",
    },
    {
      id: "few-values",
      title: "Few values and many groups",
      text: "A curve from nine values would invent a shape, so a group with fewer than ten draws a tick for each, and one whose values are all the same draws an upright line. All curves are smoothed by the same width, or a rough one would stand beside a smooth one. More than four groups are hard to tell apart in one plot: Ridgeline Chart gives each a row, and Violin Chart a column.",
    },
    layoutNote(
      "A Density Chart is 16rem tall, or 10 and 24rem with `size`. Pass `className` to change that, such as `h-80`.",
      "The plot doesn't mirror in a right-to-left page, so the curves, the axis and the arrow keys follow the screen, while the legend, tooltip and table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the plot, which is one stop." },
    {
      keys: "Arrow Right or Arrow Up",
      action: "Moves on to the next of about 100 places along the axis.",
    },
    { keys: "Arrow Left or Arrow Down", action: "Moves back to the previous place." },
    { keys: "Page Up or Page Down", action: "Jumps a tenth of the places." },
    { keys: "Home or End", action: "Moves to the start or the end of the axis." },
    { keys: "Escape", action: "Hides the tooltip." },
  ],
  accessibility:
    "The chart is a figure named by label, and described by description or by a summary: how many values each group has, its median and its middle half. The plot is one stop in the Tab order, a slider that moves along round places of the axis and reads the share of each group there. Touch users tap or slide sideways, and the page still scrolls. A table for screen readers follows, with the 5th to the 99th percentile of each group, which says more than the points of a curve. Curves differ by dashes as well as by colour, and stay in forced colours and print.",
  motion:
    'With animate="enter" the curves draw themselves in once, from left to right, when they are first seen. New data shows at once, because a curve that is worked out anew has no points that could glide. With reduced motion nothing moves. The tooltip follows the pointer at once.',
  size: {
    limit: 3_500,
    why: "Smooth curves, exact steps, a rug and markers whose names keep clear of each other are one chart: an app that shows one wants the other for the same values.",
  },
} as const satisfies Item;
