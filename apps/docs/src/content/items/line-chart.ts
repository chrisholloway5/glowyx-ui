import type { LineChartOwnProps, LineChartSeries } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartColoursNote, chartRows, chartSeriesRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const lineChartProps = {
  data: {
    type: "readonly T[]",
    description:
      "One row per point, in the order they are drawn. The chart never sorts. It is built for up to a few hundred rows, so aggregate larger data first.",
  },
  index: chartRows.index,
  series: {
    type: "LineChartSeries[]",
    description:
      "The number fields to draw, one line each, up to five. Their order sets the legend, the colours and the line styles. Past five they repeat, and the chart gets hard to read. In TypeScript, write as const after a list you keep in a constant.",
  },
  label: chartRows.label,
  description: chartRows.description,
  curve: {
    type: '"smooth" | "linear"',
    default: '"smooth"',
    description:
      "smooth passes through every point without overshooting; linear joins them with straight lines.",
  },
  legend: chartRows.legend,
  format: chartRows.format,
  axisFormat: chartRows.axisFormat,
  locale: chartRows.locale,
  indexLabel: chartRows.indexLabel,
  noValueLabel: chartRows.noValueLabel,
  emptyLabel: chartRows.emptyLabel,
} satisfies PropDocs<LineChartOwnProps<object>>;

const lineChartSeriesProps = {
  ...chartSeriesRows,
  area: {
    type: "boolean",
    default: "false",
    description: "Fills the area under the line, fading to its base.",
  },
} satisfies PropDocs<LineChartSeries>;

export default {
  kind: "chart",
  id: "line-chart",
  title: "Line Chart",
  description:
    "A trend over an ordered axis, with up to five series, any of which can fill the area beneath it.",
  category: "charts",
  keywords: ["line graph", "area chart", "trend", "time series", "history"],
  imports: ["LineChart"],
  usage:
    'export function Visitors() {\n  const days = [\n    { day: "Mon", visitors: 120 },\n    { day: "Tue", visitors: 180 },\n    { day: "Wed", visitors: 150 },\n  ];\n\n  return (\n    <LineChart\n      data={days}\n      index="day"\n      series={[{ key: "visitors", label: "Visitors" }]}\n      label="Visitors per day"\n    />\n  );\n}',
  examples: ["line-chart-basic", "line-chart-comparison", "line-chart-gaps"],
  props: [
    { component: "LineChart", rows: lineChartProps, inherits: renderNote("figure") },
    { component: "LineChart series", rows: lineChartSeriesProps },
  ],
  variants: { axes: { curve: ["smooth", "linear"], area: [false, true], series: [1, 3, 5] } },
  notes: [
    layoutNote(
      'A Line Chart is 16rem tall. Pass `className` to change that, such as `h-80`, or `@4xl:h-72` to size it by the width of an `@container` around it. Without Tailwind, those classes do nothing or leave the plot no height: write `style={{ height: "20rem" }}` instead.',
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
    { keys: "Escape", action: "Hides the tooltip." },
  ],
  accessibility:
    "The chart is a figure named by label. Its plot is one stop in the Tab order: the arrow keys move from point to point, and screen readers read each point's label and values as they would a slider. Pointer users hover. Touch users tap or slide sideways, and the page still scrolls. A table of every value follows the plot for screen readers. Use description to say what the chart shows. Series differ in colour, line style and legend order, never in colour alone. Without locale, numbers are in US English until the page hydrates, then in the visitor's language.",
  motion: "Nothing animates in. The tooltip follows the pointer at once.",
} as const satisfies Item;
