import type { SlopeChartColumn, SlopeChartOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartAccessibility, chartBaseRows, chartFrameMotion } from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const {
  legend: _legend,
  legendPlacement: _legendPlacement,
  hiddenSeries: _hiddenSeries,
  defaultHiddenSeries: _defaultHiddenSeries,
  onHiddenSeriesChange: _onHiddenSeriesChange,
  range: _range,
  defaultRange: _defaultRange,
  onRangeChange: _onRangeChange,
  indexAxis: _indexAxis,
  valueAxis: _valueAxis,
  axisFormat: _axisFormat,
  grid: _grid,
  guide: _guide,
  group: _group,
  rowWidth: _rowWidth,
  timeZone: _timeZone,
  ...baseRows
} = chartBaseRows;

const slopeChartProps = {
  data: { type: "readonly T[]", description: "One row for each line, in the order of the slider." },
  index: { type: "LabelKey<T>", description: "The text or number field that names the lines." },
  columns: {
    type: "SlopeChartColumn[]",
    description:
      "The upright axes from left to right, two to five: a number field each. All of them have one scale.",
  },
  highlight: {
    type: "string | string[]",
    description:
      "The name of a line, or of several, that keep their colour while the others are grey. With idKey its id.",
  },
  colorBy: {
    type: '"direction" | "row" | "none"',
    default: '"direction"',
    description:
      "What the colours say: which way a line went, with grey for one that stayed; which line it is; or nothing.",
  },
  goodWhen: {
    type: '"up" | "down"',
    default: '"up"',
    description: "Which way is the good one. It swaps the two colours, for waiting times or costs.",
  },
  labels: {
    type: '"both" | "end" | "values"',
    default: '"both"',
    description:
      "What stands beside the outer axes: names and values at both, the names only at the last one, or only values.",
  },
  rank: {
    type: "boolean",
    default: "false",
    description:
      'Shows places in a ranking instead of values: 1 for the highest, or with goodWhen="down" for the lowest. The tooltip and the table have the values too.',
  },
  valueScale: {
    type: '"linear" | "log"',
    default: '"linear"',
    description:
      'With "log", lines that grow by the same percentage are equally steep. Zero and below have no place on it.',
  },
  baseline: {
    type: '"data" | "zero"',
    default: '"data"',
    description: "Whether the height fits the values, or begins at zero.",
  },
  ...baseRows,
  value: {
    type: "string | null",
    description:
      "The picked line, by its name or by idKey, when you hold it. It stays in colour while the others are grey. With it, with defaultValue or with onValueChange, a click on a line or its name, a second tap or Enter picks it, and a button below the chart does the same.",
  },
  defaultValue: { type: "string | null", description: "The line that is picked to begin with." },
  onValueChange: {
    type: "(value) => void",
    description: "Called with the line that was picked, and with null when it is pressed again.",
  },
  idKey: {
    type: "LabelKey<T>",
    default: "the index field",
    description: "The field that tells lines apart, where two of them have the same name.",
  },
  summary: {
    type: "boolean",
    default: "true",
    description:
      "Without a description, tells screen readers how many lines went up, down or stayed, and which moved most.",
  },
  text: {
    type: "Partial<SlopeChartText>",
    description:
      'The words the chart writes itself, for another language: "up {change}", "down {change}", "no change", "{change} points", the summary, the button and the header of the change.',
  },
} satisfies PropDocs<SlopeChartOwnProps>;

const columnRows = {
  key: { type: "string", description: "The number field this axis reads." },
  label: { type: "string", description: "Its name, which stands over it." },
} satisfies PropDocs<SlopeChartColumn>;

export default {
  kind: "chart",
  id: "slope-chart",
  title: "Slope Chart",
  description: "Compares before and after for many things at once with one straight line each.",
  category: "charts",
  size: {
    limit: 5_800,
    why: "Labels that keep apart and drop out by weight, the names of the columns, lines over missing values, the distance to a line, rankings and what the slider says are all its own.",
  },
  keywords: [
    "slopegraph",
    "before and after",
    "comparison",
    "change",
    "two points in time",
    "ranking",
  ],
  imports: ["SlopeChart"],
  usage:
    'export function Satisfaction() {\n  const teams = [\n    { team: "Support", spring: 62, autumn: 81 },\n    { team: "Sales", spring: 74, autumn: 70 },\n    { team: "Design", spring: 58, autumn: 77 },\n  ];\n\n  return (\n    <SlopeChart\n      data={teams}\n      index="team"\n      columns={[\n        { key: "spring", label: "Spring" },\n        { key: "autumn", label: "Autumn" },\n      ]}\n      label="How content the teams are"\n    />\n  );\n}',
  examples: [
    "slope-chart-basic",
    "slope-chart-highlight",
    "slope-chart-several",
    "slope-chart-rank",
    "slope-chart-pick",
  ],
  props: [
    { component: "SlopeChart", rows: slopeChartProps, inherits: renderNote("figure") },
    { component: "SlopeChart columns", rows: columnRows },
  ],
  variants: {
    axes: {
      columns: ["two", "four"],
      labels: ["both", "end", "values"],
      colorBy: ["direction", "row", "none"],
      state: ["default", "highlighted", "selected"],
    },
  },
  notes: [
    {
      id: "turned-data",
      title: "Rows are lines",
      text: "In most charts a row is a point in time and a series a line. Here it is the other way round: each row of `data` is one line, and each entry of `columns` one upright axis. So a table with a column for each year fits as it is.",
    },
    {
      id: "many-lines",
      title: "Many lines",
      text: 'Labels keep the order of their dots and move apart where they would touch, with a hairline back to a dot they had to leave. When the chart isn\'t high enough for all of them, the highlighted and the picked lines keep theirs, then those that changed most. The others are named when somebody points at them, and always in the tooltip, the slider and the table. For twenty lines and more, use `size="lg"` or a height in `className`.',
    },
    {
      id: "missing",
      title: "Missing values",
      text: "A line passes dashed over an axis on which it has no value. One without a value at the end stops at its last dot, with its name beside it. The change is that between the first and the last value it has.",
    },
    {
      id: "percentages",
      title: "Percentages",
      text: 'With `format={{ style: "percent" }}` the change is in points: from 34% to 51% is "up 17 points", because "up 17%" would be 39.8%.',
    },
    layoutNote(
      "A Slope Chart is 16rem tall, or 10 and 24rem with `size`; pass `className` to change that, such as `h-120`. The labels take the width they need, at most a third of the chart on each side, and longer names go on two lines. A chart narrower than 28rem has only values at the first axis.",
      "The plot doesn't mirror in a right-to-left page, so the columns, the labels and the arrow keys follow the screen, while the tooltip and the table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the plot, at the first line, or at the one you left." },
    {
      keys: "Arrow Left or Arrow Right",
      action: "Moves to the previous or the next line, in the order of the data.",
    },
    {
      keys: "Arrow Up or Arrow Down",
      action: "Moves to the line that ends next above or below.",
    },
    { keys: "Home or End", action: "Moves to the first or the last line of the data." },
    { keys: "Page Up or Page Down", action: "Jumps a tenth of the lines." },
    { keys: "Enter or Space", action: "Picks the line, in a chart whose lines can be picked." },
    { keys: "Escape", action: "Hides the tooltip." },
  ],
  accessibility: `${chartAccessibility} Here the slider goes from line to line, and says each with its value in every column and with its change. Which way a line went is in its slope and in words, never in the colour alone.`,
  motion: chartFrameMotion,
} as const satisfies Item;
