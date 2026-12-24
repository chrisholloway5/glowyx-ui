import type { LollipopChartOwnProps } from "glowyx-ui";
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

const {
  legend: _legend,
  legendPlacement: _placement,
  hiddenSeries: _hidden,
  defaultHiddenSeries: _defaultHidden,
  onHiddenSeriesChange: _onHidden,
  ...baseRows
} = chartBaseRows;

const lollipopChartProps = {
  data: {
    type: "readonly T[]",
    description: "One row for each dot, in the order to show them. The chart never sorts.",
  },
  index: { ...chartRows.index, description: "The text or number field that names each row." },
  valueKey: { type: "NumericKey<T>", description: "The number field that places the dots." },
  valueLabel: {
    type: "string",
    default: '"Value"',
    description: "What the numbers are, in the tooltip, the table and what screen readers read.",
  },
  color: { ...chartSeriesRows.color, default: "var(--chart-1)" },
  from: {
    type: "number",
    default: "0",
    description:
      "Where the stems begin, such as an average. A line runs through the chart there, and tooltip and table add the difference.",
  },
  fromLabel: {
    type: "string",
    default: "its number",
    description: "The name of the line at from.",
  },
  fromKey: {
    type: "NumericKey<T>",
    description: "A field with a start for each row, in place of from. There is no line then.",
  },
  differenceLabel: {
    type: "string",
    default: '"Difference"',
    description: "The name of the difference from the start, in tooltip and table.",
  },
  stem: {
    type: "boolean",
    default: "true",
    description:
      "Without stems it is a dot plot: a dotted line leads to each dot, and only its place counts.",
  },
  baseline: {
    type: '"zero" | "data"',
    default: '"zero"',
    description:
      "Whether the axis of a dot plot has zero or fits the data. A stem is a length, so with stems the axis always has their start.",
  },
  groupKey: {
    type: "LabelKey<T>",
    description:
      "A field that puts rows together under a heading, in the order in which each group first comes. Where two groups have a row of the same name, set idKey too.",
  },
  groupLabel: {
    type: "string",
    default: "the group field's name",
    description: "What the headings are, in tooltip and table.",
  },
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description:
      "Rows below each other, as high as they need, or columns side by side for a few short names.",
  },
  dot: {
    type: '"sm" | "md" | "lg" | "value"',
    default: '"md"',
    description: "10, 14 or 20px wide, or as wide as the number it holds.",
  },
  labels: {
    type: '"end" | "none"',
    default: '"end"',
    description:
      'The number beyond each dot. Columns that are too narrow for it leave it out, and dot="value" has it inside.',
  },
  highlight: {
    type: "string | readonly string[]",
    description:
      "The rows that stand out, by their text in the index field or by idKey. The others turn grey.",
  },
  colorBy: {
    type: '"series" | "sign" | "row"',
    default: '"series"',
    description:
      "One colour, two for above and below the start, or one for each row. Rows repeat the five chart colours.",
  },
  ...baseRows,
} satisfies PropDocs<LollipopChartOwnProps<object>>;

export default {
  kind: "chart",
  id: "lollipop-chart",
  title: "Lollipop Chart",
  description: "Dots on thin stems, or alone: a light ranking of many rows.",
  category: "charts",
  size: {
    limit: 4_000,
    why: "Beside stems and dots it lays rows out under headings, which the frame doesn't know, and fits numbers into dots and beside them.",
  },
  keywords: ["dot plot", "ranking", "cleveland", "average", "deviation", "stem"],
  imports: ["LollipopChart"],
  usage:
    'export function NightsByCity() {\n  const cities = [\n    { city: "Lisbon", nights: 4.8 },\n    { city: "Rome", nights: 4.3 },\n    { city: "Vienna", nights: 3.4 },\n  ];\n\n  return (\n    <LollipopChart\n      data={cities}\n      index="city"\n      valueKey="nights"\n      valueLabel="Nights per visit"\n      label="How long guests stay, by city"\n    />\n  );\n}',
  examples: [
    "lollipop-chart-basic",
    "lollipop-chart-average",
    "lollipop-chart-dots",
    "lollipop-chart-groups",
    "lollipop-chart-inside",
  ],
  props: [{ component: "LollipopChart", rows: lollipopChartProps, inherits: renderNote("figure") }],
  variants: {
    axes: {
      orientation: ["horizontal", "vertical"],
      stem: ["with", "without"],
      dot: ["sm", "md", "lg", "value"],
      colorBy: ["series", "sign", "row"],
    },
  },
  notes: [
    {
      id: "zero",
      title: "Stems and zero",
      text: 'A stem is read by its length, so the axis always has the place where it begins. Where the values lie close together and their differences matter, leave the stems out with `stem={false}` and fit the axis to the data with `baseline="data"`: a dot is read by its place, and needs no zero.',
    },
    layoutNote(
      "A horizontal chart is as high as its rows need: 1.5, 1.75 or 2.25rem each, by `size`. A vertical one is 10, 16 or 24rem high, and a height in `className` wins.",
      "The plot doesn't mirror in a right-to-left page: numbers grow to the right, and the arrow keys follow the screen. Tooltip and table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: chartKeyboard,
  accessibility: `${chartAccessibility} The numbers stand beside the dots as text, so nothing waits behind hover, and the difference from a start is written with its sign and never told by colour alone.`,
  motion: chartFrameMotion,
} as const satisfies Item;
