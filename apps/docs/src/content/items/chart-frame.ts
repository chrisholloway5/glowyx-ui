import type { ChartFrameOwnProps, ChartFrameSeries } from "glowyx-ui";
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

const ownRows = {
  data: chartDataRows.data,
  index: chartDataRows.index,
  series: {
    type: "ChartFrameSeries[]",
    description: "The number fields that the marks draw. Their places give them their look.",
  },
  mode: {
    type: '"point" | "band"',
    default: '"point"',
    description: "Rows as points from edge to edge, or as bands with room beside them, for bars.",
  },
  orientation: {
    type: '"vertical" | "horizontal"',
    default: '"vertical"',
    description: "horizontal has the rows below each other, and is as high as they need.",
  },
  indexScale: chartDataRows.indexScale,
  indexFormat: {
    type: "Intl.NumberFormatOptions",
    description: "How a number on the index axis is written.",
  },
  valueScale: {
    type: '"linear" | "log" | "symlog"',
    default: '"linear"',
    description: "How values are spread along their axis.",
  },
  baseline: {
    type: '"zero" | "data"',
    default: '"zero"',
    description:
      "Whether the value axis always has zero, or fits the data. Bars and areas need zero.",
  },
  min: { type: "number", description: "The lower end of the value axis." },
  max: { type: "number", description: "The upper end of the value axis." },
  secondAxis: {
    type: "{ min?, max?, title?, format?, align? }",
    description:
      'The axis of the series with axis: "end". Both have their zero on one line unless align is "free".',
  },
  swatch: {
    type: "ChartSwatchKind",
    default: '"line"',
    description: "The sample in the legend and the tooltip: what the chart draws.",
  },
  values: {
    type: "(number | null)[][]",
    description: "Numbers of the chart's own, one list for each series, in place of the fields.",
  },
  spans: {
    type: "(shown: number[]) => ({ from, to } | null)[][]",
    description:
      "From where to where each value is drawn, for stacks, floating bars and ranges. stackValues makes them.",
  },
  reach: { type: "number[]", description: "More values that the axis has to reach." },
  total: {
    type: "boolean",
    default: "false",
    description: "Adds the sum of a row to the tooltip, the slider and the table.",
  },
  noteAt: {
    type: "(series, row, shown) => string | undefined",
    description: "What stands after a value in grey, such as its share.",
  },
  details: {
    type: "(row: number) => ChartDetail[]",
    description: "The lines of the tooltip and the slider, in place of the series' values.",
  },
  table: {
    type: "{ head, rows, foot? }",
    description: "The hidden table, in place of one with the series' values.",
  },
  summaryText: { type: "string", description: "The summary, in place of the frame's own." },
  summaryNote: { type: "string", description: "A sentence after the summary." },
  pointer: {
    type: '"index" | "mark"',
    default: '"index"',
    description:
      "Which row a pointer means: the nearest along the index axis, or the one whose mark is nearest, within 24px.",
  },
  cursor: {
    type: "{ locate?, step?, textAt?, start?, onPick? }",
    description: "The cursor's own ways, in row numbers.",
  },
  slot: {
    type: "string",
    default: '"chart-frame"',
    description: "What the data-slots of its parts begin with.",
  },
  ...chartBaseRows,
} satisfies PropDocs<ChartFrameOwnProps>;

const seriesRows = {
  ...chartSeriesRows,
  format: {
    type: "Intl.NumberFormatOptions",
    default: "the chart's",
    description: "For a series with a unit of its own.",
  },
  axis: {
    type: '"start" | "end"',
    default: '"start"',
    description: "Which of the two value axes it belongs to.",
  },
  swatch: {
    type: "ChartSwatchKind",
    default: "the chart's",
    description: "Its own sample, in a chart that mixes bars and lines.",
  },
  muted: {
    type: "boolean",
    default: "false",
    description: "Background: thin, grey, and left out of the tooltip.",
  },
} satisfies PropDocs<ChartFrameSeries>;

export default {
  kind: "chart",
  id: "chart-frame",
  title: "Chart Frame",
  description: "The base every x and y chart stands on, and the way to build one of your own.",
  category: "charts",
  keywords: ["custom chart", "chart builder", "cartesian chart", "chart primitives", "svg chart"],
  imports: ["ChartFrame", "ChartPlot", "useChartFrame"],
  usage:
    'function Pins() {\n  const { visible, values, point } = useChartFrame();\n  return visible.map((row) => {\n    const { x, y } = point(row, values[0]?.[row] ?? 0);\n    return (\n      <span\n        key={row}\n        className="absolute size-3 -translate-1/2 rounded-full bg-chart-1"\n        style={{ left: x + "%", top: y + "%" }}\n      />\n    );\n  });\n}\n\nexport function Visitors() {\n  const days = [\n    { day: "Mon", visitors: 120 },\n    { day: "Tue", visitors: 180 },\n    { day: "Wed", visitors: 150 },\n  ];\n\n  return (\n    <ChartFrame\n      data={days}\n      index="day"\n      series={[{ key: "visitors", label: "Visitors" }]}\n      swatch="dot"\n      label="Visitors per day"\n    >\n      <ChartPlot>\n        <Pins />\n      </ChartPlot>\n    </ChartFrame>\n  );\n}',
  clientUsage: true,
  examples: [
    "chart-frame-basic",
    "chart-frame-time",
    "chart-frame-log",
    "chart-frame-selected",
    "chart-frame-wide",
  ],
  props: [
    { component: "ChartFrame", rows: ownRows, inherits: renderNote("figure") },
    { component: "ChartFrame series", rows: seriesRows },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      legendPlacement: ["top", "bottom", "end"],
      state: ["default", "empty", "selected"],
      orientation: ["vertical", "horizontal"],
    },
  },
  notes: [
    {
      id: "marks",
      title: "Draw your own marks",
      text: "What stands inside `ChartPlot` is drawn over the gridlines. A component there calls `useChartFrame()` and gets places in percent of the plot: `x(row)` along the names, `y(value)` along the values, `point(row, value)` for both, `band` for the width of a row, and `visible` for the rows to draw. The frame adds the axes, the legend, the tooltip, the keyboard, the table and the states. `useChartActive()` answers the row one is on; a component that calls it renders with every step of the pointer, so keep it small.",
    },
    layoutNote(
      "A Chart Frame is 16rem tall, or 10 and 24rem with `size`. Pass `className` to change that, such as `h-80`. A horizontal one is as high as its rows need.",
      "The plot doesn't mirror in a right-to-left page, so the marks, axes and arrow keys follow the screen, while the legend, tooltip and table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: chartKeyboard,
  accessibility: chartAccessibility,
  motion: `The frame itself moves nothing. ${chartFrameMotion.replace("Values glide", "The library's marks glide")}`,
  size: {
    limit: 9_000,
    why: "It stands in for the same code in some ninety charts: scales, axes, cursor, words and table.",
  },
} as const satisfies Item;
