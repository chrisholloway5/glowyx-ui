import type { CombinedChartOwnProps, CombinedChartSeries } from "glowyx-ui";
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

const combinedChartProps = {
  data: {
    type: "readonly T[]",
    description: "One row for each place on the index axis, in the order they are drawn.",
  },
  index: {
    type: "LabelKey<T>",
    description:
      'The field that names the rows. With indexScale="time" it holds dates, as text such as "2026-03-01" or in milliseconds.',
  },
  series: {
    type: "readonly CombinedChartSeries<NumericKey<T>>[]",
    description:
      "What to draw: { key, label, type, axis?, stack?, format?, color? }. Areas lie behind bars, bars behind lines and lines behind points, whatever the order here. The legend and the tooltip keep the order.",
  },
  endAxis: {
    type: "{ min?, max?, title?, format?, align? }",
    description:
      'The axis of the series with axis: "end". Both axes have their zero on one line and as many gridlines, unless align is "free" or one of them has a min or a max. Above each stand the samples of its series, and its title.',
  },
  curve: {
    type: '"linear" | "smooth" | "level" | "step" | "step-before" | "step-middle"',
    default: '"linear"',
    description:
      "The shape of lines and areas. A plan that holds for each whole row is a step-middle.",
  },
  dots: {
    type: '"none" | "all" | "last"',
    default: '"none"',
    description: "A dot on every value of a line, or on the last.",
  },
  fill: {
    type: '"pattern" | "solid"',
    default: '"pattern"',
    description: "The pattern of each series on its bars, or its full colour.",
  },
  barSize: {
    type: '"auto" | "thin" | "full"',
    default: '"auto"',
    description: "At most 3rem wide, 0.5rem, or the whole band.",
  },
  indexScale: {
    type: '"label" | "time"',
    default: '"label"',
    description: "Rows one after the other, or at their date.",
  },
  min: { type: "number", description: "The lower end of the value axis." },
  max: { type: "number", description: "The upper end of the value axis." },
  ...chartBaseRows,
} satisfies PropDocs<CombinedChartOwnProps>;

export default {
  kind: "chart",
  id: "combined-chart",
  title: "Combined Chart",
  description: "Bars, lines, areas and points over the same rows, on one or two value axes.",
  category: "charts",
  keywords: [
    "composed chart",
    "mixed chart",
    "combo chart",
    "dual axis",
    "bar and line",
    "overlay",
  ],
  imports: ["CombinedChart"],
  usage:
    'const months = [\n  { month: "Jan", sales: 182, plan: 170 },\n  { month: "Feb", sales: 171, plan: 180 },\n  { month: "Mar", sales: 219, plan: 190 },\n];\n\nexport function Sales() {\n  return (\n    <CombinedChart\n      data={months}\n      index="month"\n      series={[\n        { key: "sales", label: "Sales", type: "bar" },\n        { key: "plan", label: "Plan", type: "line" },\n      ]}\n      label="Sales against the plan"\n    />\n  );\n}',
  examples: [
    "combined-chart-basic",
    "combined-chart-two-axes",
    "combined-chart-stacked",
    "combined-chart-points",
  ],
  exampleTitles: {
    "combined-chart-two-axes": "Two units on two axes",
    "combined-chart-stacked": "Stacked bars against a plan",
    "combined-chart-points": "Single readings over their average",
  },
  props: [
    { component: "CombinedChart", rows: combinedChartProps, inherits: renderNote("figure") },
    {
      component: "CombinedChart series",
      rows: {
        ...chartSeriesRows,
        type: { type: '"bar" | "line" | "area" | "points"', description: "How it is drawn." },
        axis: {
          type: '"start" | "end"',
          default: '"start"',
          description: "Which axis it is read on: the one on the left, or the one on the right.",
        },
        stack: {
          type: "string",
          description:
            "For bars: those with the same name on the same axis lie on one another, values below zero downwards.",
        },
        format: {
          type: "Intl.NumberFormatOptions",
          default: "the chart's",
          description:
            "How its values are written, for a unit of its own. Each axis takes the format of its first series.",
        },
      } satisfies PropDocs<CombinedChartSeries>,
    },
  ],
  variants: {
    axes: {
      mix: ["bar and line", "stacked bars and line", "area and line", "bar and points"],
      axes: ["one", "two"],
      size: ["sm", "md", "lg"],
    },
  },
  notes: [
    {
      id: "two-axes",
      title: "Two axes with care",
      text: "Where two lines cross on two axes says nothing: another end of one axis moves the crossing. So both have their zero on the same line by default. Above each axis stand the samples of the series that are read on it, and beside them its `title`, such as a unit. An axis goes when its last series is switched off. For two things that need close reading, two charts below each other in a Chart Group are clearer.",
    },
    {
      id: "looks",
      title: "Which series stands out",
      text: "The first series is solid, and each later one has its own dash or pattern, so that they differ without colour. Put the one that matters most first. Up to three bars and three lines stay readable.",
    },
    {
      id: "one-kind",
      title: "Series of one kind",
      text: "For bars alone, for lines alone or for areas alone, Bar Chart, Stacked Bar Chart, Line Chart and Area Chart know more: labels, goals, bands and shares.",
    },
    layoutNote(
      "With bars, each row has a band of its own, and the corners of lines stand in the middle of the bars. Without any, lines and areas run from edge to edge. A line has an edge in the colour of the card where it crosses bars.",
      "The plot doesn't mirror in a right-to-left page: the start axis stays on the left and the end axis on the right.",
    ),
    chartColoursNote,
  ],
  keyboard: chartKeyboard,
  accessibility: `${chartAccessibility} Each value is read in the format of its series, so that money and percent can't be mixed up.`,
  motion: chartFrameMotion,
} as const satisfies Item;
