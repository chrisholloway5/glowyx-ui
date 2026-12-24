import type { ChartSeries, RangeAreaChartOwnProps, RangeAreaChartRange } from "glowyx-ui";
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

const rangeAreaChartProps = {
  data: chartDataRows.data,
  index: chartDataRows.index,
  ranges: {
    type: "RangeAreaChartRange[]",
    description:
      "The bands, each with the fields of its two ends. Nested ones go from the widest to the narrowest.",
  },
  line: {
    type: "ChartSeries | ChartSeries[]",
    description:
      "What is drawn over the bands: one line, or several. A line may leave its band, and the axis makes room for it.",
  },
  nested: {
    type: "boolean",
    default: "false",
    description:
      "For bands that lie within each other, such as 90% and 50% of a forecast: one colour that grows stronger. They open from the line's last value before the first of them.",
  },
  curve: {
    type: '"linear" | "smooth" | "step"',
    default: '"linear"',
    description: "How the bands and the lines get from one value to the next.",
  },
  edges: {
    type: "boolean",
    default: "false",
    description:
      "Draws a line along both ends of each band. Several bands that aren't nested always have them.",
  },
  labels: {
    type: '"none" | "extremes"',
    default: '"none"',
    description: "Writes the highest and the lowest value of the bands at their places.",
  },
  indexScale: chartDataRows.indexScale,
  baseline: {
    type: '"data" | "zero"',
    default: '"data"',
    description: "Whether the value axis fits the data, or always has zero.",
  },
  lowLabel: {
    type: "string",
    default: '"{name}, low"',
    description:
      "Header of the hidden table's column with a band's lower end. {name} is its label.",
  },
  highLabel: {
    type: "string",
    default: '"{name}, high"',
    description: "Header of the column with its upper end.",
  },
  ...chartBaseRows,
} satisfies PropDocs<RangeAreaChartOwnProps>;

const rangeRows = {
  key: { type: "string", description: "Tells the band apart from the others and from the lines." },
  label: { type: "string", description: "Its name in the legend, the tooltip and the table." },
  low: {
    type: "string",
    description: "The number field with one end. Where low is above high, the two are swapped.",
  },
  high: { type: "string", description: "The number field with the other end." },
  color: {
    type: "string",
    default: "the line's, or var(--chart-<n>)",
    description:
      "Any CSS colour. One band and nested ones take the colour of the first line, and several bands each their own.",
  },
} satisfies PropDocs<RangeAreaChartRange>;

export default {
  kind: "chart",
  id: "range-area-chart",
  title: "Range Area Chart",
  description: "Shows a low and a high for each moment, such as temperatures or a forecast fan.",
  category: "charts",
  keywords: ["band", "min and max", "confidence interval", "forecast", "fan chart", "percentiles"],
  imports: ["RangeAreaChart"],
  usage:
    'export function Temperatures() {\n  const days = [\n    { day: "Mon", low: 9, high: 17, today: 13 },\n    { day: "Tue", low: 10, high: 18, today: 19 },\n    { day: "Wed", low: 10, high: 19, today: 16 },\n  ];\n\n  return (\n    <RangeAreaChart\n      data={days}\n      index="day"\n      ranges={[{ key: "usual", label: "Usual", low: "low", high: "high" }]}\n      line={{ key: "today", label: "This week" }}\n      label="Temperature by day"\n    />\n  );\n}',
  examples: [
    "range-area-chart-basic",
    "range-area-chart-fan",
    "range-area-chart-two",
    "range-area-chart-extremes",
    "range-area-chart-growth",
  ],
  props: [
    { component: "RangeAreaChart", rows: rangeAreaChartProps, inherits: renderNote("figure") },
    { component: "RangeAreaChart ranges", rows: rangeRows },
    {
      component: "RangeAreaChart line",
      rows: chartSeriesRows satisfies PropDocs<ChartSeries>,
    },
  ],
  variants: {
    axes: {
      layout: ["one band", "two bands", "fan"],
      curve: ["linear", "smooth", "step"],
      edges: [false, true],
      size: ["sm", "md", "lg"],
    },
    except: [
      {
        when: { layout: ["two bands"], edges: [false] },
        why: "Two bands that cross always have their edges, or nobody could tell where one ends.",
      },
    ],
  },
  notes: [
    {
      id: "missing-ends",
      title: "Missing ends",
      text: "A row that lacks one end breaks its band, and nothing is made up in between. One row between two gaps is drawn as a narrow column. A line over the bands goes its own way, with gaps of its own. Where both ends are the same for several rows, a band has no width: set `edges` to keep it in sight.",
    },
    {
      id: "forecasts",
      title: "Forecasts",
      text: "Give the past only the line's field and the forecast only those of the bands, and set `nested`. The bands then open without a width at the line's last value before them. That row still has no range of its own: the tooltip, the slider and the table say No data for it.",
    },
    layoutNote(
      "A Range Area Chart is 16rem tall, or 10 and 24rem with `size`. Pass `className` to change that, such as `h-80`.",
      "The plot doesn't mirror in a right-to-left page, so the bands, axes and arrow keys follow the screen, while the legend, tooltip and table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: chartKeyboard,
  accessibility: `${chartAccessibility} The slider says both ends of each band, and the table has a column for each. Nested bands are named in the legend and in every tooltip, since strength alone doesn't tell them apart for everyone; bands that cross differ by pattern and by their edges.`,
  motion: chartFrameMotion,
  size: {
    limit: 3_500,
    why: "Bands, fans, their edges, single rows and extremes are drawn here: no other chart draws them.",
  },
} as const satisfies Item;
