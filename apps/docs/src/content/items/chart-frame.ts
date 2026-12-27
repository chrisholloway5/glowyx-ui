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
  extents: {
    type: "([from, to] | null)[]",
    description:
      "From where to where each row goes on an axis of times or numbers, such as the edges of a histogram's bins. Bars, the band under the cursor and the tooltip take the whole stretch.",
  },
  indexTicks: {
    type: "(string | number | Date)[]",
    description: "Where the index axis has its ticks, in place of round numbers.",
  },
  rowText: {
    type: "(row: number) => string",
    default: "what the axis writes",
    description:
      "The name of a row in full, where the axis has a short one: for the tooltip, the slider, the table and the summary.",
  },
  valueScale: {
    type: '"linear" | "log" | "symlog" | "time"',
    default: '"linear"',
    description:
      "How values are spread along their axis. With time the fields are dates, and the axis goes from the first to the last.",
  },
  baseline: {
    type: '"zero" | "data"',
    default: '"zero"',
    description:
      "Whether the value axis always has zero, or fits the data. Bars and areas need zero.",
  },
  min: { type: "number", description: "The lower end of the value axis." },
  max: { type: "number", description: "The upper end of the value axis." },
  rowHeight: {
    type: "number | ((row: number) => number)",
    default: "by its bars",
    description: "In a horizontal chart, the height of each row in rem, for all or each its own.",
  },
  gutters: {
    type: "{ start?: string[] | number, end?: string[] | number }",
    description:
      "Room beside the plot for the names that ChartEndLabels writes: the names, or how many characters. Under 28rem the end keeps its room and the start gives way.",
  },
  secondAxis: {
    type: "{ min?, max?, title?, format?, align? }",
    description:
      'The axis of the series with axis: "end". Both have their zero on one line unless align is "free". Each title begins with the samples of its series, and an axis goes while none of its series shows.',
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
  stacked: {
    type: "boolean",
    default: "false",
    description: "Whether the spans lie on one another. An average is then one of the whole.",
  },
  levelFormat: {
    type: "Intl.NumberFormatOptions",
    default: "format",
    description:
      'How a place on the value axis is written where it isn\'t one of the values, such as { style: "percent" } for shares.',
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
    type: "(row: number, shown: number[]) => ChartGivenDetail[]",
    description:
      "The lines of the tooltip and the slider, in place of the series' values. One with the place of its series as series goes when that is switched off. Of too many the first stay.",
  },
  table: {
    type: "{ head, rows, foot? }",
    description: "The hidden table, in place of one with the series' values.",
  },
  summaryText: {
    type: "string | ((shown: number[]) => string)",
    description: "The summary, in place of the frame's own, such as for a ranking.",
  },
  summaryNote: { type: "string", description: "A sentence after the summary." },
  emphasis: {
    type: "string | null",
    default: "null",
    description:
      "The key of the series that stands out while the others fade. One that is pointed at in the legend goes first.",
  },
  activeDots: {
    type: "boolean",
    default: "true",
    description: "The dots on lines and areas at the row one is on.",
  },
  marks: {
    type: "(frame: ChartFrameView) => ChartFrameMark[]",
    description:
      "The marks to walk and to pick, where a row has several: { id, row, series?, x, y, width?, height?, title?, details? }, with places in percent of the plot. value is then the id of one.",
  },
  pointer: {
    type: '"index" | "mark"',
    default: '"index"',
    description:
      "Which row a pointer means: the nearest along the index axis, or the one whose mark is nearest, within 24px. useChartActive then has its series.",
  },
  cursor: {
    type: "{ locate?, step?, textAt?, start?, onPick?, series?, holds? }",
    description:
      "The cursor's own ways, in row numbers. With series: true the arrow keys across the rows go from one series to the next, and the others fade. With holds: true the tooltip stays on the row under a pointer that rests while others come and go; else it shows the row that is at the same place then.",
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
    "chart-frame-bins",
    "chart-frame-names",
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
    except: [
      {
        when: { state: ["empty"], legendPlacement: ["bottom", "end"] },
        why: "Without rows there is no legend to place.",
      },
      {
        when: { state: ["empty"], orientation: ["horizontal"] },
        why: "Without rows a horizontal chart has no height of its own, so every size looks the same.",
      },
    ],
  },
  notes: [
    {
      id: "marks",
      title: "Draw your own marks",
      text: "What stands inside `ChartPlot` is drawn over the gridlines. A component there calls `useChartFrame()` and gets places in percent of the plot: `x(row)` along the names, `y(value)` along the values, `point(row, value)` for both, `band` for the width of a row, and `visible` for the rows to draw. The frame adds the axes, the legend, the tooltip, the keyboard, the table and the states. `useChartActive()` answers the row one is on; a component that calls it renders with every step of the pointer, so keep it small. One that moves the chart's `range`, as ChartZoom does, calls `cursor.hold()` of that answer right before: the tooltip then stays on the row under a mouse that rests.",
    },
    {
      id: "ready-marks",
      title: "Marks that are there already",
      text: "`ChartLines`, `ChartAreas`, `ChartBars` and `ChartPoints` draw the series. `ChartPath` draws a line of your own, with points in percent of the plot: `x(row)` or `indexScale.at(number)` from the left, and `y(value)` from the top. `ChartEndLabels` stands after `ChartPlot` and names each line where it ends, in the room that `gutters` makes.",
    },
    {
      id: "rankings",
      title: "Places in a ranking",
      text: 'Turn the axis round with `valueAxis={{ reverse: true }}` and leave half a place of air: `min={0.5}` and `max={places + 0.5}`. Lines with `curve="level"` stay on their place and change it between two rows. Of too many series the tooltip keeps the best places. The summary only knows numbers, so write what matters as `summaryText`.',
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
    limit: 10_800,
    why: "It stands in for the same code in some ninety charts: scales, axes, cursor, words and table.",
  },
  variables: [
    {
      name: "--glowyx-chart-frame-height",
      default: "16rem",
      description:
        "How high the chart is, in every chart that fills its place and in the skeleton for one.",
    },
  ],
} as const satisfies Item;
