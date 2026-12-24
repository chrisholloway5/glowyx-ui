import type { ChartSeries, DifferenceChartOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import {
  chartAccessibility,
  chartBaseRows,
  chartDataRows,
  chartFrameMotion,
  chartKeyboard,
} from "../shared/chart-base.ts";
import { chartColoursNote, chartSeriesRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const differenceChartProps = {
  data: chartDataRows.data,
  index: chartDataRows.index,
  first: {
    type: "ChartSeries",
    description: "The line one follows, such as the income: its field, its name and a colour.",
  },
  second: {
    type: "ChartSeries | { value: number, label: string, color?: string }",
    description:
      'What the first is set against: a second line, such as the plan, or one number for all rows, whose line has the key "fixed level" in hiddenSeries.',
  },
  aboveLabel: {
    type: "string",
    default: '"Above"',
    description: "Names the difference where the first value is the larger one.",
  },
  belowLabel: {
    type: "string",
    default: '"Below"',
    description: "Names it where the first value is the smaller one.",
  },
  equalLabel: {
    type: "string",
    default: '"Equal"',
    description: "Names it where the two are the same.",
  },
  tone: {
    type: '"up-down" | "series"',
    default: '"up-down"',
    description:
      "Whether the space between the lines says good and bad, or has the colour of the line that is ahead.",
  },
  goodWhen: {
    type: '"above" | "below"',
    default: '"above"',
    description:
      "Use below for costs and waiting times: the two tones change places, and the words stay as they are.",
  },
  total: {
    type: "boolean",
    default: "false",
    description:
      "Adds the sum of the differences up to each row to the tooltip, the slider and the table.",
  },
  totalLabel: { type: "string", default: '"Total so far"', description: "Names that sum." },
  differenceLabel: {
    type: "string",
    default: '"Difference"',
    description: "Header of the hidden table's column with the differences.",
  },
  differenceNote: {
    type: "string",
    default: '"{first} is above {second} in {above} of {count} rows and below in {below}."',
    description:
      "The sentence at the end of the summary for screen readers. Write it in your language with the same places in braces, or pass an empty text to leave it out.",
  },
  curve: {
    type: '"linear" | "smooth" | "step"',
    default: '"linear"',
    description: "How the lines get from one value to the next. The space follows them exactly.",
  },
  indexScale: chartDataRows.indexScale,
  baseline: {
    type: '"data" | "zero"',
    default: '"data"',
    description: "Whether the value axis fits the data, or always has zero.",
  },
  ...chartBaseRows,
} satisfies PropDocs<DifferenceChartOwnProps>;

export default {
  kind: "chart",
  id: "difference-chart",
  title: "Difference Chart",
  description: "Two lines with the space between them coloured by which one is ahead.",
  category: "charts",
  keywords: ["plan and actual", "budget", "variance", "gap between lines", "profit and loss"],
  imports: ["DifferenceChart"],
  usage:
    'export function SalesAgainstPlan() {\n  const months = [\n    { month: "Jan", actual: 82, plan: 90 },\n    { month: "Feb", actual: 104, plan: 98 },\n    { month: "Mar", actual: 118, plan: 102 },\n  ];\n\n  return (\n    <DifferenceChart\n      data={months}\n      index="month"\n      first={{ key: "actual", label: "Actual" }}\n      second={{ key: "plan", label: "Plan" }}\n      label="Sales against the plan"\n    />\n  );\n}',
  examples: [
    "difference-chart-basic",
    "difference-chart-fixed",
    "difference-chart-costs",
    "difference-chart-years",
  ],
  props: [
    { component: "DifferenceChart", rows: differenceChartProps, inherits: renderNote("figure") },
    {
      component: "DifferenceChart first and second",
      rows: chartSeriesRows satisfies PropDocs<ChartSeries>,
    },
  ],
  variants: {
    axes: {
      second: ["line", "fixed value"],
      curve: ["linear", "smooth", "step"],
      goodWhen: ["above", "below"],
      size: ["sm", "md", "lg"],
    },
  },
  notes: [
    {
      id: "reading-the-space",
      title: "Reading the space",
      text: "The space is a plain tint where the first line is above the second, and hatched where it is below, so that nobody has to tell green from red. It changes exactly where the drawn lines cross, also between two rows. Lines that touch without crossing leave it as it is.",
    },
    {
      id: "missing-values",
      title: "Missing values",
      text: "Where one of the two values is missing, there is no space and no difference, and the other line goes on. The change in percent is one of the second value, and is left out where that is zero or less.",
    },
    layoutNote(
      "A Difference Chart is 16rem tall, or 10 and 24rem with `size`. Pass `className` to change that, such as `h-80`.",
      "The plot doesn't mirror in a right-to-left page, so the lines, axes and arrow keys follow the screen, while the legend, tooltip and table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: chartKeyboard,
  accessibility: `${chartAccessibility} The slider names the difference and writes it with its sign, and the table has a column for it. Which line is ahead shows in a tint or a hatching, never in colour alone.`,
  motion: chartFrameMotion,
} as const satisfies Item;
