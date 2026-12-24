import type { AreaChartOwnProps, AreaChartSeries } from "glowyx-ui";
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

const areaChartProps = {
  data: chartDataRows.data,
  index: chartDataRows.index,
  series: {
    type: "AreaChartSeries[]",
    description:
      "The number fields to draw, one layer each. The first lies at the bottom. In TypeScript, write as const after a list you keep in a constant.",
  },
  layout: {
    type: '"stacked" | "percent" | "overlaid"',
    default: '"stacked"',
    description:
      "On one another, as shares of 100%, or each from zero in front of the other. Values below zero can't be stacked: with any, the chart draws overlaid and says so in its summary.",
  },
  curve: {
    type: '"linear" | "smooth" | "step"',
    default: "linear, and smooth when overlaid",
    description:
      "How a layer gets from one value to the next. In a stack a bend in one layer would bend all those above it, so its layers are straight unless you ask.",
  },
  fill: {
    type: '"soft" | "solid" | "pattern"',
    default: '"soft"',
    description: "A tint, the full colour or a pattern. Overlaid areas are always soft.",
  },
  indexScale: chartDataRows.indexScale,
  order: {
    type: '"given" | "largest-first"',
    default: '"given"',
    description: "The layers from the bottom up: as given, or the one with the largest sum first.",
  },
  total: {
    type: "boolean",
    default: "true",
    description: "In a stack, adds the sum of a row to the tooltip, the slider and the table.",
  },
  labels: {
    type: '"none" | "inside"',
    default: '"none"',
    description:
      "Writes the names into the layers where they fit. The legend stays for those that are too thin; legend={false} leaves it out.",
  },
  maxSeries: {
    type: "number",
    default: "8",
    description: "Of more series, the smallest become one grey layer on top.",
  },
  otherLabel: { type: "string", default: '"Other"', description: "The name of that layer." },
  overlaidNote: {
    type: "string",
    description: "The sentence of the summary when values below zero undo the stack.",
  },
  ...chartBaseRows,
} satisfies PropDocs<AreaChartOwnProps>;

export default {
  kind: "chart",
  id: "area-chart",
  title: "Area Chart",
  description: "Shows how a total and its parts change over time, stacked, in shares or overlaid.",
  category: "charts",
  keywords: ["stacked area", "stacked chart", "composition", "cumulative flow", "share of total"],
  imports: ["AreaChart"],
  usage:
    'export function Visits() {\n  const months = [\n    { month: "Jan", search: 420, direct: 260 },\n    { month: "Feb", search: 460, direct: 250 },\n    { month: "Mar", search: 510, direct: 290 },\n  ];\n\n  return (\n    <AreaChart\n      data={months}\n      index="month"\n      series={[\n        { key: "search", label: "Search" },\n        { key: "direct", label: "Direct" },\n      ]}\n      label="Visits by source"\n    />\n  );\n}',
  examples: [
    "area-chart-basic",
    "area-chart-percent",
    "area-chart-overlaid",
    "area-chart-flow",
    "area-chart-depth",
    "area-chart-inside",
  ],
  props: [
    { component: "AreaChart", rows: areaChartProps, inherits: renderNote("figure") },
    {
      component: "AreaChart series",
      rows: chartSeriesRows satisfies PropDocs<AreaChartSeries>,
    },
  ],
  variants: {
    axes: {
      layout: ["stacked", "percent", "overlaid"],
      fill: ["soft", "solid", "pattern"],
      curve: ["linear", "smooth", "step"],
      labels: ["none", "inside"],
      size: ["sm", "md", "lg"],
    },
    except: [
      {
        when: { layout: ["overlaid"], fill: ["solid", "pattern"] },
        why: "It would hide the areas behind.",
      },
      {
        when: { layout: ["overlaid"], labels: ["inside"] },
        why: "Overlaid areas have no room of their own for a name.",
      },
    ],
  },
  notes: [
    {
      id: "missing-values",
      title: "Missing values",
      text: "A row in which every series is `null` is a gap, never a fall to zero, and one row between two gaps is a narrow column. Where only some series lack a value, the others go on: a layer without one has no thickness there, the tooltip says No data for it, and the total is the sum of what is known. If such a total would mislead, set the whole row to `null`.",
    },
    {
      id: "averages",
      title: "Averages in a stack",
      text: 'An `average`, `median` or `trend` among the `annotations` of a stacked chart is one of the whole stack, and is named so: Average (Total). The place of a single layer goes up and down with those below it, so one with a `series` is left out, and so are all of them with `layout="percent"`. Overlaid areas have one for each series.',
    },
    layoutNote(
      "An Area Chart is 16rem tall, or 10 and 24rem with `size`. Pass `className` to change that, such as `h-80`.",
      "The plot doesn't mirror in a right-to-left page, so the areas, axes and arrow keys follow the screen, while the legend, tooltip and table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: chartKeyboard,
  accessibility: `${chartAccessibility} Layers differ by a line between them and by their order, and with fill="pattern" by pattern too.`,
  motion: chartFrameMotion,
} as const satisfies Item;
