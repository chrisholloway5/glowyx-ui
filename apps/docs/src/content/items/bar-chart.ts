import type { BarChartOwnProps, ChartSeries } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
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
  ...chartBaseRows,
  summary: {
    ...chartBaseRows.summary,
    default: "true on a Chart Frame",
    description: `${chartBaseRows.summary.description} A chart that is not on one has no such sentence: set summary to have it.`,
  },
  data: {
    type: "readonly T[]",
    description:
      "One row per category, drawn as one bar for each series, in the order given. The chart never sorts. Columns need room: about 3px a row for one series, 8px for two and 12px for three, which fits 80, 30 or 20 rows on a phone. With less, bars cover each other, so aggregate the data first or use Line Chart.",
  },
  index: {
    ...chartRows.index,
    description:
      'The text or number field that names each row: shown as written on the x axis, in the tooltip and in the table, or beside its bars in a horizontal chart. With indexScale="time" it holds dates.',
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
  labels: {
    type: '"none" | "outside" | "inside" | "auto"',
    default: '"none"',
    description:
      "The values at the ends of the bars: beyond them, in them where they fit, or in them where they fit and else beyond. Those too wide for their place in the row are left out. A horizontal chart without an axis writes them outside unless you say otherwise.",
  },
  highlight: {
    type: "string | string[] | null",
    description:
      "The rows that keep their colour, by their text in the index field, while the others go grey. null singles out none.",
  },
  colorBy: {
    type: '"series" | "sign" | "row"',
    default: '"series"',
    description:
      "For one series: its colour, one tone for gains and one for losses, or a colour for each row.",
  },
  track: {
    type: "boolean",
    default: "false",
    description: "A pale bar over the whole axis behind each bar.",
  },
  goalKey: {
    type: "string",
    description:
      "For one series: the number field with each row's goal, a dashed line across its bar.",
  },
  goalLabel: { type: "string", default: '"Goal"', description: "Names the goals." },
  reachedLabel: {
    type: "string",
    default: '"reached"',
    description: "Stands after a goal that is reached, in the tooltip, the slider and the table.",
  },
  compareKey: {
    type: "string",
    description:
      "For one series: the number field with an earlier value, a wider pale bar behind. The tooltip then has the change in percent.",
  },
  compareLabel: {
    type: "string",
    default: '"Before"',
    description: 'Names the earlier values, such as "Last year".',
  },
  changeLabels: {
    type: "boolean",
    default: "false",
    description:
      "Writes that change at the bar's end, after the value if labels asks for one. A change from 0 has no percentage and is left out.",
  },
  goodWhen: {
    type: '"up" | "down"',
    default: '"up"',
    description:
      "Use down where less is better, as with costs: it swaps the tones, and a goal is then reached from below.",
  },
  barSize: {
    type: '"auto" | "thin" | "full"',
    default: '"auto"',
    description:
      "At most 3rem thick, 0.5rem, or the whole width of the row. More than 60 columns take the whole width by themselves.",
  },
  indexScale: {
    type: '"label" | "time"',
    default: '"label"',
    description:
      'Rows one after the other, or bars at their date, each as wide as one period, so that a missing one leaves a hole. Write dates as text, such as "2026-03-01".',
  },
  min: {
    type: "number",
    description:
      "The lower end of the value axis. The axis always has zero, for a bar that is cut off lies about its length: a min above 0 changes nothing.",
  },
  max: { type: "number", description: "The upper end. One below 0 changes nothing." },
  valueScale: {
    type: '"linear" | "symlog"',
    default: '"linear"',
    description: "symlog spreads values that differ by powers of ten, and still has a zero.",
  },
  axis: {
    type: "boolean",
    default: "false",
    description: "In a horizontal chart, gridlines and an axis under the bars.",
  },
  format: chartRows.format,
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
  examples: [
    "bar-chart-basic",
    "bar-chart-grouped",
    "bar-chart-horizontal",
    "bar-chart-negative",
    "bar-chart-labels",
    "bar-chart-highlight",
    "bar-chart-goal",
    "bar-chart-compare",
    "bar-chart-sign",
    "bar-chart-pick",
    "bar-chart-time",
  ],
  props: [
    { component: "BarChart", rows: barChartProps, inherits: renderNote("figure") },
    { component: "BarChart series", rows: barChartSeriesProps },
  ],
  variants: {
    axes: {
      orientation: ["vertical", "horizontal"],
      series: [1, 3],
      labels: ["none", "outside", "inside"],
      barSize: ["auto", "thin", "full"],
      state: ["default", "highlighted", "selected"],
    },
  },
  notes: [
    {
      id: "two-drawings",
      title: "Plain charts, and all the others",
      text: "With `data`, `index`, `series`, `label`, `description`, `orientation`, `legend`, `format`, `axisFormat`, `locale`, `indexLabel`, `noValueLabel` and `emptyLabel` alone, a Bar Chart is drawn as it always was. Any other prop on this page, or a Chart Group or a Chart Panel around it, draws it on a Chart Frame: a horizontal chart then has a tooltip and a keyboard slider as well. If a prop comes and goes while the chart is on the page, pass `null` or its default in place of `undefined`, so that the chart stays the same one.",
    },
    {
      id: "one-series",
      title: "Goals and earlier values",
      text: "`goalKey`, `compareKey`, `changeLabels` and `colorBy` need a single series, and do nothing with more: beside three bars nobody could tell whose goal a line is. A goal or an earlier value beyond the bars widens the axis. Where one reaches beyond its bar, the value stands in the bar if it fits, for beside the goal it would be read as the goal.",
    },
    {
      id: "many-bars",
      title: "Many bars",
      text: "Above 60 columns the gaps between them go. Above 200 a bar is thinner than what the eye can follow: use a Line Chart for a course over time, or sort the values into the bins of a histogram.",
    },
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
    { keys: "Enter or Space", action: "Picks the bar, in a chart whose bars can be picked." },
    { keys: "Escape", action: "Hides the tooltip." },
  ],
  accessibility:
    "The chart is a figure named by label. Its plot is one stop in the Tab order: the arrow keys move from bar to bar, and screen readers read each bar's label and values as they would a slider. Pointer users hover. Touch users tap or slide sideways, and the page still scrolls. A table of every value follows the plot for screen readers. Use description to say what the chart shows. Series differ in colour, fill and legend order, never in colour alone. Without locale, numbers are in US English until the page hydrates, then in the visitor's language. Plain horizontal bars show every label and value as text, so nothing waits behind hover, and they add no tab stop. With goals or earlier values the slider says those too, with the change and whether a goal is reached; with a picked bar it ends with selected, and a button below the chart picks and lets go of a bar without a keyboard.",
  motion: `${chartMotionNote("Bars")} On a Chart Frame they glide in 200 ms, and with reduced motion not at all.`,
  variables: [
    {
      name: "--glowyx-bar-chart-bar-width",
      default: "3rem",
      description:
        "How wide a bar that stands gets at most, in every chart with bars that has the bar size `auto`.",
      part: "bar-chart-bar",
    },
    {
      name: "--glowyx-bar-chart-bar-height",
      default: "1rem",
      description:
        "How high a bar that lies is, or gets at most, in every chart with bars that has the bar size `auto`.",
      part: "bar-chart-bar",
    },
    {
      name: "--glowyx-bar-chart-gap",
      default: "0.125rem",
      description: "The space between two bars side by side.",
      part: ["bar-chart-group", "bar-chart-track-group"],
    },
  ],
} as const satisfies Item;
