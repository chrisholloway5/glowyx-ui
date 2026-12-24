import type { StackedBarChartOwnProps, StackedBarChartSeries } from "glowyx-ui";
import type { Item } from "../item.ts";
import {
  chartAccessibility,
  chartBaseRows,
  chartFrameMotion,
  chartKeyboard,
} from "../shared/chart-base.ts";
import { chartColoursNote, chartSeriesRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const stackedBarChartProps = {
  data: {
    type: "readonly T[]",
    description: "One row for each bar, or each group of bars. The chart never sorts them.",
  },
  index: { type: "LabelKey<T>", description: "The text or number field that names each row." },
  series: {
    type: "StackedBarChartSeries[]",
    description:
      "The parts. The first lies at the start of the bar, and the order is the same in every bar.",
  },
  layout: {
    type: '"stacked" | "percent" | "diverging"',
    default: '"stacked"',
    description:
      "On one another from zero, those below zero downwards; as shares of 100%; or as shares to both sides of a middle, for answers on a scale. A share has nothing below zero: such a value counts as 0.",
  },
  orientation: {
    type: '"vertical" | "horizontal"',
    default: '"vertical"',
    description: "Columns, or rows for long names.",
  },
  neutral: {
    type: "NumericKey<T>",
    description:
      "In the diverging layout the key of the answer in the middle, half of which lies on either side. Those before it go to the left or down, and those after it the other way. Without one, the first half of the parts does and the second.",
  },
  order: {
    type: '"given" | "largest-first"',
    default: '"given"',
    description:
      "The parts as given, or the one with the largest sum first. The diverging layout keeps to the scale.",
  },
  labels: {
    type: '"none" | "parts" | "total" | "both"',
    default: '"none"',
    description:
      "Writes the parts into the bars where they fit, the sum at the end of each bar, or both. Shares have no sum to write.",
  },
  total: {
    type: "boolean",
    default: "true when stacked",
    description:
      "Adds the sum to the tooltip, the slider and the table. For answers it says how many there were.",
  },
  fill: {
    type: '"pattern" | "solid"',
    default: '"pattern", and "solid" when diverging',
    description: "The pattern of each part, or its full colour.",
  },
  barSize: {
    type: '"auto" | "thin" | "full"',
    default: '"auto"',
    description: "At most 3rem wide, 0.5rem, or the whole band.",
  },
  highlight: {
    type: "NumericKey<T> | null",
    description: "The key of the part that stands out while the others fade.",
  },
  maxSeries: {
    type: "number",
    default: "8",
    description:
      "Of more parts in one bar, the smallest become one grey part at the end. Not for several stacks, and not when diverging.",
  },
  otherLabel: { type: "string", default: '"Other"', description: "The name of that part." },
  ...chartBaseRows,
} satisfies PropDocs<StackedBarChartOwnProps>;

export default {
  kind: "chart",
  id: "stacked-bar-chart",
  title: "Stacked Bar Chart",
  description: "Bars built from parts: totals, shares, answers on a scale, stacks side by side.",
  category: "charts",
  keywords: [
    "stacked column chart",
    "100% stacked bar",
    "diverging bar chart",
    "likert scale",
    "survey results",
    "grouped stacked bar",
  ],
  imports: ["StackedBarChart"],
  usage:
    'export function Revenue() {\n  const months = [\n    { month: "Jan", basic: 4200, team: 6100 },\n    { month: "Feb", basic: 4400, team: 6600 },\n    { month: "Mar", basic: 4100, team: 7300 },\n  ];\n\n  return (\n    <StackedBarChart\n      data={months}\n      index="month"\n      series={[\n        { key: "basic", label: "Basic" },\n        { key: "team", label: "Team" },\n      ]}\n      label="Revenue by plan"\n    />\n  );\n}',
  examples: [
    "stacked-bar-chart-basic",
    "stacked-bar-chart-percent",
    "stacked-bar-chart-survey",
    "stacked-bar-chart-groups",
    "stacked-bar-chart-totals",
  ],
  props: [
    { component: "StackedBarChart", rows: stackedBarChartProps, inherits: renderNote("figure") },
    {
      component: "StackedBarChart series",
      rows: {
        ...chartSeriesRows,
        stack: {
          type: "string",
          description:
            "The name of the bar it is a part of. Parts with different ones make bars that stand beside each other.",
        },
      } satisfies PropDocs<StackedBarChartSeries>,
    },
  ],
  variants: {
    axes: {
      layout: ["stacked", "percent", "diverging"],
      orientation: ["vertical", "horizontal"],
      labels: ["none", "parts", "total", "both"],
      size: ["sm", "md", "lg"],
    },
    except: [
      {
        when: { layout: ["percent", "diverging"], labels: ["total", "both"] },
        why: "Every bar of shares adds up to 100%.",
      },
    ],
  },
  notes: [
    {
      id: "stacks-side-by-side",
      title: "Stacks side by side",
      text: 'Give each of the `series` a `stack`, and those with the same name make one bar. Each bar is then a stop of its own: Left and Right go to the same one of the next row, Up and Down to the others of its row; in a horizontal chart it is the other way round. A picked bar is called by its row and its stack, so `value` is `"May Income"` and not `"May"`.',
    },
    {
      id: "small-parts",
      title: "Very small parts",
      text: "A part with a value is always a few pixels long, however small it is. What that takes comes from the longest part of its bar, so the bar still ends at its sum. Tooltip, slider and table have the numbers as they are.",
    },
    {
      id: "missing-parts",
      title: "Missing and hidden parts",
      text: "A part that is `null` takes no room, and the tooltip says No data for it. A row whose parts are all `null` or 0 has no bar. When the reader switches off a part in the legend, the others move up, and sums and shares are those of what is left; the hidden table always has all of them.",
    },
    layoutNote(
      "A Stacked Bar Chart is 16rem tall, or 10 and 24rem with `size`; a horizontal one is as high as its rows need, and names wrap to two lines in at most 12rem.",
      "The plot doesn't mirror in a right-to-left page, so the bars, axes and arrow keys follow the screen, while the legend, tooltip and table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: chartKeyboard,
  accessibility: `${chartAccessibility} Each bar reads as North: New 12, Returning 30, Total 42. Parts differ by pattern, by a line between them and by their order. In the diverging layout they differ by strength of colour, order and side, and in forced colours by pattern again.`,
  motion: chartFrameMotion,
  size: {
    limit: 4_400,
    why: "Sums, shares, answers around a middle and several stacks in a row differ in their places, words and table, and an app that has one of them often has the next.",
  },
} as const satisfies Item;
