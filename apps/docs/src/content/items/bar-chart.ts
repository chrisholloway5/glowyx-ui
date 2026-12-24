import type { BarChartOwnProps, ChartSeries } from "glowyx-ui";
import type { Item } from "../item.ts";
import {
  chartColoursNote,
  chartMotionNote,
  chartRows,
  chartSeriesRows,
  layoutNote,
} from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const barChartProps = {
  data: {
    type: "readonly T[]",
    description:
      "One row per category, drawn as one bar for each series, in the order given. The chart never sorts. Columns need room: about 3px a row for one series, 8px for two and 12px for three, which fits 80, 30 or 20 rows on a phone. With less, bars cover each other, so aggregate the data first or use Line Chart.",
  },
  index: {
    ...chartRows.index,
    description:
      "The text or number field that names each row: shown as written on the x axis, in the tooltip and in the table, or beside its bars in a horizontal chart. Format dates yourself, because there is no time scale.",
  },
  series: {
    type: "ChartSeries[]",
    description:
      "The number fields to draw, one bar in each group, up to three. Their order sets the legend, the colours and the fills. Past three they repeat, and the chart gets hard to read. In TypeScript, write as const after a list you keep in a constant.",
  },
  label: chartRows.label,
  description: chartRows.description,
  orientation: {
    type: '"vertical" | "horizontal"',
    default: '"vertical"',
    description:
      "Columns over categories or time, or horizontal rows for ranked items with long names.",
  },
  legend: chartRows.legend,
  format: chartRows.format,
  axisFormat: {
    ...chartRows.axisFormat,
    description: `${chartRows.axisFormat.description} Vertical only.`,
  },
  locale: chartRows.locale,
  indexLabel: {
    ...chartRows.indexLabel,
    description: "Header of the table's first column. Vertical only.",
  },
  noValueLabel: chartRows.noValueLabel,
  emptyLabel: chartRows.emptyLabel,
} satisfies PropDocs<BarChartOwnProps<object>>;

const barChartSeriesProps = {
  ...chartSeriesRows,
} satisfies PropDocs<ChartSeries>;

export default {
  kind: "chart",
  id: "bar-chart",
  title: "Bar Chart",
  description: "Bars that compare categories or periods, as columns or as ranked rows.",
  category: "charts",
  keywords: ["bar graph", "column chart", "ranking", "compare", "horizontal bars"],
  imports: ["BarChart"],
  usage:
    'export function OrdersByDay() {\n  const days = [\n    { day: "Mon", orders: 42 },\n    { day: "Tue", orders: 51 },\n    { day: "Wed", orders: 48 },\n  ];\n\n  return (\n    <BarChart\n      data={days}\n      index="day"\n      series={[{ key: "orders", label: "Orders" }]}\n      label="Orders by day"\n    />\n  );\n}',
  examples: ["bar-chart-basic", "bar-chart-grouped", "bar-chart-horizontal", "bar-chart-negative"],
  props: [
    { component: "BarChart", rows: barChartProps, inherits: renderNote("figure") },
    { component: "BarChart series", rows: barChartSeriesProps },
  ],
  variants: { axes: { orientation: ["vertical", "horizontal"], series: [1, 2, 3, 4, 5] } },
  notes: [
    layoutNote(
      'A vertical Bar Chart is 16rem tall. Pass `className` to change that, such as `h-80`, or `@4xl:h-72` to size it by the width of an `@container` around it. Without Tailwind, those classes do nothing or leave the plot no height: write `style={{ height: "20rem" }}` instead. A horizontal one grows with its rows.',
      "Columns don't mirror in a right-to-left page, so they, the axes and the arrow keys follow the screen, while the legend, tooltip, table and horizontal bars follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the plot, at the latest bar, or at the one you left." },
    { keys: "Arrow Right or Arrow Up", action: "Moves to the next bar." },
    { keys: "Arrow Left or Arrow Down", action: "Moves to the previous bar." },
    { keys: "Page Up or Page Down", action: "Jumps a tenth of the bars." },
    { keys: "Home or End", action: "Moves to the first or last bar." },
    { keys: "Escape", action: "Hides the tooltip." },
  ],
  accessibility:
    "The chart is a figure named by label. Its plot is one stop in the Tab order: the arrow keys move from bar to bar, and screen readers read each bar's label and values as they would a slider. Pointer users hover. Touch users tap or slide sideways, and the page still scrolls. A table of every value follows the plot for screen readers. Use description to say what the chart shows. Series differ in colour, fill and legend order, never in colour alone. Without locale, numbers are in US English until the page hydrates, then in the visitor's language. Horizontal bars show every label and value as text, so nothing waits behind hover, and they add no tab stop.",
  motion: chartMotionNote("Bars"),
} as const satisfies Item;
