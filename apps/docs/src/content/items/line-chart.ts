import type { LineChartOwnProps, LineChartSeries } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows, chartDataRows } from "../shared/chart-base.ts";
import { chartColoursNote, chartSeriesRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const lineChartProps = {
  data: {
    type: "readonly T[]",
    description:
      "One row for each point, in the order they are drawn; an axis of times or numbers puts them in its own order. Aggregate more than a few hundred rows first, or set any prop marked Frame: then more than 500 are thinned for drawing, with every peak kept.",
  },
  index: {
    type: "LabelKey<T> | TimeKey<T>",
    description:
      'The text or number field that names each row, shown as written. With indexScale="time" it is a date.',
  },
  series: {
    type: "LineChartSeries[]",
    description:
      "The number fields to draw, one line each, up to five that aren't muted. Their order sets the legend, the colours and the line styles. Past five they repeat, and the chart gets hard to read. In TypeScript, write as const after a list you keep in a constant.",
  },
  curve: {
    type: '"smooth" | "linear" | "step" | "step-before" | "step-middle"',
    default: '"smooth"',
    description:
      "smooth passes through every point without overshooting; linear joins them with straight lines. step keeps a value until the next one, step-before takes the next at once, and step-middle changes halfway. Frame, for the steps.",
  },
  indexScale: {
    ...chartDataRows.indexScale,
    description: `${chartDataRows.indexScale.description} Frame.`,
  },
  valueScale: {
    type: '"linear" | "log" | "symlog"',
    default: '"linear"',
    description:
      "log is an axis of powers of ten, for values over several of them; symlog has a place for zero and below. Frame.",
  },
  baseline: {
    type: '"zero" | "data"',
    default: '"zero"',
    description:
      "Whether the value axis has zero, or fits the data. Without zero no area is filled: it would lie about how large the values are. Frame.",
  },
  min: { type: "number", description: "The lower end of the value axis. Frame." },
  max: { type: "number", description: "The upper end of the value axis. Frame." },
  gaps: {
    type: '"break" | "join"',
    default: '"break"',
    description:
      "Whether a missing value breaks its line, or a thin dashed piece leads over it. Frame.",
  },
  points: {
    type: '"none" | "all" | "last"',
    default: 'none, and last with labels="ends"',
    description: "A dot on every value, or on the last one. Frame.",
  },
  labels: {
    type: '"none" | "ends" | "extremes"',
    default: '"none"',
    description:
      "ends writes the names beside the last points, in place of the legend, which a chart under 28rem has instead. extremes writes the highest and the lowest value at their points. Frame.",
  },
  rebase: {
    type: '"none" | "percent" | "index"',
    default: '"none"',
    description:
      "Draws each line as its change since its first value in sight: in percent, or with that value as 100. Tooltip and table have the true value beside it. Frame.",
  },
  zones: {
    type: "LineChartZone[]",
    description:
      "Stretches of the value axis with a meaning, for a chart with one series: { from, to, tone, label }. The line takes the tone in them, exactly from the limit on, and the limit has a line with the label. Frame.",
  },
  forecastLabel: {
    type: "string",
    default: '"forecast"',
    description: "Stands after an expected value in tooltip, slider and table.",
  },
  noBaseLabel: {
    type: "string",
    default: '"{series} starts at {value}, so its change can\'t be shown."',
    description: "Stands below the plot for a line that can't be rebased.",
  },
  ...chartBaseRows,
  summary: {
    ...chartBaseRows.summary,
    default: "true on a Chart Frame",
    description: `${chartBaseRows.summary.description} A chart with no prop marked Frame has no such sentence: set summary to have it. Frame.`,
  },
  legend: {
    ...chartBaseRows.legend,
    default: "more than one series that isn't muted, whose names aren't at the ends",
  },
} satisfies PropDocs<LineChartOwnProps>;

const lineChartSeriesProps = {
  ...chartSeriesRows,
  area: {
    type: "boolean",
    default: "false",
    description: "Fills the area under the line, fading to its base.",
  },
  points: {
    type: '"none" | "all" | "last"',
    default: "the chart's",
    description: "A dot on every value of this line, or on its last one. Frame.",
  },
  forecastFrom: {
    type: "string | number",
    description:
      "The row from which on the values are expected ones, by its text or its time. The line is dotted and lighter there. Frame.",
  },
  rowLabelKey: {
    type: "string",
    description:
      "A text field with this series' own name for the row, such as Mon 2 Dec for last week's Monday. Tooltip, slider and table add it to the value. Frame.",
  },
  muted: {
    type: "boolean",
    default: "false",
    description:
      "A thin grey line behind the one that matters. The tooltip leaves it out, the table doesn't. Frame.",
  },
  axis: {
    type: '"start" | "end"',
    default: '"start"',
    description:
      "The value axis it is read on; end is a second one at the right. Two axes are easy to misread: two charts below each other often say more. Frame.",
  },
  format: {
    type: "Intl.NumberFormatOptions",
    default: "the chart's",
    description: "For a series with a unit of its own. Frame.",
  },
} satisfies PropDocs<LineChartSeries>;

export default {
  kind: "chart",
  id: "line-chart",
  title: "Line Chart",
  description:
    "A trend over an ordered axis or over time, with up to five series, areas, steps, forecasts and names at the ends.",
  category: "charts",
  keywords: [
    "line graph",
    "area chart",
    "trend",
    "time series",
    "history",
    "forecast",
    "step chart",
  ],
  imports: ["LineChart"],
  usage:
    'export function Visitors() {\n  const days = [\n    { day: "Mon", visitors: 120 },\n    { day: "Tue", visitors: 180 },\n    { day: "Wed", visitors: 150 },\n  ];\n\n  return (\n    <LineChart\n      data={days}\n      index="day"\n      series={[{ key: "visitors", label: "Visitors" }]}\n      label="Visitors per day"\n    />\n  );\n}',
  examples: [
    "line-chart-basic",
    "line-chart-comparison",
    "line-chart-gaps",
    "line-chart-time",
    "line-chart-step",
    "line-chart-forecast",
    "line-chart-ends",
    "line-chart-many",
    "line-chart-log",
    "line-chart-rebase",
    "line-chart-zones",
    "line-chart-previous",
  ],
  props: [
    { component: "LineChart", rows: lineChartProps, inherits: renderNote("figure") },
    { component: "LineChart series", rows: lineChartSeriesProps },
  ],
  variants: {
    axes: {
      curve: ["smooth", "linear", "step"],
      fill: ["line", "area"],
      points: ["none", "all", "last"],
      labels: ["none", "ends", "extremes"],
      gaps: ["break", "join"],
    },
  },
  notes: [
    {
      id: "frame",
      title: "On a Chart Frame",
      text: "Without any of the props marked Frame, a Line Chart draws itself with the least there is. Any of those, any prop below them that the first charts didn't have, such as `size`, `tooltip` or `annotations`, and a Chart Group or Chart Panel around it put it on a Chart Frame, as Area Chart is: its rows can be zoomed and picked, its tooltip and axes take options, and values glide to new places. Both have the same colours, line styles and keys.",
    },
    {
      id: "time",
      title: "Gaps in time",
      text: 'With `indexScale="time"` a week without rows is as wide as a week, but the line still leads over it, because there is no missing value. Add a row with `null` where measurements stopped, and the line breaks.',
    },
    {
      id: "many-lines",
      title: "Many lines",
      text: "To show one line among many, set `muted` on the others. They get one grey, whatever their place, and lie behind it. The names at the ends and the tooltip leave them out, and so does the summary for screen readers; only the table reads them: thirty values at each step would hide the one that counts. Put the line that matters first, and it has the first colour. With one such line there is no legend unless you ask for it.",
    },
    layoutNote(
      'A Line Chart is 16rem tall, or 10 and 24rem with `size`. Pass `className` to change that, such as `h-80`, or `@4xl:h-72` to size it by the width of an `@container` around it. Without Tailwind, those classes do nothing or leave the plot no height: write `style={{ height: "20rem" }}` instead.',
      "The plot doesn't mirror in a right-to-left page, so the lines, axes and arrow keys follow the screen, while the legend, tooltip and table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the plot, at the latest point, or at the one you left." },
    { keys: "Arrow Right or Arrow Up", action: "Moves to the next point." },
    { keys: "Arrow Left or Arrow Down", action: "Moves to the previous point." },
    { keys: "Page Up or Page Down", action: "Jumps a tenth of the points." },
    { keys: "Home or End", action: "Moves to the first or last point." },
    { keys: "Enter or Space", action: "Picks the row, in a chart whose rows can be picked." },
    { keys: "Escape", action: "Hides the tooltip." },
  ],
  accessibility:
    "The chart is a figure named by label. Its plot is one stop in the Tab order: the arrow keys move from point to point, and screen readers read each point's label and values as they would a slider. Pointer users hover. Touch users tap or slide sideways, and the page still scrolls. A table of every value follows the plot for screen readers. Use description to say what the chart shows. Series differ in colour, line style and legend order, never in colour alone. An expected value is read with the word forecast, and one in a zone with the zone's name. Without locale, numbers are in US English until the page hydrates, then in the visitor's language.",
  motion:
    "Nothing animates in, unless animate is enter. The tooltip follows the pointer at once. On a Chart Frame values glide to their new places in 200 ms, and are there at once with reduced motion.",
} as const satisfies Item;
